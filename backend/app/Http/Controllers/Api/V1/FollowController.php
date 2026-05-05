<?php

namespace App\Http\Controllers\Api\V1;

use App\Models\Follow;
use App\Models\User;
use App\Services\NotificationService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class FollowController extends ApiController
{
    public function __construct(private readonly NotificationService $notifier)
    {
    }

    /**
     * POST /api/v1/artists/{username}/follow
     */
    public function follow(Request $request, string $username): JsonResponse
    {
        $artist = User::where('username', $username)->first();
        if (! $artist) {
            return $this->notFound('Artist not found.');
        }
        if ($artist->id === $request->user()->id) {
            return $this->error('You cannot follow yourself.', 422);
        }

        $follow = Follow::firstOrCreate([
            'follower_id'  => $request->user()->id,
            'following_id' => $artist->id,
        ]);

        if ($follow->wasRecentlyCreated) {
            $this->notifier->send(
                $artist,
                'follow.new',
                [
                    'follower_id'   => $request->user()->id,
                    'follower_name' => $request->user()->name,
                ]
            );
        }

        return $this->success([
            'following'       => true,
            'followers_count' => Follow::where('following_id', $artist->id)->count(),
        ]);
    }

    /**
     * DELETE /api/v1/artists/{username}/follow
     */
    public function unfollow(Request $request, string $username): JsonResponse
    {
        $artist = User::where('username', $username)->first();
        if (! $artist) {
            return $this->notFound('Artist not found.');
        }

        Follow::where('follower_id', $request->user()->id)
            ->where('following_id', $artist->id)
            ->delete();

        return $this->success([
            'following'       => false,
            'followers_count' => Follow::where('following_id', $artist->id)->count(),
        ]);
    }
}
