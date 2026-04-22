<?php

namespace App\Http\Controllers\Api\V1;

use App\Helpers\ImageHelper;
use App\Models\ArtistService;
use App\Models\Favorite;
use App\Models\Product;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class FavoriteController extends ApiController
{
    private const TYPES = [
        'product' => Product::class,
        'service' => ArtistService::class,
    ];

    public function index(Request $request): JsonResponse
    {
        $userId = $request->user()->id;

        $productFavorites = Favorite::where('user_id', $userId)
            ->where('favoritable_type', Product::class)
            ->with(['favoritable.artist', 'favoritable.images', 'favoritable.category'])
            ->orderByDesc('created_at')
            ->get();

        $serviceFavorites = Favorite::where('user_id', $userId)
            ->where('favoritable_type', ArtistService::class)
            ->with(['favoritable.artist', 'favoritable.category'])
            ->orderByDesc('created_at')
            ->get();

        return $this->success([
            'products' => $productFavorites
                ->filter(fn ($f) => $f->favoritable !== null)
                ->map(fn ($f) => $this->productResource($f->favoritable))
                ->values(),
            'services' => $serviceFavorites
                ->filter(fn ($f) => $f->favoritable !== null)
                ->map(fn ($f) => $this->serviceResource($f->favoritable))
                ->values(),
        ]);
    }

    public function ids(Request $request): JsonResponse
    {
        $userId = $request->user()->id;
        $favorites = Favorite::where('user_id', $userId)->get(['favoritable_type', 'favoritable_id']);

        return $this->success([
            'product_ids' => $favorites
                ->where('favoritable_type', Product::class)
                ->pluck('favoritable_id')
                ->values(),
            'service_ids' => $favorites
                ->where('favoritable_type', ArtistService::class)
                ->pluck('favoritable_id')
                ->values(),
        ]);
    }

    public function toggle(Request $request, string $type, int $id): JsonResponse
    {
        if (! isset(self::TYPES[$type])) {
            return $this->error('Invalid favoritable type.', 422);
        }

        $modelClass = self::TYPES[$type];
        $target = $modelClass::find($id);
        if (! $target) {
            return $this->notFound();
        }

        $existing = Favorite::where('user_id', $request->user()->id)
            ->where('favoritable_type', $modelClass)
            ->where('favoritable_id', $id)
            ->first();

        if ($existing) {
            $existing->delete();
            return $this->success(['favorited' => false], 'Removed from favorites.');
        }

        Favorite::create([
            'user_id'          => $request->user()->id,
            'favoritable_type' => $modelClass,
            'favoritable_id'   => $id,
        ]);

        return $this->success(['favorited' => true], 'Added to favorites.');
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
                ? $product->images->map(fn ($img) => ['id' => $img->id, 'url' => $img->url, 'is_primary' => $img->is_primary])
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
        return [
            'id'              => $service->id,
            'artist_id'       => $service->artist_id,
            'title'           => $service->title,
            'description'     => $service->description,
            'price_min'       => $service->price_min,
            'price_max'       => $service->price_max,
            'delivery_days'   => $service->delivery_days,
            'revision_limit'  => $service->revision_limit,
            'images'          => $service->images ?? [],
            'tags'            => $service->tags ?? [],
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
                    'id'       => $service->artist->id,
                    'name'     => $service->artist->name,
                    'username' => $service->artist->username,
                    'avatar'   => $service->artist->avatar ? ImageHelper::url($service->artist->avatar) : null,
                ]
                : null,
        ];
    }
}
