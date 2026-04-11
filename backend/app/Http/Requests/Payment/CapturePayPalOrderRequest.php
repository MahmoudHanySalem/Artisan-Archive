<?php

namespace App\Http\Requests\Payment;

use Illuminate\Foundation\Http\FormRequest;

class CapturePayPalOrderRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'order_id'          => ['required', 'string'],
            'platform_order_id' => ['nullable', 'integer', 'exists:orders,id'],
        ];
    }
}
