<?php

namespace App\Http\Controllers\Api\V1;

use App\Helpers\ImageHelper;
use App\Http\Requests\Artist\UpdateArtistProfileRequest;
use App\Models\Order;
use App\Models\User;
use App\Models\Wallet;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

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
            ->with([
                'artistProfile',
                'products'  => fn ($q) => $q->where('status', 'active')->with(['images', 'category'])->latest()->limit(12),
                'services'  => fn ($q) => $q->where('status', 'active')->with('category')->latest()->limit(12),
            ])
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

        $user = $request->user()->load(['artistProfile', 'products.images', 'services']);
        return $this->success($this->publicProfileResource($user, true));
    }

    /**
     * Update artist profile.
     */
    public function update(UpdateArtistProfileRequest $request): JsonResponse
    {
        $userData = $request->userData();
        $profileData = $request->profileData();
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

        $user    = $request->user();
        $wallet  = Wallet::where('artist_id', $user->id)->first();
        $profile = $user->artistProfile;

        $totalOrders   = Order::whereHas('items', fn ($q) => $q->where('artist_id', $user->id))->count();
        $pendingOrders = Order::whereHas('items', fn ($q) => $q->where('artist_id', $user->id))
            ->where('status', 'placed')->count();

        $pendingCommissions = \App\Models\CommissionRequest::where('artist_id', $user->id)
            ->where('status', 'pending')->count();

        $lastPayoutAt = null;
        if ($wallet) {
            $lastPayout = \App\Models\WithdrawalRequest::where('wallet_id', $wallet->id)
                ->where('status', 'approved')
                ->orderByDesc('processed_at')
                ->first();
            $lastPayoutAt = $lastPayout?->processed_at?->toISOString()
                ?? $lastPayout?->created_at?->toISOString();
        }

        $totalProducts = $user->products()->count();
        $emailVerified = $user->email_verified_at !== null;
        $bankLinked    = ! empty($profile?->bank_name) && ! empty($profile?->account_number);
        $portfolioReady = $totalProducts > 0
            && ! empty($profile?->craft_description)
            && mb_strlen((string) $profile?->craft_description) >= 40;

        $healthChecks = [$emailVerified, $bankLinked, $portfolioReady];
        $completion = (int) round((count(array_filter($healthChecks)) / count($healthChecks)) * 100);

        return $this->success([
            'wallet' => [
                'available_balance' => $wallet?->available_balance ?? 0,
                'pending_balance'   => $wallet?->pending_balance ?? 0,
                'total_earned'      => $wallet?->total_earned ?? 0,
                'last_payout_at'    => $lastPayoutAt,
            ],
            'stats' => [
                'total_orders'         => $totalOrders,
                'pending_orders'       => $pendingOrders,
                'pending_commissions'  => $pendingCommissions,
                'total_products'       => $totalProducts,
                'total_services'       => $user->services()->count(),
                'average_rating'       => $profile?->average_rating ?? 0,
                'total_reviews'        => $profile?->total_reviews ?? 0,
            ],
            'profile_health' => [
                'email_verified'  => $emailVerified,
                'bank_linked'     => $bankLinked,
                'portfolio_ready' => $portfolioReady,
                'completion'      => $completion,
            ],
        ]);
    }

    // ── Resource ──────────────────────────────────────────────────────────────

    private function publicProfileResource(User $artist, bool $includePrivate = false): array
    {
        $profile = $artist->artistProfile;

        $profileData = $profile ? [
            'display_name'       => $profile->display_name,
            'specialties'        => $profile->specialties,
            'craft_description'  => $profile->craft_description,
            'commission_status'  => $profile->commission_status,
            'average_rating'     => $profile->average_rating,
            'total_reviews'      => $profile->total_reviews,
            'website'            => $profile->website,
            'instagram'          => $profile->instagram,
            'facebook'           => $profile->facebook,
        ] : null;

        if ($includePrivate && $profile) {
            $profileData['bank_name']           = $profile->bank_name;
            $profileData['account_number']      = $profile->account_number;
            $profileData['account_holder_name'] = $profile->account_holder_name;
        }

        return [
            'id'                => $artist->id,
            'name'              => $artist->name,
            'username'          => $artist->username,
            'email'             => $artist->email,
            'role'              => $artist->role,
            'bio'               => $artist->bio,
            'governorate'       => $artist->governorate,
            'phone'             => $artist->phone,
            'avatar'            => $artist->avatar ? ImageHelper::url($artist->avatar) : null,
            'is_active'         => $artist->is_active,
            'email_verified_at' => $artist->email_verified_at,
            'created_at'        => $artist->created_at,
            'profile'           => $profileData,
            'products'   => $artist->relationLoaded('products')
                ? $artist->products->map(fn ($p) => [
                    'id'             => $p->id,
                    'title'          => $p->title,
                    'description'    => $p->description,
                    'price'          => $p->price,
                    'stock'          => $p->stock,
                    'status'         => $p->status,
                    'average_rating' => $p->average_rating,
                    'total_reviews'  => $p->total_reviews,
                    'sales_count'    => $p->sales_count ?? 0,
                    'category'       => $p->category ? [
                        'id'   => $p->category->id,
                        'slug' => $p->category->slug,
                        'name' => is_string($raw = $p->category->getRawOriginal('name'))
                            ? json_decode($raw, true)
                            : $raw,
                    ] : null,
                    'images'         => $p->images->map(fn ($img) => [
                        'id'         => $img->id,
                        'url'        => $img->url,
                        'is_primary' => $img->is_primary,
                    ]),
                ])
                : [],
            'services'   => $artist->relationLoaded('services')
                ? $artist->services->map(fn ($s) => [
                    'id'             => $s->id,
                    'title'          => $s->title,
                    'description'    => $s->description,
                    'price_min'      => $s->price_min,
                    'price_max'      => $s->price_max,
                    'delivery_days'  => $s->delivery_days,
                    'revision_limit' => $s->revision_limit,
                    'tags'           => $s->tags,
                    'category'       => $s->category ? [
                        'id'   => $s->category->id,
                        'slug' => $s->category->slug,
                        'name' => is_string($raw = $s->category->getRawOriginal('name'))
                            ? json_decode($raw, true)
                            : $raw,
                    ] : null,
                    'images'         => collect($s->images ?? [])->map(fn ($p) => [
                        'path' => $p,
                        'url'  => ImageHelper::url($p),
                    ])->values()->all(),
                ])
                : [],
            // R3 stub sections
            'courses_section' => ['stub' => true, 'message' => 'Courses coming in a future release.'],
            'certificates_section' => ['stub' => true, 'message' => 'Certificates coming in a future release.'],
        ];
    }
}
