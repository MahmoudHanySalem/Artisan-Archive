<?php

namespace App\Http\Requests\Product;

use Illuminate\Foundation\Http\FormRequest;

class UploadProductImagesRequest extends FormRequest
{
    public function authorize(): bool
    {
        $product = $this->route('product');
        return $this->user()->isAdmin() || $product->artist_id === $this->user()->id;
    }

    public function rules(): array
    {
        return [
            'images'   => ['required', 'array', 'min:1', 'max:4'],
            'images.*' => ['required', 'file', 'mimes:jpg,jpeg,png,webp', 'max:5120'],
        ];
    }

    /**
     * Enforce that the *cumulative* count of stored + newly uploaded images
     * stays within the per-product cap (4). Without this an artist could
     * upload 4 images, then upload 4 more (each request passes `max:4` alone).
     */
    public function withValidator($validator): void
    {
        $validator->after(function ($v) {
            $product = $this->route('product');
            $existing = $product?->images()->count() ?? 0;
            $incoming = is_array($this->file('images')) ? count($this->file('images')) : 0;
            if ($existing + $incoming > 4) {
                $v->errors()->add('images', "Products are limited to 4 images. This product already has {$existing}.");
            }
        });
    }
}
