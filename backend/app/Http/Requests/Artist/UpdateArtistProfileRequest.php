<?php

namespace App\Http\Requests\Artist;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateArtistProfileRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()->isArtist();
    }

    public function rules(): array
    {
        return [
            // User fields
            'name'        => ['sometimes', 'string', 'max:255'],
            'bio'         => ['sometimes', 'nullable', 'string', 'max:1000'],
            'governorate' => ['sometimes', 'nullable', 'string', 'max:100'],
            'phone'       => ['sometimes', 'nullable', 'string', 'max:20'],
            'avatar'      => ['sometimes', 'nullable', 'file', 'mimes:jpg,jpeg,png,webp', 'max:5120'],
            // Artist profile fields
            'specialties'        => ['sometimes', 'nullable', 'array'],
            'specialties.*'      => ['string', 'max:50'],
            'craft_description'  => ['sometimes', 'nullable', 'string', 'max:2000'],
            'commission_status'  => ['sometimes', Rule::in(['open', 'closed'])],
            'website'            => ['sometimes', 'nullable', 'url', 'max:255'],
            'instagram'          => ['sometimes', 'nullable', 'string', 'max:100'],
            'facebook'           => ['sometimes', 'nullable', 'string', 'max:100'],
        ];
    }

    public function userData(): array
    {
        return $this->only(['name', 'bio', 'governorate', 'phone', 'avatar']);
    }

    public function profileData(): array
    {
        return $this->only(['specialties', 'craft_description', 'commission_status', 'website', 'instagram', 'facebook']);
    }
}
