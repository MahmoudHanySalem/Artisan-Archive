<?php

namespace App\Http\Controllers\Api\V1;

use App\Helpers\ImageHelper;
use App\Http\Requests\Profile\ChangePasswordRequest;
use App\Http\Requests\Profile\UpdateProfileRequest;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class UserProfileController extends ApiController
{
    public function show(Request $request): JsonResponse
    {
        $user = $request->user()->load('artistProfile');
        return $this->success(AuthController::userResource($user));
    }

    public function update(UpdateProfileRequest $request): JsonResponse
    {
        $user = $request->user();
        $data = $request->validated();

        // Handle avatar upload
        if ($request->hasFile('avatar')) {
            // Delete old avatar if exists
            if ($user->avatar) {
                ImageHelper::delete($user->avatar);
            }
            $data['avatar'] = ImageHelper::store($request->file('avatar'), 'avatars');
        }

        $user->update($data);

        return $this->success(
            AuthController::userResource($user->fresh()->load('artistProfile')),
            'Profile updated.'
        );
    }

    public function changePassword(ChangePasswordRequest $request): JsonResponse
    {
        $user = $request->user();
        $data = $request->validated();

        if (! \Illuminate\Support\Facades\Hash::check($data['current_password'], $user->password)) {
            return $this->error('Current password is incorrect.', 422);
        }

        $user->update([
            'password' => \Illuminate\Support\Facades\Hash::make($data['password']),
        ]);

        return $this->success(null, 'Password changed.');
    }

    public function deleteAccount(\Illuminate\Http\Request $request): JsonResponse
    {
        $user = $request->user();

        // Revoke all tokens
        $user->tokens()->delete();

        // Delete the user (cascades handled by DB foreign keys)
        $user->delete();

        return $this->success(null, 'Account deleted.');
    }
}
