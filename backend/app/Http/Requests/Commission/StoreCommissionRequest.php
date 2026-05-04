<?php

namespace App\Http\Requests\Commission;

use Illuminate\Foundation\Http\FormRequest;

class StoreCommissionRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()->isBuyer() || $this->user()->isArtist();
    }

    public function rules(): array
    {
        return [
            'artist_id'   => ['nullable', 'exists:users,id'],
            'service_id'  => ['nullable', 'exists:artist_services,id'],
            'title'       => ['required', 'string', 'max:255'],
            'description' => ['required', 'string'],
            'budget_min'  => ['nullable', 'numeric', 'min:1'],
            'budget_max'  => ['nullable', 'numeric', 'min:1', 'gte:budget_min'],
            'deadline'    => ['required', 'date', 'after:today'],
            'ref_images'  => ['nullable', 'array', 'max:5'],
            'ref_images.*'=> ['required', 'file', 'mimes:jpg,jpeg,png,webp', 'max:5120'],
        ];
    }
}
