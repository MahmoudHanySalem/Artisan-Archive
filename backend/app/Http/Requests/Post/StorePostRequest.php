<?php

namespace App\Http\Requests\Post;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StorePostRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()->isArtist();
    }

    public function rules(): array
    {
        return [
            'title'             => ['nullable', 'string', 'max:255'],
            'caption'           => ['required', 'string', 'max:20000'],
            'category'          => ['nullable', Rule::in(['finished_work', 'work_in_progress', 'educational'])],
            'type'              => ['nullable', Rule::in(['image', 'video', 'text'])],
            'status'            => ['nullable', Rule::in(['draft', 'published'])],
            'hashtags'          => ['nullable', 'array', 'max:30'],
            'hashtags.*'        => ['string', 'max:50'],
            'linked_product_id' => ['nullable', 'integer', 'exists:products,id'],
            'media'             => ['nullable', 'array', 'max:10'],
            'media.*'           => ['file', 'mimes:jpeg,png,webp,mp4', 'max:102400'], // 100MB
        ];
    }
}
