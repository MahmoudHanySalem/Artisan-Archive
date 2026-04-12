<?php

namespace App\Http\Requests\Service;

use Illuminate\Foundation\Http\FormRequest;

class UpdateServiceRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()?->isArtist() ?? false;
    }

    public function rules(): array
    {
        return [
            'title'          => ['nullable', 'string', 'max:255'],
            'description'    => ['nullable', 'string'],
            'price_min'      => ['nullable', 'numeric', 'min:1'],
            'price_max'      => ['nullable', 'numeric', 'gte:price_min'],
            'delivery_days'  => ['nullable', 'integer', 'min:1', 'max:365'],
            'revision_limit' => ['nullable', 'integer', 'min:0', 'max:10'],
            'category_id'    => ['nullable', 'exists:categories,id'],
            'tags'           => ['nullable', 'array'],
            'tags.*'         => ['string', 'max:50'],
            'status'         => ['nullable', 'in:active,paused'],
        ];
    }
}
