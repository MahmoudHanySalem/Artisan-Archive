<?php

namespace App\Http\Controllers\Api\V1;

use App\Helpers\ImageHelper;
use App\Http\Requests\Post\StorePostCommentRequest;
use App\Models\Post;
use App\Models\PostComment;
use App\Services\NotificationService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class PostCommentController extends ApiController
{
    public function __construct(private readonly NotificationService $notifier)
    {
    }

    public function index(Post $post): JsonResponse
    {
        $comments = $post->comments()
            ->with('user')
            ->paginate(20);

        return $this->paginated(
            $comments->through(fn (PostComment $c) => $this->resource($c))
        );
    }

    public function store(StorePostCommentRequest $request, Post $post): JsonResponse
    {
        $comment = DB::transaction(function () use ($request, $post) {
            $c = PostComment::create([
                'user_id' => $request->user()->id,
                'post_id' => $post->id,
                'body'    => $request->validated()['body'],
            ]);
            $post->increment('comments_count');
            return $c;
        });

        // Notify the post owner (skip when artist comments on their own post)
        if ($post->artist_id !== $request->user()->id && $post->artist) {
            $this->notifier->send(
                $post->artist,
                'post.comment',
                [
                    'post_id'      => $post->id,
                    'post_title'   => $post->title,
                    'comment_id'   => $comment->id,
                    'commenter'    => $request->user()->name,
                    'commenter_id' => $request->user()->id,
                    'preview'      => mb_substr($comment->body, 0, 140),
                ]
            );
        }

        $comment->load('user');
        return $this->created($this->resource($comment), 'Comment posted.');
    }

    public function destroy(Request $request, Post $post, PostComment $comment): JsonResponse
    {
        if ($comment->post_id !== $post->id) {
            return $this->notFound();
        }

        $user = $request->user();
        $isOwner       = $comment->user_id  === $user->id;
        $isPostAuthor  = $post->artist_id   === $user->id;

        if (! $isOwner && ! $isPostAuthor && ! $user->isAdmin()) {
            return $this->forbidden();
        }

        DB::transaction(function () use ($comment, $post) {
            $comment->delete(); // soft delete
            $post->decrement('comments_count');
        });

        return $this->success(null, 'Comment deleted.');
    }

    private function resource(PostComment $c): array
    {
        return [
            'id'         => $c->id,
            'body'       => $c->body,
            'created_at' => optional($c->created_at)->toISOString(),
            'user'       => $c->user
                ? [
                    'id'     => $c->user->id,
                    'name'   => $c->user->name,
                    'avatar' => $c->user->avatar ? ImageHelper::url($c->user->avatar) : null,
                ]
                : null,
        ];
    }
}
