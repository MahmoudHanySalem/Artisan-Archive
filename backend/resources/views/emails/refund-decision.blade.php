<x-mail::message>
# Refund Request {{ ucfirst($data['status'] ?? 'Updated') }}

Hello {{ $user->name }},

Your refund request has been **{{ $data['status'] ?? 'updated' }}**.

@if(!empty($data['admin_note']))
**Admin Note:** {{ $data['admin_note'] }}
@endif

@if(($data['status'] ?? '') === 'approved')
The refund will be processed and reflected in your account shortly.
@endif

<x-mail::button :url="config('app.frontend_url', 'http://localhost:3000') . '/refunds'">
View Refunds
</x-mail::button>

{{ config('app.name') }}
</x-mail::message>
