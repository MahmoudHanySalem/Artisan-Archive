<?php

namespace App\Http\Requests\Commission;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class RespondCommissionRequest extends FormRequest
{
    public function authorize(): bool
    {
        $commission = $this->route('commission');
        $user = $this->user();
        return $user->isAdmin()
            || $commission->artist_id === $user->id
            || $commission->buyer_id  === $user->id;
    }

    public function rules(): array
    {
        return [
            'action'         => ['required', Rule::in(['accept', 'decline', 'counter_offer'])],
            'price_offer'    => ['nullable', 'numeric', 'min:1'],
            'deadline_offer' => ['nullable', 'date', 'after:today'],
            'message'        => ['nullable', 'string', 'max:1000'],
            'attachments'    => ['nullable', 'array'],
            'attachments.*'  => ['image', 'max:5120'], // 5MB limit
        ];
    }
}
