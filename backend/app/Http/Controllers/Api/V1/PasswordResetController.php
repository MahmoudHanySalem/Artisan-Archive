<?php

namespace App\Http\Controllers\Api\V1;

use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Str;
use Illuminate\Validation\Rules\Password;

class PasswordResetController extends ApiController
{
    public function sendResetLink(Request $request): JsonResponse
    {
        $data = $request->validate([
            'email' => ['required', 'email'],
        ]);

        $user = User::where('email', $data['email'])->first();

        if (! $user) {
            // Return success regardless to prevent email enumeration
            return $this->success(null, 'If that email exists, a reset link has been sent.');
        }

        // Generate a reset token
        $token = Str::random(64);

        // Delete any existing tokens for this email
        DB::table('password_reset_tokens')->where('email', $data['email'])->delete();

        // Store the token
        DB::table('password_reset_tokens')->insert([
            'email'      => $data['email'],
            'token'      => Hash::make($token),
            'created_at' => now(),
        ]);

        // Send the reset email
        $resetUrl = config('app.frontend_url', 'http://localhost:3000') . '/reset-password?token=' . $token . '&email=' . urlencode($data['email']);

        Mail::send('emails.password-reset', ['user' => $user, 'resetUrl' => $resetUrl], function ($message) use ($user) {
            $message->to($user->email)->subject('Reset Your Password — Handmade Hub');
        });

        return $this->success(null, 'If that email exists, a reset link has been sent.');
    }

    public function reset(Request $request): JsonResponse
    {
        $data = $request->validate([
            'email'    => ['required', 'email'],
            'token'    => ['required', 'string'],
            'password' => ['required', 'confirmed', Password::min(8)],
        ]);

        // Look up the token
        $record = DB::table('password_reset_tokens')
            ->where('email', $data['email'])
            ->first();

        if (! $record || ! Hash::check($data['token'], $record->token)) {
            return $this->error('Invalid or expired reset token.', 422);
        }

        // Check if token is expired (1 hour)
        if (now()->diffInMinutes($record->created_at) > 60) {
            DB::table('password_reset_tokens')->where('email', $data['email'])->delete();
            return $this->error('Reset token has expired. Please request a new one.', 422);
        }

        // Update password
        $user = User::where('email', $data['email'])->first();
        if (! $user) {
            return $this->error('User not found.', 404);
        }

        $user->update(['password' => Hash::make($data['password'])]);

        // Delete used token
        DB::table('password_reset_tokens')->where('email', $data['email'])->delete();

        // Revoke all existing tokens
        $user->tokens()->delete();

        return $this->success(null, 'Password has been reset. Please log in with your new password.');
    }
}
