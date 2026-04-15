<?php

namespace App\Http\Controllers\Api\V1;

use App\Mail\EmailVerificationMail;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Mail;

class EmailVerificationController extends ApiController
{
    /**
     * Resend the verification email (requires auth).
     */
    public function send(Request $request): JsonResponse
    {
        $user = $request->user();

        if ($user->email_verified_at) {
            return $this->success(null, 'Email is already verified.');
        }

        self::sendVerificationEmail($user);

        return $this->success(null, 'Verification email sent.');
    }

    /**
     * Verify the email address using the signed token.
     */
    public function verify(Request $request): JsonResponse
    {
        $id      = $request->input('id');
        $hash    = $request->input('hash');
        $expires = (int) $request->input('expires');

        $user = User::find($id);

        if (! $user) {
            return $this->error('Invalid verification link.', 422);
        }

        if (time() > $expires) {
            return $this->error('Verification link has expired. Please request a new one.', 422);
        }

        $expected = hash_hmac('sha256', $user->id . ':' . $user->email . ':' . $expires, config('app.key'));

        if (! hash_equals($expected, $hash)) {
            return $this->error('Invalid verification link.', 422);
        }

        if ($user->email_verified_at) {
            return $this->success(null, 'Email is already verified.');
        }

        $user->update(['email_verified_at' => now()]);

        return $this->success(null, 'Email verified successfully.');
    }

    /**
     * Generate a signed verification URL.
     */
    public static function generateVerificationUrl(User $user): string
    {
        $expires = time() + 3600; // 1 hour
        $hash    = hash_hmac('sha256', $user->id . ':' . $user->email . ':' . $expires, config('app.key'));

        return config('app.frontend_url', 'http://localhost:3000')
            . '/en/verify-email?id=' . $user->id
            . '&hash=' . $hash
            . '&expires=' . $expires;
    }

    /**
     * Send the verification email.
     */
    public static function sendVerificationEmail(User $user): void
    {
        $url = self::generateVerificationUrl($user);
        Mail::to($user->email)->send(new EmailVerificationMail($user, $url));
    }
}
