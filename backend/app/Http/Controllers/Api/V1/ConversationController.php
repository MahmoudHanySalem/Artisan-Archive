<?php

namespace App\Http\Controllers\Api\V1;

use App\Models\Conversation;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ConversationController extends ApiController
{
    public function index(Request $request): JsonResponse
    {
        $user = $request->user();

        $conversations = Conversation::where('buyer_id', $user->id)
            ->orWhere('artist_id', $user->id)
            ->with(['buyer', 'artist', 'lastMessage'])
            ->orderByDesc('updated_at')
            ->paginate(20);

        return $this->paginated($conversations);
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
