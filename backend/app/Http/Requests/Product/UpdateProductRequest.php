<?php

namespace App\Http\Requests\Product;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateProductRequest extends FormRequest
{
    public function authorize(): bool
    {
        $product = $this->route('product');
        return $this->user()->isAdmin() || $product->artist_id === $this->user()->id;
    }

    public function rules(): array
    {
        return [
            'title'       => ['sometimes', 'string', 'max:255'],
            'description' => ['sometimes', 'string'],
            'price'         => ['sometimes', 'numeric', 'min:1'],
            'shipping_cost' => ['nullable', 'numeric', 'min:0'],
            'delivery_days' => ['nullable', 'integer', 'min:1', 'max:60'],
            'stock'         => ['sometimes', 'integer', 'min:0'],
            'category_id' => ['nullable', 'exists:categories,id'],
            'tags'        => ['nullable', 'array'],
            'status'      => ['nullable', Rule::in(['draft', 'active', 'archived'])],
        ];
    }
}
