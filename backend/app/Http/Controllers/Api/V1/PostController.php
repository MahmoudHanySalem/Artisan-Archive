<?php

namespace App\Http\Controllers\Api\V1;

use App\Helpers\ImageHelper;
use App\Http\Requests\Post\StorePostRequest;
use App\Http\Requests\Post\UpdatePostRequest;
use App\Models\Follow;
use App\Models\Post;
use App\Models\PostLike;
use App\Models\SavedPost;
use App\Models\User;
use App\Services\NotificationService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class PostController extends ApiController
{
    public function __construct(private readonly NotificationService $notifier)
    {
    }

    /**
     * GET /api/v1/feed
     * Public discovery feed of published posts. Supports a category filter
     * matching the design pills (all / finished / in_progress / learn).
     */
    public function feed(Request $request): JsonResponse
    {
        $query = Post::published()
            ->with(['artist.artistProfile', 'linkedProduct.images'])
            ->withCount('comments')
            ->orderByDesc('created_at');

        $filter = $request->get('category', 'all');
        $map = [
            'finished'    => 'finished_work',
            'in_progress' => 'work_in_progress',
            'learn'       => 'educational',
        ];
        if (isset($map[$filter])) {
            $query->where('category', $map[$filter]);
        }

        if ($request->filled('artist_id')) {
            $query->where('artist_id', $request->integer('artist_id'));
        }

        if ($request->filled('hashtag')) {
            $query->whereJsonContains('hashtags', $request->string('hashtag'));
        }

        $posts = $query->paginate($request->integer('per_page', 12));

        // Public route — $request->user() uses the web guard and returns null.
        // Explicitly resolve via the sanctum guard so liked/following state
        // is returned correctly for authenticated visitors.
        $userId = optional(auth('sanctum')->user())->id;

        return $this->paginated(
            $posts->through(fn (Post $p) => $this->resource($p, $userId))
        );
    }

    /**
     * GET /api/v1/posts/{post}
     */
    public function show(Request $request, Post $post): JsonResponse
    {
        $authUser = auth('sanctum')->user();

        if ($post->status !== 'published') {
            $owner = $authUser && $authUser->id === $post->artist_id;
            if (! $owner && ! ($authUser && $authUser->isAdmin())) {
                return $this->notFound('Post not found.');
            }
        }

        $post->load(['artist.artistProfile', 'linkedProduct.images', 'comments.user']);

        $userId = optional($authUser)->id;
        $data   = $this->resource($post, $userId, withComments: true);

        // recommended products by the same artist (for the "Featured in this post" sidebar)
        $featured = $post->artist
            ? $post->artist->products()
                ->with('images')
                ->where('status', 'active')
                ->take(3)
                ->get()
                ->map(fn ($p) => [
                    'id'      => $p->id,
                    'title'   => $p->title,
                    'price'   => (float) $p->price,
                    'stock'   => $p->stock,
                    'thumb'   => optional($p->primaryImage())->url,
                ])
            : collect();

        $data['featured_products'] = $featured;

        return $this->success($data);
    }

    /**
     * POST /api/v1/posts
     * Multipart form: caption, hashtags[], category, status, media[], linked_product_id
     */
    public function store(StorePostRequest $request): JsonResponse
    {
        $data = $request->validated();

        $mediaPaths = [];
        if ($request->hasFile('media')) {
            foreach ($request->file('media') as $file) {
                $mediaPaths[] = ImageHelper::store($file, 'posts');
            }
        }

        $post = Post::create([
            'artist_id'         => $request->user()->id,
            'title'             => $data['title']             ?? null,
            'caption'           => $data['caption'],
            'category'          => $data['category']          ?? 'finished_work',
            'type'              => $this->detectType($mediaPaths, $data['type'] ?? null),
            'status'            => $data['status']            ?? 'published',
            'hashtags'          => $data['hashtags']          ?? [],
            'linked_product_id' => $data['linked_product_id'] ?? null,
            'media_paths'       => $mediaPaths,
        ]);

        $post->load(['artist.artistProfile', 'linkedProduct.images']);

        return $this->created($this->resource($post, $request->user()->id), 'Post created.');
    }

    /**
     * PUT /api/v1/posts/{post}
     */
    public function update(UpdatePostRequest $request, Post $post): JsonResponse
    {
        $data = $request->validated();

        // strip removed media first
        $existing = $post->media_paths ?? [];
        $removed  = $data['remove_media'] ?? [];
        if ($removed) {
            $existing = array_values(array_diff($existing, $removed));
            foreach ($removed as $path) {
                ImageHelper::delete($path);
            }
        }

        // append new uploads
        if ($request->hasFile('media')) {
            foreach ($request->file('media') as $file) {
                $existing[] = ImageHelper::store($file, 'posts');
            }
        }

        $post->update(array_filter([
            'title'             => $data['title']             ?? $post->title,
            'caption'           => $data['caption']           ?? $post->caption,
            'category'          => $data['category']          ?? $post->category,
            'status'            => $data['status']            ?? $post->status,
            'hashtags'          => $data['hashtags']          ?? $post->hashtags,
            'linked_product_id' => array_key_exists('linked_product_id', $data)
                ? $data['linked_product_id']
                : $post->linked_product_id,
            'media_paths'       => $existing,
            'type'              => $this->detectType($existing, $post->type),
        ], fn ($v) => $v !== null || true /* keep nullables */));

        $post->load(['artist.artistProfile', 'linkedProduct.images']);

        return $this->success($this->resource($post->fresh(['artist.artistProfile', 'linkedProduct.images']), $request->user()->id), 'Post updated.');
    }

    /**
     * DELETE /api/v1/posts/{post}
     */
    public function destroy(Request $request, Post $post): JsonResponse
    {
        $this->authorizeOwner($request, $post);

        foreach (($post->media_paths ?? []) as $path) {
            ImageHelper::delete($path);
        }

        $post->delete(); // soft delete

        return $this->success(null, 'Post deleted.');
    }

    /**
     * POST /api/v1/posts/{post}/like  (idempotent)
     * DELETE /api/v1/posts/{post}/like
     */
    public function like(Request $request, Post $post): JsonResponse
    {
        $userId = $request->user()->id;

        DB::transaction(function () use ($post, $userId) {
            $created = PostLike::firstOrCreate([
                'user_id' => $userId,
                'post_id' => $post->id,
            ]);
            if ($created->wasRecentlyCreated) {
                $post->increment('likes_count');
            }
        });

        return $this->success([
            'liked'       => true,
            'likes_count' => $post->fresh()->likes_count,
        ]);
    }

    public function unlike(Request $request, Post $post): JsonResponse
    {
        $userId = $request->user()->id;

        DB::transaction(function () use ($post, $userId) {
            $deleted = PostLike::where('user_id', $userId)
                ->where('post_id', $post->id)
                ->delete();
            if ($deleted) {
                $post->decrement('likes_count');
            }
        });

        return $this->success([
            'liked'       => false,
            'likes_count' => max(0, $post->fresh()->likes_count),
        ]);
    }

    public function save(Request $request, Post $post): JsonResponse
    {
        $userId = $request->user()->id;

        SavedPost::firstOrCreate([
            'user_id' => $userId,
            'post_id' => $post->id,
        ]);

        return $this->success(['saved' => true]);
    }

    public function unsave(Request $request, Post $post): JsonResponse
    {
        $userId = $request->user()->id;

        SavedPost::where('user_id', $userId)
            ->where('post_id', $post->id)
            ->delete();

        return $this->success(['saved' => false]);
    }

    /**
     * GET /api/v1/posts/saved — the authenticated user's saved posts.
     */
    public function savedPosts(Request $request): JsonResponse
    {
        $userId = $request->user()->id;

        $posts = SavedPost::where('user_id', $userId)
            ->with(['post.artist.artistProfile', 'post.linkedProduct.images'])
            ->orderByDesc('created_at')
            ->get()
            ->map(fn (SavedPost $sp) => $this->resource($sp->post, $userId));

        return $this->success($posts);
    }

    /**
     * GET /api/v1/users/{username}/saved-posts — a specific user's saved posts (public).
     */
    public function savedPostsByUser(string $username): JsonResponse
    {
        $user = User::where('username', $username)->first();

        if (!$user) {
            return $this->notFound('User not found.');
        }

        $viewerId = optional(auth('sanctum')->user())->id;

        $posts = SavedPost::where('user_id', $user->id)
            ->whereHas('post', fn ($q) => $q->where('status', 'published'))
            ->with(['post.artist.artistProfile', 'post.linkedProduct.images'])
            ->orderByDesc('created_at')
            ->get()
            ->map(fn (SavedPost $sp) => $this->resource($sp->post, $viewerId));

        return $this->success($posts);
    }

    /**
     * GET /api/v1/posts/liked — published posts the authenticated user has liked,
     * ordered by like recency (most recently liked first).
     */
    public function likedPosts(Request $request): JsonResponse
    {
        $userId = $request->user()->id;

        $posts = Post::query()
            ->select('posts.*')
            ->join('post_likes', 'post_likes.post_id', '=', 'posts.id')
            ->where('post_likes.user_id', $userId)
            ->where('posts.status', 'published')
            ->with(['artist.artistProfile', 'linkedProduct.images'])
            ->orderByDesc('post_likes.created_at')
            ->get()
            ->map(fn (Post $p) => $this->resource($p, $userId));

        return $this->success($posts);
    }

    /**
     * GET /api/v1/posts/by-ids?ids=1,2,3 — fetch posts by a list of IDs.
     * Used to hydrate "Saved Posts" (bookmarks persisted in localStorage).
     */
    public function byIds(Request $request): JsonResponse
    {
        $ids = collect(explode(',', (string) $request->query('ids', '')))
            ->map(fn ($s) => (int) trim($s))
            ->filter()
            ->take(100) // safety cap
            ->values();

        if ($ids->isEmpty()) {
            return $this->success([]);
        }

        $userId = optional(auth('sanctum')->user())->id;

        $posts = Post::whereIn('id', $ids)
            ->where('status', 'published')
            ->with(['artist.artistProfile', 'linkedProduct.images'])
            ->get()
            ->sortBy(fn (Post $p) => array_search($p->id, $ids->all()))
            ->values()
            ->map(fn (Post $p) => $this->resource($p, $userId));

        return $this->success($posts);
    }

    /**
     * GET /api/v1/artist/posts — current artist's posts (drafts + published)
     */
    public function artistPosts(Request $request): JsonResponse
    {
        $this->authorizeArtist($request);

        $status = $request->get('status'); // 'draft' | 'published' | null

        $query = Post::with(['artist', 'linkedProduct'])
            ->where('artist_id', $request->user()->id)
            ->withCount('comments')
            ->orderByDesc('created_at');

        if (in_array($status, ['draft', 'published'], true)) {
            $query->where('status', $status);
        }

        $posts = $query->get()->map(fn (Post $p) => $this->resource($p, $request->user()->id));

        return $this->success($posts);
    }

    /**
     * GET /api/v1/curated-artists — top 3 artists by follower count.
     */
    public function curatedArtists(Request $request): JsonResponse
    {
        $viewerId = optional(auth('sanctum')->user())->id;

        $artists = User::where('role', 'artist')
            ->withCount('followers')
            ->with('artistProfile')
            ->orderByDesc('followers_count')
            ->take(3)
            ->get();

        $data = $artists->map(function (User $artist) use ($viewerId) {
            $following = $viewerId
                ? Follow::where('follower_id', $viewerId)
                    ->where('following_id', $artist->id)
                    ->exists()
                : false;

            $craft = $this->buildRole($artist);

            return [
                'id'        => $artist->id,
                'name'      => $artist->name,
                'username'  => $artist->username,
                'avatar'    => $artist->avatar ? ImageHelper::url($artist->avatar) : null,
                'craft'     => $craft,
                'following' => $following,
            ];
        });

        return $this->success($data);
    }

    /**
     * GET /api/v1/trending-hashtags — top 3 hashtags by recent post count.
     */
    public function trendingHashtags(): JsonResponse
    {
        $rows = Post::published()
            ->whereNotNull('hashtags')
            ->where('created_at', '>=', now()->subDays(60))
            ->pluck('hashtags');

        $counts = [];
        foreach ($rows as $tags) {
            foreach (($tags ?? []) as $tag) {
                $key = ltrim((string) $tag, '#');
                $counts[$key] = ($counts[$key] ?? 0) + 1;
            }
        }

        arsort($counts);

        $top = array_slice($counts, 0, 3, true);

        return $this->success(
            collect($top)->map(fn ($count, $tag) => [
                'tag'         => $tag,
                'posts_count' => $count,
            ])->values()
        );
    }

    public function artistPostsStats(Request $request): JsonResponse
    {
        $this->authorizeArtist($request);

        $artistId = $request->user()->id;
        $total     = Post::where('artist_id', $artistId)->count();
        $published = Post::where('artist_id', $artistId)->where('status', 'published')->count();
        $drafts    = Post::where('artist_id', $artistId)->where('status', 'draft')->count();

        return $this->success(compact('total', 'published', 'drafts'));
    }

    // ── Helpers ───────────────────────────────────────────────────────────────

    /**
     * Build the post payload consumed by the frontend FeedPostCard / detail page.
     */
    public function resource(Post $post, ?int $viewerId = null, bool $withComments = false): array
    {
        $mediaPaths = $post->media_paths ?? [];
        $primary    = $mediaPaths[0] ?? null;

        $artist = $post->artist;
        $profile = $artist?->artistProfile;
        $role = trim(($profile?->craft_description ? null : null) . '');
        $roleLabel = $profile?->display_name ?: ($artist?->name ?? '');

        $followersCount = $artist
            ? Follow::where('following_id', $artist->id)->count()
            : 0;
        $isFollowing = ($viewerId && $artist)
            ? Follow::where('follower_id', $viewerId)
                ->where('following_id', $artist->id)
                ->exists()
            : false;

        $liked = $viewerId
            ? PostLike::where('user_id', $viewerId)
                ->where('post_id', $post->id)
                ->exists()
            : false;

        $saved = $viewerId
            ? SavedPost::where('user_id', $viewerId)
                ->where('post_id', $post->id)
                ->exists()
            : false;

        $linked = $post->linkedProduct;
        $linkedThumb = $linked
            ? optional($linked->primaryImage())->url
            : null;

        $data = [
            'id'        => $post->id,
            'title'     => $post->title,
            'caption'   => $post->caption,
            'type'      => $post->type,
            'category'  => $post->category, // raw enum
            'badge'     => $this->categoryToBadge($post->category),
            'status'    => $post->status,
            'hashtags'  => $post->hashtags ?? [],
            'media'        => array_map(fn ($p) => ImageHelper::url($p), $mediaPaths),
            'media_paths'  => $mediaPaths, // raw paths, used by edit form's remove_media[]
            'media_url'    => $primary ? ImageHelper::url($primary) : null,
            'mediaType' => $this->detectType($mediaPaths, $post->type) === 'video' ? 'video' : 'image',
            'likes'     => (int) $post->likes_count,
            'comments'  => (int) ($post->comments_count ?? $post->comments_count),
            'liked'     => $liked,
            'saved'     => $saved,
            'created_at' => optional($post->created_at)->toISOString(),
            'artist'    => $artist
                ? [
                    'id'        => $artist->id,
                    'name'      => $artist->name,
                    'username'  => $artist->username,
                    'role'      => $this->buildRole($artist),
                    'avatar'    => $artist->avatar ? ImageHelper::url($artist->avatar) : null,
                    'verified'  => (bool) ($profile?->is_verified ?? false),
                    'followers' => $followersCount,
                    'following' => $isFollowing,
                ]
                : null,
            'product'   => $linked
                ? [
                    'id'     => $linked->id,
                    'title'  => $linked->title,
                    'price'  => (float) $linked->price,
                    'status' => $linked->stock > 0 ? 'Available Now' : 'Coming Soon',
                    'thumb'  => $linkedThumb,
                ]
                : null,
        ];

        if ($withComments && $post->relationLoaded('comments')) {
            $data['comments_list'] = $post->comments->map(fn ($c) => [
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
            ])->values();
        }

        return $data;
    }

    private function categoryToBadge(?string $category): ?string
    {
        return match ($category) {
            'work_in_progress' => 'in_progress',
            'finished_work'    => 'finished',
            'educational'      => 'learn',
            default            => null,
        };
    }

    private function buildRole(User $artist): string
    {
        $profile = $artist->artistProfile;
        $craft   = $profile?->display_name
            ?: (is_array($profile?->specialties) && count($profile->specialties) > 0
                ? $profile->specialties[0]
                : null);

        $location = $artist->governorate;

        if ($craft && $location) return "{$craft} • {$location}";
        if ($craft)              return $craft;
        if ($location)           return $location;
        return '';
    }

    private function detectType(array $mediaPaths, ?string $fallback): string
    {
        foreach ($mediaPaths as $p) {
            if (preg_match('/\.mp4$/i', $p)) return 'video';
        }
        if (count($mediaPaths) > 0) return 'image';
        return $fallback ?? 'text';
    }

    private function authorizeOwner(Request $request, Post $post): void
    {
        $user = $request->user();
        if (! $user->isAdmin() && $post->artist_id !== $user->id) {
            abort(403, 'You do not own this post.');
        }
    }

    private function authorizeArtist(Request $request): void
    {
        if (! $request->user()->isArtist()) {
            abort(403, 'Only artists can manage posts.');
        }
    }
}
