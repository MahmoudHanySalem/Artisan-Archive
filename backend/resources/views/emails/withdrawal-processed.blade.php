<x-mail::message>
# Withdrawal Request {{ ucfirst($data['status'] ?? 'Updated') }}

Hello {{ $user->name }},

Your withdrawal request for **{{ $data['amount'] ?? '0' }} EGP** has been **{{ $data['status'] ?? 'updated' }}**.

@if(!empty($data['admin_note']))
**Admin Note:** {{ $data['admin_note'] }}
@endif

@if(($data['status'] ?? '') === 'approved')
The funds will be transferred to your bank account shortly.
@endif

<x-mail::button :url="config('app.frontend_url', 'http://localhost:3000') . '/artist/wallet'">
View Wallet
</x-mail::button>

{{ config('app.name') }}
</x-mail::message>
