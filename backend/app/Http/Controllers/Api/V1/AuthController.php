<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Requests\Auth\LoginRequest;
use App\Http\Requests\Auth\RegisterRequest;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;

class AuthController extends ApiController
{
    public function register(RegisterRequest $request): JsonResponse
    {
        $data = $request->validated();

        $user = User::create([
            'name'     => $data['name'],
            'email'    => $data['email'],
            'password' => Hash::make($data['password']),
            'role'     => $data['role'],
            'username' => $this->generateUsername($data['name']),
        ]);

        $this->initUserProfile($user);

        // Send verification email
        EmailVerificationController::sendVerificationEmail($user);

        $token = $user->createToken('api')->plainTextToken;

        return $this->created([
            'user'  => $this->userResource($user),
            'token' => $token,
        ], 'Registration successful. Please check your email to verify your account.');
    }

    public function login(LoginRequest $request): JsonResponse
    {
        $data = $request->validated();

        $user = User::where('email', $data['email'])->first();

        if (! $user || ! Hash::check($data['password'], $user->password)) {
            return $this->error('Invalid credentials.', 401);
        }

        if (! $user->is_active) {
            return $this->error('Your account has been suspended.', 403);
        }

        if (! $user->email_verified_at) {
            return $this->error('Please verify your email address before logging in.', 403, ['email_unverified' => [true]]);
        }

        $user->tokens()->delete(); // revoke old tokens
        $token = $user->createToken('api')->plainTextToken;

        return $this->success([
            'user'  => $this->userResource($user->load('artistProfile')),
            'token' => $token,
        ], 'Login successful.');
    }

    public function logout(Request $request): JsonResponse
    {
        $request->user()->currentAccessToken()->delete();
        return $this->success(null, 'Logged out.');
    }

    public function user(Request $request): JsonResponse
    {
        return $this->success(
            $this->userResource($request->user()->load('artistProfile'))
        );
    }

    // ── Helpers ───────────────────────────────────────────────────────────────

    private function generateUsername(string $name): string
    {
        $base = strtolower(preg_replace('/[^a-zA-Z0-9]/', '', $name));
        $base = $base ?: 'user';
        $username = $base;
        $counter  = 1;

        while (User::where('username', $username)->exists()) {
            $username = $base . $counter++;
        }

        return $username;
    }

    private function initUserProfile(User $user): void
    {
        if ($user->isArtist()) {
            $user->artistProfile()->create([
                'commission_status' => 'open',
            ]);
            $user->wallet()->create([
                'available_balance' => 0,
                'pending_balance'   => 0,
                'total_earned'      => 0,
            ]);
        }
    }

    public static function userResource(User $user): array
    {
        $data = [
            'id'                => $user->id,
            'name'              => $user->name,
            'username'          => $user->username,
            'email'             => $user->email,
            'role'              => $user->role,
            'avatar'            => $user->avatar ? \App\Helpers\ImageHelper::url($user->avatar) : null,
            'bio'               => $user->bio,
            'governorate'       => $user->governorate,
            'phone'             => $user->phone,
            'is_active'         => $user->is_active,
            'email_verified_at' => $user->email_verified_at,
            'created_at'        => $user->created_at,
        ];

        if ($user->isArtist() && $user->relationLoaded('artistProfile') && $user->artistProfile) {
            $data['artist_profile'] = [
                'specialties'       => $user->artistProfile->specialties,
                'craft_description' => $user->artistProfile->craft_description,
                'commission_status' => $user->artistProfile->commission_status,
                'average_rating'    => $user->artistProfile->average_rating,
                'total_reviews'     => $user->artistProfile->total_reviews,
                'website'           => $user->artistProfile->website,
                'instagram'         => $user->artistProfile->instagram,
                'facebook'          => $user->artistProfile->facebook,
            ];
        }

        return $data;
    }
}
