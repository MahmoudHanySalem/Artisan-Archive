<?php

namespace App\Http\Controllers\Api\V1;

use App\Helpers\ImageHelper;
use App\Models\Product;
use App\Models\ProductImage;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class ProductController extends ApiController
{
    public function index(Request $request): JsonResponse
    {
        $query = Product::with(['artist', 'images', 'category'])
            ->where('status', 'active');

        if ($request->filled('category_id')) {
            $query->where('category_id', $request->category_id);
        } elseif ($request->filled('category')) {
            $query->where('category_id', $request->category);
        }

        if ($request->filled('artist_id')) {
            $query->where('artist_id', $request->artist_id);
        }

        if ($request->filled('min_price')) {
            $query->where('price', '>=', $request->min_price);
        }

        if ($request->filled('max_price')) {
            $query->where('price', '<=', $request->max_price);
        }

        if ($request->filled('q')) {
            $q = $request->q;
            $query->where(function ($sub) use ($q) {
                $sub->where('title', 'like', "%{$q}%")
                    ->orWhere('description', 'like', "%{$q}%");
            });
        }

        if ($request->filled('tags')) {
            foreach (explode(',', $request->tags) as $tag) {
                $query->whereJsonContains('tags', trim($tag));
            }
        }

        $sort = match ($request->get('sort', 'latest')) {
            'price_asc'  => ['price', 'asc'],
            'price_desc' => ['price', 'desc'],
            'rating'     => ['average_rating', 'desc'],
            'popular'    => ['sales_count', 'desc'],
            default      => ['created_at', 'desc'],
        };

        $products = $query->orderBy(...$sort)->paginate($request->get('per_page', 16));

        return $this->paginated($products);
    }

    public function show(Product $product): JsonResponse
    {
        $product->load(['artist.artistProfile', 'images', 'category', 'reviews.buyer']);
        return $this->success($this->productResource($product, true));
    }

    public function store(Request $request): JsonResponse
    {
        $this->authorizeArtist($request);

        $data = $request->validate([
            'title'       => ['required', 'string', 'max:255'],
            'description' => ['required', 'string'],
            'price'       => ['required', 'numeric', 'min:1'],
            'stock'       => ['required', 'integer', 'min:0'],
            'category_id' => ['nullable', 'exists:categories,id'],
            'tags'        => ['nullable', 'array'],
            'tags.*'      => ['string', 'max:50'],
            'status'      => ['nullable', Rule::in(['draft', 'active'])],
        ]);

        $data['artist_id'] = $request->user()->id;
        $data['status']    = $data['status'] ?? 'active';

        $product = Product::create($data);

        return $this->created($this->productResource($product), 'Product created.');
    }

    public function update(Request $request, Product $product): JsonResponse
    {
        $this->authorizeProductOwner($request, $product);

        $data = $request->validate([
            'title'       => ['sometimes', 'string', 'max:255'],
            'description' => ['sometimes', 'string'],
            'price'       => ['sometimes', 'numeric', 'min:1'],
            'stock'       => ['sometimes', 'integer', 'min:0'],
            'category_id' => ['nullable', 'exists:categories,id'],
            'tags'        => ['nullable', 'array'],
            'status'      => ['nullable', Rule::in(['draft', 'active', 'archived'])],
        ]);

        $product->update($data);

        return $this->success($this->productResource($product->fresh(['images', 'category'])), 'Product updated.');
    }

    public function destroy(Request $request, Product $product): JsonResponse
    {
        $this->authorizeProductOwner($request, $product);
        $product->delete();
        return $this->success(null, 'Product deleted.');
    }

    public function uploadImages(Request $request, Product $product): JsonResponse
    {
        $this->authorizeProductOwner($request, $product);

        $request->validate([
            'images'   => ['required', 'array', 'max:10'],
            'images.*' => ['required', 'file', 'mimes:jpg,jpeg,png,webp', 'max:5120'],
        ]);

        $uploaded = [];
        foreach ($request->file('images') as $file) {
            $path  = ImageHelper::store($file, 'products');
            $isPrimary = $product->images()->count() === 0 && empty($uploaded);
            $image = $product->images()->create([
                'path'       => $path,
                'order'      => $product->images()->count(),
                'is_primary' => $isPrimary,
            ]);
            $uploaded[] = ['id' => $image->id, 'url' => ImageHelper::url($path)];
        }

        return $this->created($uploaded, 'Images uploaded.');
    }

    public function deleteImage(Request $request, Product $product, ProductImage $image): JsonResponse
    {
        $this->authorizeProductOwner($request, $product);

        if ($image->product_id !== $product->id) {
            return $this->forbidden('Image does not belong to this product.');
        }

        ImageHelper::delete($image->path);
        $image->delete();

        // If deleted image was primary, promote next image
        if ($image->is_primary) {
            $product->images()->orderBy('order')->first()?->update(['is_primary' => true]);
        }

        return $this->success(null, 'Image deleted.');
    }

    public function artistProducts(Request $request): JsonResponse
    {
        $this->authorizeArtist($request);

        $products = Product::with(['images', 'category'])
            ->where('artist_id', $request->user()->id)
            ->orderByDesc('created_at')
            ->get()
            ->map(fn ($p) => self::productResource($p));

        return $this->success($products);
    }

    // ── Resources & Authorization ─────────────────────────────────────────────

    public static function productResource(Product $product, bool $withReviews = false): array
    {
        $data = [
            'id'             => $product->id,
            'title'          => $product->title,
            'description'    => $product->description,
            'price'          => $product->price,
            'stock'          => $product->stock,
            'status'         => $product->status,
            'tags'           => $product->tags,
            'average_rating' => $product->average_rating,
            'total_reviews'  => $product->total_reviews,
            'sales_count'    => $product->sales_count,
            'created_at'     => $product->created_at,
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

        if ($withReviews && $product->relationLoaded('reviews')) {
            $data['reviews'] = $product->reviews->map(fn ($r) => [
                'id'         => $r->id,
                'rating'     => $r->rating,
                'comment'    => $r->comment,
                'buyer'      => $r->buyer ? ['id' => $r->buyer->id, 'name' => $r->buyer->name] : null,
                'created_at' => $r->created_at,
            ]);
        }

        return $data;
    }

    private function authorizeArtist(Request $request): void
    {
        if (! $request->user()->isArtist()) {
            abort(403, 'Only artists can manage products.');
        }
    }

    private function authorizeProductOwner(Request $request, Product $product): void
    {
        $user = $request->user();
        if (! $user->isAdmin() && $product->artist_id !== $user->id) {
            abort(403, 'You do not own this product.');
        }
    }
}
