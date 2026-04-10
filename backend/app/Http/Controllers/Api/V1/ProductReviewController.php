<?php

namespace App\Http\Controllers\Api\V1;

use App\Models\Order;
use App\Models\Product;
use App\Models\ProductReview;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ProductReviewController extends ApiController
{
    public function index(Product $product): JsonResponse
    {
        $reviews = $product->reviews()
            ->with('buyer')
            ->orderByDesc('created_at')
            ->paginate(10);

        return $this->paginated($reviews);
    }

    public function store(Request $request, Product $product): JsonResponse
    {
        $user = $request->user();

        // Verify purchase: buyer must have a delivered order containing this product
        $hasVerifiedPurchase = Order::where('buyer_id', $user->id)
            ->where('status', 'delivered')
            ->whereHas('items', fn ($q) => $q->where('product_id', $product->id))
            ->exists();

        if (! $hasVerifiedPurchase) {
            return $this->error('You can only review products you have purchased and received.', 403);
        }

        // Check for existing review
        if (ProductReview::where('product_id', $product->id)->where('buyer_id', $user->id)->exists()) {
            return $this->error('You have already reviewed this product.', 422);
        }

        // Get the order for the FK constraint
        $order = Order::where('buyer_id', $user->id)
            ->where('status', 'delivered')
            ->whereHas('items', fn ($q) => $q->where('product_id', $product->id))
            ->firstOrFail();

        $data = $request->validate([
            'rating'  => ['required', 'integer', 'min:1', 'max:5'],
            'comment' => ['nullable', 'string', 'max:1000'],
        ]);

        $review = ProductReview::create([
            'product_id' => $product->id,
            'buyer_id'   => $user->id,
            'order_id'   => $order->id,
            'rating'     => $data['rating'],
            'comment'    => $data['comment'] ?? null,
        ]);

        // Recalculate aggregate rating
        $avg = ProductReview::where('product_id', $product->id)->avg('rating');
        $cnt = ProductReview::where('product_id', $product->id)->count();
        $product->update(['average_rating' => round($avg, 2), 'total_reviews' => $cnt]);

        // Also update artist profile rating
        if ($product->artist) {
            $artistAvg = ProductReview::whereHas('product', fn ($q) => $q->where('artist_id', $product->artist_id))
                ->avg('rating');
            $artistCnt = ProductReview::whereHas('product', fn ($q) => $q->where('artist_id', $product->artist_id))
                ->count();
            $product->artist->artistProfile?->update([
                'average_rating' => round($artistAvg, 2),
                'total_reviews'  => $artistCnt,
            ]);
        }

        return $this->created([
            'id'         => $review->id,
            'rating'     => $review->rating,
            'comment'    => $review->comment,
            'created_at' => $review->created_at,
        ], 'Review submitted.');
    }
}
