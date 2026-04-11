<?php

namespace App\Http\Controllers\Api\V1;

use App\Events\MessageSent;
use App\Helpers\ImageHelper;
use App\Models\Conversation;
use App\Models\Message;
use App\Models\User;
use App\Services\NotificationService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class MessageController extends ApiController
{
    public function __construct(private NotificationService $notificationService) {}
    public function index(Request $request, Conversation $conversation): JsonResponse
    {
        $this->authorizeAccess($request, $conversation);

        $messages = $conversation->messages()
            ->with(['sender', 'attachments'])
            ->orderByDesc('created_at')
            ->paginate(30);

        return $this->paginated($messages);
    }

    public function store(Request $request, Conversation $conversation): JsonResponse
    {
        $this->authorizeAccess($request, $conversation);

        $data = $request->validate([
            'body'         => ['nullable', 'string', 'max:2000'],
            'attachments'  => ['nullable', 'array', 'max:5'],
            'attachments.*'=> ['required', 'file', 'mimes:jpg,jpeg,png,webp,pdf', 'max:5120'],
        ]);

        if (empty($data['body']) && ! $request->hasFile('attachments')) {
            return $this->error('Message must have text or attachments.', 422);
        }

        $message = $conversation->messages()->create([
            'sender_id' => $request->user()->id,
            'body'      => $data['body'] ?? null,
        ]);

        if ($request->hasFile('attachments')) {
            foreach ($request->file('attachments') as $file) {
                $mimeType = $file->getMimeType();
                $type     = str_starts_with($mimeType, 'image/') ? 'image' : 'file';
                $path     = ImageHelper::store($file, 'chat-attachments');
                $message->attachments()->create([
                    'path'          => $path,
                    'type'          => $type,
                    'original_name' => $file->getClientOriginalName(),
                ]);
            }
        }

        $message->load(['sender', 'attachments']);

        $payload = [
            'id'          => $message->id,
            'body'        => $message->body,
            'sender'      => ['id' => $message->sender->id, 'name' => $message->sender->name],
            'attachments' => $message->attachments->map(fn ($a) => ['id' => $a->id, 'url' => $a->url, 'type' => $a->type]),
            'created_at'  => $message->created_at,
        ];

        // Broadcast via Reverb
        broadcast(new MessageSent($conversation->id, $payload))->toOthers();

        // Touch conversation to update updated_at for sorting
        $conversation->touch();

        // Notify the other participant
        $recipientId = $conversation->buyer_id === $request->user()->id
            ? $conversation->artist_id
            : $conversation->buyer_id;
        $recipient = User::find($recipientId);
        if ($recipient) {
            $this->notificationService->send($recipient, 'new_message', [
                'title'           => 'New Message',
                'body'            => "{$request->user()->name} sent you a message.",
                'conversation_id' => $conversation->id,
            ]);
        }

        return $this->created($payload, 'Message sent.');
    }

    private function authorizeAccess(Request $request, Conversation $conversation): void
    {
        $user = $request->user();
        if (! $user->isAdmin() && $conversation->buyer_id !== $user->id && $conversation->artist_id !== $user->id) {
            abort(403, 'Access denied.');
        }
    }
}
