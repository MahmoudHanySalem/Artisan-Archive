<?php

namespace App\Http\Controllers;

use App\Http\Controllers\Api\V1\AuthController;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Laravel\Socialite\Facades\Socialite;

class GoogleController extends Controller
{
    /**
     * Redirect the browser to Google's OAuth consent screen.
     */
    public function redirect(Request $request)
    {
        $role = $request->query('role', 'buyer');
        session(['google_role' => in_array($role, ['buyer', 'artist']) ? $role : 'buyer']);

        return Socialite::driver('google')->stateless()->redirect();
    }

    /**
     * Handle the callback from Google, then redirect to the frontend.
     */
    public function callback(Request $request)
    {
        $frontendBase = rtrim(config('app.frontend_url', 'http://localhost:3000'), '/');
        $failUrl      = "{$frontendBase}/en/login?error=google_failed";

        try {
            $googleUser = Socialite::driver('google')
                ->setHttpClient(new \GuzzleHttp\Client(['verify' => false]))
                ->stateless()
                ->user();
        } catch (\Exception $e) {
            Log::error('Google OAuth error: ' . $e->getMessage());
            return redirect($failUrl);
        }

        $user = User::where('google_id', $googleUser->getId())->first()
            ?? User::where('email', $googleUser->getEmail())->first();

        if ($user) {
            if (! $user->google_id) {
                $user->update(['google_id' => $googleUser->getId()]);
            }
            if (! $user->is_active) {
                return redirect("{$frontendBase}/en/login?error=suspended");
            }
        } else {
            $role = session('google_role', 'buyer');

            $user = User::create([
                'name'               => $googleUser->getName(),
                'email'              => $googleUser->getEmail(),
                'google_id'          => $googleUser->getId(),
                'password'           => null,
                'role'               => $role,
                'username'           => $this->generateUsername($googleUser->getName()),
                'avatar'             => $googleUser->getAvatar(),
                'email_verified_at'  => now(),
            ]);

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
        $token    = $user->createToken('api')->plainTextToken;
        $userJson = urlencode(json_encode(AuthController::userResource($user->load('artistProfile'))));

        return redirect("{$frontendBase}/en/google-callback?token={$token}&user={$userJson}");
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
