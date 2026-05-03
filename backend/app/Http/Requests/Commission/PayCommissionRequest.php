<?php

namespace App\Http\Requests\Commission;

use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;

class PayCommissionRequest extends FormRequest
{
    public function authorize(): bool
    {
        $commission = $this->route('commission');
        return $this->user()->id === $commission->buyer_id;
    }

    public function rules(): array
    {
        return [
            'payment_method'           => ['required', 'string', 'in:stripe,paypal,cod'],
            'shipping_address'         => ['required', 'array'],
            'shipping_address.name'    => ['required', 'string', 'max:255'],
            'shipping_address.phone'   => ['required', 'string', 'max:20'],
            'shipping_address.governorate' => ['required', 'string'],
            'shipping_address.city'    => ['required', 'string'],
            'shipping_address.address' => ['required', 'string'],
            'saved_payment_method_id'  => ['nullable', 'integer', 'exists:payment_methods,id'],
            'stripe_payment_intent_id' => ['nullable', 'string'],
            'paypal_order_id'          => ['nullable', 'string'],
        ];
    }

    public function withValidator($validator): void
    {
        $validator->sometimes('stripe_payment_intent_id', 'required', function ($input) {
            return $input->payment_method === 'stripe' && empty($input->saved_payment_method_id);
        });

        $validator->sometimes('paypal_order_id', 'required', function ($input) {
            return $input->payment_method === 'paypal' && empty($input->saved_payment_method_id);
        });
    }
}
