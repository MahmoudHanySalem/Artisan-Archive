<?php

namespace App\Http\Requests\Refund;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreRefundRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'order_id'        => ['required_without:commission_id', 'nullable', 'exists:orders,id'],
            'commission_id'   => ['required_without:order_id', 'nullable', 'exists:commission_requests,id'],
            'reason_category' => ['required', Rule::in(['item_not_as_described', 'not_delivered', 'quality_issue', 'wrong_item', 'other'])],
            'description'     => ['required', 'string', 'max:2000'],
        ];
    }
}
