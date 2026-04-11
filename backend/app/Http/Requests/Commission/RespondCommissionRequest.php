<?php

namespace App\Http\Requests\Commission;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class RespondCommissionRequest extends FormRequest
{
    public function authorize(): bool
    {
        $commission = $this->route('commission');
        return $this->user()->isAdmin() || $commission->artist_id === $this->user()->id;
    }

    public function rules(): array
    {
        return [
            'action'         => ['required', Rule::in(['accept', 'decline', 'counter_offer'])],
            'price_offer'    => ['required_if:action,counter_offer', 'nullable', 'numeric', 'min:1'],
            'deadline_offer' => ['required_if:action,counter_offer', 'nullable', 'date', 'after:today'],
            'message'        => ['nullable', 'string', 'max:1000'],
        ];
    }
}
