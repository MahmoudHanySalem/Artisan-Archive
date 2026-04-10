<?php

namespace App\Http\Controllers\Api\V1;

use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;
use Laravel\Socialite\Facades\Socialite;

class GoogleOAuthController extends ApiController
{
    public function redirect(): JsonResponse
    {
        $url = Socialite::driver('google')
            ->stateless()
            ->redirect()
            ->getTargetUrl();

        return $this->success(['url' => $url]);
    }

    public function callback(Request $request): JsonResponse
    {
        try {
            $googleUser = Socialite::driver('google')->stateless()->user();
        } catch (\Exception $e) {
            return $this->error('Google authentication failed. Please try again.', 422);
        }

        // Find existing user by google_id or email
        $user = User::where('google_id', $googleUser->getId())->first()
            ?? User::where('email', $googleUser->getEmail())->first();

        if ($user) {
            // Link google_id if not already linked
            if (! $user->google_id) {
                $user->update(['google_id' => $googleUser->getId()]);
            }

            if (! $user->is_active) {
                return $this->error('Your account has been suspended.', 403);
            }
        } else {
            // Create new account — default role is buyer
            // Frontend can pass ?role=artist query param before redirect
            $role = $request->query('role', 'buyer');
            if (! in_array($role, ['buyer', 'artist'])) {
                $role = 'buyer';
            }

            $user = User::create([
                'name'       => $googleUser->getName(),
                'email'      => $googleUser->getEmail(),
                'google_id'  => $googleUser->getId(),
                'password'   => null,
                'role'       => $role,
                'username'   => $this->generateUsername($googleUser->getName()),
                'avatar'     => $googleUser->getAvatar(),
                'email_verified_at' => now(),
            ]);

            // Create artist profile + wallet if artist
            if ($user->isArtist()) {
                $user->artistProfile()->create(['commission_status' => 'open']);
                $user->wallet()->create([
                    'available_balance' => 0,
                    'pending_balance'   => 0,
                    'total_earned'      => 0,
                ]);
            }
        }

        $user->tokens()->delete();
        $token = $user->createToken('api')->plainTextToken;

        return $this->success([
            'user'  => AuthController::userResource($user->load('artistProfile')),
            'token' => $token,
        ], 'Google login successful.');
    }

    private function generateUsername(string $name): string
    {
        $base     = strtolower(preg_replace('/[^a-zA-Z0-9]/', '', $name)) ?: 'user';
        $username = $base;
        $counter  = 1;

        while (User::where('username', $username)->exists()) {
            $username = $base . $counter++;
        }

        return $username;
    }
}
