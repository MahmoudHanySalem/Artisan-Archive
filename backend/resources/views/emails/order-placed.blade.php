<x-mail::message>
# Order Confirmed

Hello {{ $user->name }},

Your order **#{{ $data['order_number'] ?? '' }}** has been placed successfully.

**Total:** {{ $data['total_egp'] ?? '0' }} EGP
**Payment Method:** {{ ucfirst(str_replace('_', ' ', $data['payment_method'] ?? 'N/A')) }}

We'll notify you once the seller updates your order status.

<x-mail::button :url="config('app.frontend_url', 'http://localhost:3000') . '/orders/' . ($data['order_id'] ?? '')">
View Order
</x-mail::button>

Thank you for shopping on Handmade Hub!

{{ config('app.name') }}
</x-mail::message>
