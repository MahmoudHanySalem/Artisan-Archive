<?php

namespace App\Http\Controllers\Api\V1;

use App\Models\Cart;
use App\Models\CartItem;
use App\Models\Product;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class CartController extends ApiController
{
    public function show(Request $request): JsonResponse
    {
        $cart = $this->getOrCreateCart($request);
        $cart->load(['items.product.images']);

        return $this->success($this->cartResource($cart));
    }

    public function addItem(Request $request): JsonResponse
    {
        $data = $request->validate([
            'product_id' => ['required', 'exists:products,id'],
            'quantity'   => ['sometimes', 'integer', 'min:1', 'max:100'],
        ]);

        $product = Product::findOrFail($data['product_id']);

        if (! $product->isAvailable()) {
            return $this->error('This product is not available.', 422);
        }

        $quantity = $data['quantity'] ?? 1;

        if ($product->stock < $quantity) {
            return $this->error("Only {$product->stock} items in stock.", 422);
        }

        $cart = $this->getOrCreateCart($request);

        $item = $cart->items()->where('product_id', $product->id)->first();

        if ($item) {
            $newQty = $item->quantity + $quantity;
            if ($newQty > $product->stock) {
                return $this->error("Cannot add more. Only {$product->stock} in stock.", 422);
            }
            $item->update(['quantity' => $newQty]);
        } else {
            $cart->items()->create([
                'product_id' => $product->id,
                'quantity'   => $quantity,
            ]);
        }

        $cart->load(['items.product.images']);
        return $this->success($this->cartResource($cart), 'Item added to cart.');
    }

    public function updateItem(Request $request, CartItem $item): JsonResponse
    {
        $this->authorizeCartItem($request, $item);

        $data = $request->validate([
            'quantity' => ['required', 'integer', 'min:1', 'max:100'],
        ]);

        if ($data['quantity'] > $item->product->stock) {
            return $this->error("Only {$item->product->stock} items in stock.", 422);
        }

        $item->update(['quantity' => $data['quantity']]);

        $cart = Cart::where('buyer_id', $request->user()->id)->with(['items.product.images'])->first();
        return $this->success($this->cartResource($cart));
    }

    public function removeItem(Request $request, CartItem $item): JsonResponse
    {
        $this->authorizeCartItem($request, $item);
        $item->delete();
        $cart = Cart::where('buyer_id', $request->user()->id)->with(['items.product.images'])->first();
        return $this->success($this->cartResource($cart), 'Item removed.');
    }

    public function clear(Request $request): JsonResponse
    {
        $cart = Cart::where('buyer_id', $request->user()->id)->first();
        $cart?->items()->delete();
        return $this->success(null, 'Cart cleared.');
    }

    // ── Helpers ───────────────────────────────────────────────────────────────

    private function getOrCreateCart(Request $request): Cart
    {
        return Cart::firstOrCreate(['buyer_id' => $request->user()->id]);
    }

    private function authorizeCartItem(Request $request, CartItem $item): void
    {
        $cart = Cart::where('buyer_id', $request->user()->id)->firstOrFail();
        if ($item->cart_id !== $cart->id) {
            abort(403, 'Item not in your cart.');
        }
    }

    private function cartResource(Cart $cart): array
    {
        $items = $cart->items->map(fn ($item) => [
            'id'       => $item->id,
            'quantity' => $item->quantity,
            'subtotal' => round($item->product->price * $item->quantity, 2),
            'product'  => [
                'id'             => $item->product->id,
                'title'          => $item->product->title,
                'price'          => $item->product->price,
                'stock'          => $item->product->stock,
                'status'         => $item->product->status,
                'primary_image'  => $item->product->images->where('is_primary', true)->first()?->url
                    ?? $item->product->images->first()?->url,
            ],
        ]);

        return [
            'id'          => $cart->id,
            'items'       => $items,
            'items_count' => $items->count(),
            'total'       => $items->sum('subtotal'),
        ];
    }
}
