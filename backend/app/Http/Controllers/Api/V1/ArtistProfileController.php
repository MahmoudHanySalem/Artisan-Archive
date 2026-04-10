<?php

namespace App\Http\Controllers\Api\V1;

use App\Helpers\ImageHelper;
use App\Models\Order;
use App\Models\User;
use App\Models\Wallet;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class ArtistProfileController extends ApiController
{
    /**
     * Public artist profile by username.
     */
    public function show(string $username): JsonResponse
    {
        $artist = User::where('username', $username)
            ->where('role', 'artist')
            ->where('is_active', true)
            ->with(['artistProfile', 'products' => fn ($q) => $q->where('status', 'active')->with('images')->latest()->limit(12)])
            ->first();

        if (! $artist) {
            return $this->notFound('Artist not found.');
        }

        return $this->success($this->publicProfileResource($artist));
    }

    /**
     * Authenticated artist's own profile.
     */
    public function showOwn(Request $request): JsonResponse
    {
        if (! $request->user()->isArtist()) {
            return $this->forbidden('Only artists have a profile.');
        }

        $user = $request->user()->load(['artistProfile', 'products.images']);
        return $this->success($this->publicProfileResource($user));
    }

    /**
     * Update artist profile.
     */
    public function update(Request $request): JsonResponse
    {
        if (! $request->user()->isArtist()) {
            return $this->forbidden('Only artists can update profiles.');
        }

        $userData = $request->validate([
            'name'        => ['sometimes', 'string', 'max:255'],
            'bio'         => ['sometimes', 'nullable', 'string', 'max:1000'],
            'governorate' => ['sometimes', 'nullable', 'string', 'max:100'],
            'phone'       => ['sometimes', 'nullable', 'string', 'max:20'],
            'avatar'      => ['sometimes', 'nullable', 'file', 'mimes:jpg,jpeg,png,webp', 'max:5120'],
        ]);

        $profileData = $request->validate([
            'specialties'        => ['sometimes', 'nullable', 'array'],
            'specialties.*'      => ['string', 'max:50'],
            'craft_description'  => ['sometimes', 'nullable', 'string', 'max:2000'],
            'commission_status'  => ['sometimes', Rule::in(['open', 'closed'])],
            'website'            => ['sometimes', 'nullable', 'url', 'max:255'],
            'instagram'          => ['sometimes', 'nullable', 'string', 'max:100'],
            'facebook'           => ['sometimes', 'nullable', 'string', 'max:100'],
        ]);

        $user = $request->user();

        if ($request->hasFile('avatar')) {
            if ($user->avatar) {
                ImageHelper::delete($user->avatar);
            }
            $userData['avatar'] = ImageHelper::store($request->file('avatar'), 'avatars');
        }

        if (! empty($userData)) {
            $user->update(array_filter($userData, fn ($v) => $v !== null || array_key_exists('bio', $userData)));
        }

        if (! empty($profileData)) {
            $user->artistProfile()->updateOrCreate(
                ['user_id' => $user->id],
                $profileData
            );
        }

        return $this->success(
            $this->publicProfileResource($user->fresh(['artistProfile'])),
            'Profile updated.'
        );
    }

    /**
     * Artist dashboard summary.
     */
    public function dashboard(Request $request): JsonResponse
    {
        if (! $request->user()->isArtist()) {
            return $this->forbidden('Only artists have a dashboard.');
        }

        $user   = $request->user();
        $wallet = Wallet::where('artist_id', $user->id)->first();

        $totalOrders   = Order::whereHas('items', fn ($q) => $q->where('artist_id', $user->id))->count();
        $pendingOrders = Order::whereHas('items', fn ($q) => $q->where('artist_id', $user->id))
            ->where('status', 'placed')->count();

        $pendingCommissions = \App\Models\CommissionRequest::where('artist_id', $user->id)
            ->where('status', 'pending')->count();

        return $this->success([
            'wallet' => [
                'available_balance' => $wallet?->available_balance ?? 0,
                'pending_balance'   => $wallet?->pending_balance ?? 0,
                'total_earned'      => $wallet?->total_earned ?? 0,
            ],
            'stats' => [
                'total_orders'         => $totalOrders,
                'pending_orders'       => $pendingOrders,
                'pending_commissions'  => $pendingCommissions,
                'total_products'       => $user->products()->count(),
                'average_rating'       => $user->artistProfile?->average_rating ?? 0,
                'total_reviews'        => $user->artistProfile?->total_reviews ?? 0,
            ],
        ]);
    }

    // ── Resource ──────────────────────────────────────────────────────────────

    private function publicProfileResource(User $artist): array
    {
        return [
            'id'         => $artist->id,
            'name'       => $artist->name,
            'username'   => $artist->username,
            'bio'        => $artist->bio,
            'governorate'=> $artist->governorate,
            'avatar'     => $artist->avatar ? ImageHelper::url($artist->avatar) : null,
            'profile'    => $artist->artistProfile ? [
                'specialties'        => $artist->artistProfile->specialties,
                'craft_description'  => $artist->artistProfile->craft_description,
                'commission_status'  => $artist->artistProfile->commission_status,
                'average_rating'     => $artist->artistProfile->average_rating,
                'total_reviews'      => $artist->artistProfile->total_reviews,
                'website'            => $artist->artistProfile->website,
                'instagram'          => $artist->artistProfile->instagram,
                'facebook'           => $artist->artistProfile->facebook,
            ] : null,
            'products'   => $artist->relationLoaded('products')
                ? $artist->products->map(fn ($p) => [
                    'id'             => $p->id,
                    'title'          => $p->title,
                    'price'          => $p->price,
                    'average_rating' => $p->average_rating,
                    'primary_image'  => $p->images->where('is_primary', true)->first()?->url
                        ?? $p->images->first()?->url,
                ])
                : [],
            // R3 stub sections
            'courses_section' => ['stub' => true, 'message' => 'Courses coming in a future release.'],
            'certificates_section' => ['stub' => true, 'message' => 'Certificates coming in a future release.'],
        ];
    }
}
