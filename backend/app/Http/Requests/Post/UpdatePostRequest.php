<?php

namespace App\Http\Requests\Post;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdatePostRequest extends FormRequest
{
    public function authorize(): bool
    {
        $post = $this->route('post');
        return $post && $this->user() && $post->artist_id === $this->user()->id;
    }

    public function rules(): array
    {
        return [
            'title'             => ['nullable', 'string', 'max:255'],
            'caption'           => ['sometimes', 'required', 'string', 'max:20000'],
            'category'          => ['nullable', Rule::in(['finished_work', 'work_in_progress', 'educational'])],
            'status'            => ['nullable', Rule::in(['draft', 'published'])],
            'hashtags'          => ['nullable', 'array', 'max:30'],
            'hashtags.*'        => ['string', 'max:50'],
            'linked_product_id' => ['nullable', 'integer', 'exists:products,id'],
            'remove_media'      => ['nullable', 'array'],
            'remove_media.*'    => ['string'],
            'media'             => ['nullable', 'array', 'max:10'],
            'media.*'           => ['file', 'mimes:jpeg,png,webp,mp4', 'max:102400'],
        ];
    }
}
