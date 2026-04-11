<x-mail::message>
# Reset Your Password

Hello {{ $user->name }},

You requested to reset your password. Click the button below to set a new one.

<x-mail::button :url="$resetUrl">
Reset Password
</x-mail::button>

This link will expire in 60 minutes. If you did not request a password reset, no further action is required.

{{ config('app.name') }}
</x-mail::message>
