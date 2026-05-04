<?php

namespace App\Http\Controllers\Api\V1;

use App\Helpers\ImageHelper;
use App\Models\CommissionRequest;
use App\Models\Conversation;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ConversationController extends ApiController
{
    public function index(Request $request): JsonResponse
    {
        $user = $request->user();

        $rows = Conversation::where('buyer_id', $user->id)
            ->orWhere('artist_id', $user->id)
            ->with(['buyer', 'artist', 'lastMessage.attachments'])
            ->orderByDesc('updated_at')
            ->get();

        // Pre-fetch commission titles in one query so commission-type
        // conversations can carry a `subject` (e.g. "Custom oak desk").
        // Without this, two commission threads with the same peer look identical.
        $commissionIds = $rows->where('type', 'commission')->pluck('reference_id')->unique()->all();
        $commissionTitles = $commissionIds
            ? CommissionRequest::whereIn('id', $commissionIds)->pluck('title', 'id')
            : collect();

        $payload = $rows->map(function (Conversation $c) use ($commissionTitles) {
            $subject = $c->type === 'commission'
                ? ($commissionTitles[$c->reference_id] ?? null)
                : null;

            return [
                'id'           => $c->id,
                'type'         => $c->type,
                'reference_id' => $c->reference_id,
                'subject'      => $subject,
                'buyer_id'     => $c->buyer_id,
                'artist_id'    => $c->artist_id,
                'buyer'        => $this->userBrief($c->buyer),
                'artist'       => $this->userBrief($c->artist),
                // lastMessage is HasMany(latest+limit 1) — flatten to a single object.
                'last_message' => $c->lastMessage->first(),
                'created_at'   => $c->created_at,
                'updated_at'   => $c->updated_at,
            ];
        });

        return $this->success($payload);
    }

    /**
     * Create or return a direct conversation between the current user and another user.
     * Accepts { with_username } or { with_user_id }.
     */
    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'with_username' => ['required_without:with_user_id', 'string'],
            'with_user_id'  => ['required_without:with_username', 'integer'],
        ]);

        $user = $request->user();

        $other = isset($data['with_username'])
            ? User::where('username', $data['with_username'])->where('is_active', true)->first()
            : User::where('id', $data['with_user_id'])->where('is_active', true)->first();

        if (! $other) {
            return $this->notFound('User not found.');
        }

        if ($other->id === $user->id) {
            return $this->error('Cannot chat with yourself.', 422);
        }

        // Canonical ordering: smaller ID → buyer_id, larger → artist_id.
        // reference_id = 0 for direct chats so the composite unique index holds.
        $buyerId  = min($user->id, $other->id);
        $artistId = max($user->id, $other->id);

        $conversation = Conversation::firstOrCreate([
            'type'         => 'direct',
            'buyer_id'     => $buyerId,
            'artist_id'    => $artistId,
            'reference_id' => 0,
        ]);

        $conversation->load(['buyer', 'artist', 'lastMessage']);

        return $this->success([
            'id'           => $conversation->id,
            'type'         => $conversation->type,
            'buyer_id'     => $conversation->buyer_id,
            'artist_id'    => $conversation->artist_id,
            'buyer'        => $this->userBrief($conversation->buyer),
            'artist'       => $this->userBrief($conversation->artist),
            'last_message' => $conversation->lastMessage->first(),
            'created_at'   => $conversation->created_at,
            'updated_at'   => $conversation->updated_at,
        ]);
    }

    private function userBrief(?User $u): ?array
    {
        if (! $u) {
            return null;
        }
        return [
            'id'       => $u->id,
            'name'     => $u->name,
            'username' => $u->username,
            'avatar'   => $u->avatar ? ImageHelper::url($u->avatar) : null,
        ];
    }

    public function show(Request $request, Conversation $conversation): JsonResponse
    {
        $this->authorizeAccess($request, $conversation);

        $conversation->load(['buyer', 'artist', 'messages.sender', 'messages.attachments']);

        // Mark all messages from the other party as read
        $conversation->messages()
            ->where('sender_id', '!=', $request->user()->id)
            ->whereNull('read_at')
            ->update(['read_at' => now()]);

        return $this->success([
            'id'         => $conversation->id,
            'type'       => $conversation->type,
            'reference_id' => $conversation->reference_id,
            'buyer'      => ['id' => $conversation->buyer->id, 'name' => $conversation->buyer->name, 'avatar' => $conversation->buyer->avatar],
            'artist'     => ['id' => $conversation->artist->id, 'name' => $conversation->artist->name, 'avatar' => $conversation->artist->avatar],
            'messages'   => $conversation->messages->map(fn ($m) => [
                'id'          => $m->id,
                'body'        => $m->body,
                'sender'      => ['id' => $m->sender->id, 'name' => $m->sender->name],
                'attachments' => $m->attachments->map(fn ($a) => ['id' => $a->id, 'url' => $a->url, 'type' => $a->type]),
                'read_at'     => $m->read_at,
                'created_at'  => $m->created_at,
            ]),
        ]);
    }

    private function authorizeAccess(Request $request, Conversation $conversation): void
    {
        $user = $request->user();
        if (! $user->isAdmin() && $conversation->buyer_id !== $user->id && $conversation->artist_id !== $user->id) {
            abort(403, 'Access denied.');
        }
    }
}
