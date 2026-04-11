<?php

namespace App\Http\Requests\Order;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreOrderRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'payment_method'           => ['required', Rule::in(['stripe', 'paypal', 'cod'])],
            'stripe_payment_intent_id' => ['required_if:payment_method,stripe', 'nullable', 'string'],
            'paypal_order_id'          => ['required_if:payment_method,paypal', 'nullable', 'string'],
            'shipping_address'         => ['required', 'array'],
            'shipping_address.name'    => ['required', 'string'],
            'shipping_address.phone'   => ['required', 'string'],
            'shipping_address.governorate' => ['required', 'string'],
            'shipping_address.city'    => ['required', 'string'],
            'shipping_address.address' => ['required', 'string'],
            'notes'                    => ['nullable', 'string', 'max:500'],
        ];
    }
}
