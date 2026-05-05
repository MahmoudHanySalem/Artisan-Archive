<?php

namespace App\Http\Controllers\Api\V1;

use App\Helpers\ImageHelper;
use App\Models\ArtistService;
use App\Models\Favorite;
use App\Models\Post;
use App\Models\Product;
use App\Models\ProductReview;
use App\Models\User;
use Illuminate\Http\JsonResponse;

class BuyerProfileController extends ApiController
{
    /**
     * Public buyer/user profile by username.
     * Surfaces what the user *likes* (favorite products + services) and what they've said (reviews).
     */
    public function show(string $username): JsonResponse
    {
        $user = User::where('username', $username)
            ->where('is_active', true)
            ->with(['artistProfile'])
            ->first();

        if (! $user) {
            return $this->notFound('User not found.');
        }

        $productFavorites = Favorite::where('user_id', $user->id)
            ->where('favoritable_type', Product::class)
            ->with(['favoritable.artist', 'favoritable.images', 'favoritable.category'])
            ->orderByDesc('created_at')
            ->get();

        $serviceFavorites = Favorite::where('user_id', $user->id)
            ->where('favoritable_type', ArtistService::class)
            ->with(['favoritable.artist', 'favoritable.category'])
            ->orderByDesc('created_at')
            ->get();

        $reviews = ProductReview::where('buyer_id', $user->id)
            ->with(['product:id,title,artist_id', 'product.images', 'product.artist:id,name,username'])
            ->orderByDesc('created_at')
            ->limit(50)
            ->get();

        // Posts the buyer has liked, ordered by like recency.
        $likedPosts = Post::query()
            ->select('posts.*')
            ->join('post_likes', 'post_likes.post_id', '=', 'posts.id')
            ->where('post_likes.user_id', $user->id)
            ->where('posts.status', 'published')
            ->with(['artist:id,name,username,avatar', 'linkedProduct.images'])
            ->orderByDesc('post_likes.created_at')
            ->limit(50)
            ->get();

        $favoriteProducts = $productFavorites
            ->filter(fn ($f) => $f->favoritable !== null)
            ->map(fn ($f) => $this->productResource($f->favoritable))
            ->values();

        $favoriteServices = $serviceFavorites
            ->filter(fn ($f) => $f->favoritable !== null)
            ->map(fn ($f) => $this->serviceResource($f->favoritable))
            ->values();

        // Reuse PostController's resource serializer so this matches the
        // shape FeedPostCard already consumes.
        $viewerId = optional(auth('sanctum')->user())->id;
        $postCtrl = app(PostController::class);
        $favoritePosts = $likedPosts->map(
            fn (Post $p) => $postCtrl->resource($p, $viewerId)
        )->values();

        return $this->success([
            'id'          => $user->id,
            'name'        => $user->name,
            'username'    => $user->username,
            'role'        => $user->role,
            'avatar'      => $user->avatar ? ImageHelper::url($user->avatar) : null,
            'bio'         => $user->bio,
            'governorate' => $user->governorate,
            'joined_at'   => $user->created_at,
            'is_artist'   => $user->isArtist(),
            'artist_profile' => $user->artistProfile ? [
                'specialties'        => $user->artistProfile->specialties,
                'craft_description'  => $user->artistProfile->craft_description,
                'commission_status'  => $user->artistProfile->commission_status,
                'average_rating'     => $user->artistProfile->average_rating,
                'total_reviews'      => $user->artistProfile->total_reviews,
            ] : null,
            'favorite_products' => $favoriteProducts,
            'favorite_services' => $favoriteServices,
            'favorite_posts'    => $favoritePosts,
            'reviews' => $reviews->map(fn ($r) => [
                'id'         => $r->id,
                'rating'     => $r->rating,
                'comment'    => $r->comment,
                'created_at' => $r->created_at,
                'product'    => $r->product ? [
                    'id'     => $r->product->id,
                    'title'  => $r->product->title,
                    'image'  => $r->product->images->first()?->url,
                    'artist' => $r->product->artist ? [
                        'id'       => $r->product->artist->id,
                        'name'     => $r->product->artist->name,
                        'username' => $r->product->artist->username,
                    ] : null,
                ] : null,
            ]),
            'stats' => [
                'favorite_products' => $favoriteProducts->count(),
                'favorite_services' => $favoriteServices->count(),
                'favorite_posts'    => $favoritePosts->count(),
                'total_reviews'     => $reviews->count(),
            ],
        ]);
    }

    private function productResource(Product $product): array
    {
        return [
            'id'             => $product->id,
            'title'          => $product->title,
            'price'          => $product->price,
            'stock'          => $product->stock,
            'average_rating' => $product->average_rating,
            'total_reviews'  => $product->total_reviews,
            'images'         => $product->relationLoaded('images')
                ? $product->images->map(fn ($img) => [
                    'id'         => $img->id,
                    'url'        => $img->url,
                    'is_primary' => $img->is_primary,
                ])
                : [],
            'category'       => $product->relationLoaded('category') && $product->category
                ? [
                    'id'   => $product->category->id,
                    'name' => is_string($raw = $product->category->getRawOriginal('name'))
                        ? json_decode($raw, true)
                        : $raw,
                    'slug' => $product->category->slug,
                ]
                : null,
            'artist'         => $product->relationLoaded('artist') && $product->artist
                ? [
                    'id'       => $product->artist->id,
                    'name'     => $product->artist->name,
                    'username' => $product->artist->username,
                    'avatar'   => $product->artist->avatar ? ImageHelper::url($product->artist->avatar) : null,
                ]
                : null,
        ];
    }

    private function serviceResource(ArtistService $service): array
    {
        $images = collect($service->images ?? [])->map(fn ($p) => [
            'path' => $p,
            'url'  => ImageHelper::url($p),
        ])->values()->all();

        return [
            'id'              => $service->id,
            'artist_id'       => $service->artist_id,
            'title'           => $service->title,
            'description'     => $service->description,
            'price_min'       => $service->price_min,
            'price_max'       => $service->price_max,
            'delivery_days'   => $service->delivery_days,
            'revision_limit'  => $service->revision_limit,
            'images'          => $images,
            'tags'            => $service->tags ?? [],
            'is_verified'     => (bool) ($service->artist?->artistProfile?->is_verified ?? false),
            'category'        => $service->relationLoaded('category') && $service->category
                ? [
                    'id'   => $service->category->id,
                    'name' => is_string($raw = $service->category->getRawOriginal('name'))
                        ? json_decode($raw, true)
                        : $raw,
                    'slug' => $service->category->slug,
                ]
                : null,
            'artist'          => $service->relationLoaded('artist') && $service->artist
                ? [
                    'id'             => $service->artist->id,
                    'name'           => $service->artist->name,
                    'username'       => $service->artist->username,
                    'avatar'         => $service->artist->avatar ? ImageHelper::url($service->artist->avatar) : null,
                    'average_rating' => (float) ($service->artist->artistProfile?->average_rating ?? 0),
                    'total_reviews'  => (int) ($service->artist->artistProfile?->total_reviews ?? 0),
                ]
                : null,
        ];
    }
}
