<?php

namespace App\Http\Requests\Commission;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class OpenDisputeRequest extends FormRequest
{
    public function authorize(): bool
    {
        $commission = $this->route('commission');
        return $commission->buyer_id === $this->user()->id;
    }

    public function rules(): array
    {
        return [
            'reason_category' => ['required', Rule::in(['item_not_as_described', 'not_delivered', 'quality_issue', 'wrong_item', 'other'])],
            'description'     => ['required', 'string'],
        ];
    }
}
