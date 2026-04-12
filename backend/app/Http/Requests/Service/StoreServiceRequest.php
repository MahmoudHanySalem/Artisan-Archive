<?php

namespace App\Http\Requests\Service;

use Illuminate\Foundation\Http\FormRequest;

class StoreServiceRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()?->isArtist() ?? false;
    }

    public function rules(): array
    {
        return [
            'title'          => ['required', 'string', 'max:255'],
            'description'    => ['required', 'string'],
            'price_min'      => ['required', 'numeric', 'min:1'],
            'price_max'      => ['nullable', 'numeric', 'gte:price_min'],
            'delivery_days'  => ['required', 'integer', 'min:1', 'max:365'],
            'revision_limit' => ['nullable', 'integer', 'min:0', 'max:10'],
            'category_id'    => ['nullable', 'exists:categories,id'],
            'tags'           => ['nullable', 'array'],
            'tags.*'         => ['string', 'max:50'],
            'status'         => ['nullable', 'in:active,paused'],
            'images'         => ['nullable', 'array', 'max:5'],
            'images.*'       => ['file', 'mimes:jpg,jpeg,png,webp', 'max:5120'],
        ];
    }
}
