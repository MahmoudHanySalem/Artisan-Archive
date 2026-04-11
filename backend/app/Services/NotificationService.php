<?php

namespace App\Services;

use App\Events\NotificationEvent;
use App\Models\AppNotification;
use App\Models\User;
use Illuminate\Support\Facades\Mail;

class NotificationService
{
    /**
     * Create an in-app notification and broadcast it in real-time.
     */
    public function send(User $user, string $type, array $data): AppNotification
    {
        $notification = AppNotification::create([
            'user_id' => $user->id,
            'type'    => $type,
            'data'    => $data,
        ]);

        // Broadcast via Reverb for real-time updates
        broadcast(new NotificationEvent($user->id, [
            'id'         => $notification->id,
            'type'       => $notification->type,
            'data'       => $notification->data,
            'read_at'    => null,
            'created_at' => $notification->created_at->toISOString(),
        ]))->toOthers();

        return $notification;
    }

    /**
     * Notify multiple users at once.
     */
    public function sendToMany(array $users, string $type, array $data): void
    {
        foreach ($users as $user) {
            $this->send($user, $type, $data);
        }
    }

    /**
     * Send an in-app notification + queue an email.
     */
    public function sendWithEmail(User $user, string $type, array $data, string $mailable): AppNotification
    {
        $notification = $this->send($user, $type, $data);

        Mail::to($user->email)->queue(new $mailable($user, $data));

        return $notification;
    }
}
