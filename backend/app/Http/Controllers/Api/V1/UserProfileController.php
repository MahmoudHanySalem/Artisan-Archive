<?php

namespace App\Http\Controllers\Api\V1;

use App\Helpers\ImageHelper;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class UserProfileController extends ApiController
{
    public function show(Request $request): JsonResponse
    {
        $user = $request->user()->load('artistProfile');
        return $this->success(AuthController::userResource($user));
    }

    public function update(Request $request): JsonResponse
    {
        $user = $request->user();

        $data = $request->validate([
            'name'        => ['sometimes', 'string', 'max:255'],
            'phone'       => ['nullable', 'string', 'max:20'],
            'bio'         => ['nullable', 'string', 'max:1000'],
            'governorate' => ['nullable', 'string', 'max:100'],
            'avatar'      => ['nullable', 'file', 'mimes:jpg,jpeg,png,webp', 'max:5120'],
        ]);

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

    public function changePassword(Request $request): JsonResponse
    {
        $user = $request->user();

        $data = $request->validate([
            'current_password' => ['required', 'string'],
            'password'         => ['required', 'confirmed', 'min:8'],
        ]);

        if (! \Illuminate\Support\Facades\Hash::check($data['current_password'], $user->password)) {
            return $this->error('Current password is incorrect.', 422);
        }

        $user->update([
            'password' => \Illuminate\Support\Facades\Hash::make($data['password']),
        ]);

        return $this->success(null, 'Password changed.');
    }
}
