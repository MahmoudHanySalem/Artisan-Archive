<?php

namespace App\Http\Controllers\Api\V1;

use App\Helpers\ImageHelper;
use App\Http\Requests\Service\StoreServiceRequest;
use App\Http\Requests\Service\UpdateServiceRequest;
use App\Models\ArtistService;
use App\Models\CommissionRequest;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ArtistServiceController extends ApiController
{
    public function index(Request $request): JsonResponse
    {
        $query = ArtistService::with(['artist.artistProfile', 'category'])
            ->where('status', 'active');

        if ($request->filled('category_id')) {
            $query->where('category_id', $request->category_id);
        }

        if ($request->filled('artist_id')) {
            $query->where('artist_id', $request->artist_id);
        }

        if ($request->filled('min_price')) {
            $query->where('price_min', '>=', $request->min_price);
        }

        if ($request->filled('max_price')) {
            $query->where('price_min', '<=', $request->max_price);
        }

        if ($request->filled('q')) {
            $q = $request->q;
            $query->where(function ($sub) use ($q) {
                $sub->where('title', 'like', "%{$q}%")
                    ->orWhere('description', 'like', "%{$q}%")
                    ->orWhereHas('category', function ($cat) use ($q) {
                        $cat->where('name', 'like', "%{$q}%");
                    })
                    ->orWhereHas('artist', function ($artist) use ($q) {
                        $artist->where('name', 'like', "%{$q}%");
                    });
            });
        }

        $sort = match ($request->get('sort', 'latest')) {
            'price_asc'  => ['price_min', 'asc'],
            'price_desc' => ['price_min', 'desc'],
            'popular'    => ['total_orders', 'desc'],
            default      => ['created_at', 'desc'],
        };

        $services = $query->orderBy(...$sort)->paginate($request->get('per_page', 16));

        return $this->paginated($services->through(fn ($s) => $this->serviceResource($s)));
    }

    public function show(ArtistService $service): JsonResponse
    {
        $service->load(['artist.artistProfile', 'category']);
        return $this->success($this->serviceResource($service, true));
    }

    public function store(StoreServiceRequest $request): JsonResponse
    {
        $data = $request->validated();
        $data['artist_id']     = $request->user()->id;
        $data['status']        = $data['status'] ?? 'active';
        $data['revision_limit']= $data['revision_limit'] ?? 1;

        // Handle image uploads
        $imagePaths = [];
        if ($request->hasFile('images')) {
            foreach ($request->file('images') as $file) {
                $imagePaths[] = ImageHelper::store($file, 'services');
            }
        }
        $data['images'] = $imagePaths;
        unset($data['images']); // remove file input before create
        $service = ArtistService::create(array_merge(
            collect($data)->except('images')->toArray(),
            ['images' => $imagePaths]
        ));

        return $this->created($this->serviceResource($service->load('category')), 'Service created.');
    }

    public function update(UpdateServiceRequest $request, ArtistService $service): JsonResponse
    {
        $this->authorizeOwner($request, $service);

        $service->update($request->validated());

        return $this->success($this->serviceResource($service->fresh(['category'])), 'Service updated.');
    }

    public function destroy(Request $request, ArtistService $service): JsonResponse
    {
        $this->authorizeOwner($request, $service);
        $service->delete();
        return $this->success(null, 'Service deleted.');
    }

    public function uploadImages(Request $request, ArtistService $service): JsonResponse
    {
        $this->authorizeOwner($request, $service);

        $request->validate([
            'images'   => ['required', 'array', 'max:5'],
            'images.*' => ['file', 'mimes:jpg,jpeg,png,webp', 'max:5120'],
        ]);

        $existing = $service->images ?? [];

        foreach ($request->file('images') as $file) {
            $existing[] = ImageHelper::store($file, 'services');
        }

        $service->update(['images' => $existing]);

        $urls = array_map(fn ($p) => ['path' => $p, 'url' => ImageHelper::url($p)], $existing);

        return $this->success($urls, 'Images uploaded.');
    }

    public function deleteImage(Request $request, ArtistService $service, string $path): JsonResponse
    {
        $this->authorizeOwner($request, $service);

        $images = $service->images ?? [];
        $decoded = base64_decode($path);

        if (! in_array($decoded, $images)) {
            return $this->notFound('Image not found on this service.');
        }

        ImageHelper::delete($decoded);
        $service->update(['images' => array_values(array_filter($images, fn ($p) => $p !== $decoded))]);

        return $this->success(null, 'Image deleted.');
    }

    public function artistServices(Request $request): JsonResponse
    {
        if (! $request->user()->isArtist()) {
            return $this->forbidden('Only artists can manage services.');
        }

        $services = ArtistService::withTrashed()
            ->with(['category'])
            ->where('artist_id', $request->user()->id)
            ->whereNull('deleted_at')
            ->orderByDesc('created_at')
            ->get()
            ->map(fn ($s) => $this->serviceResource($s));

        return $this->success($services);
    }

    public function artistServicesStats(Request $request): JsonResponse
    {
        if (! $request->user()->isArtist()) {
            return $this->forbidden('Only artists can manage services.');
        }

        $artistId = $request->user()->id;

        $total  = ArtistService::where('artist_id', $artistId)->count();
        $active = ArtistService::where('artist_id', $artistId)->where('status', 'active')->count();

        // Upcoming bookings: accepted commissions not yet delivered
        $bookedUpcoming = CommissionRequest::where('artist_id', $artistId)
            ->whereIn('status', ['accepted', 'negotiating', 'pending'])
            ->count();

        return $this->success([
            'total'           => $total,
            'active'          => $active,
            'booked_upcoming' => $bookedUpcoming,
        ]);
    }

    // ── Resource & Authorization ──────────────────────────────────────────────

    public static function serviceResource(ArtistService $service, bool $full = false): array
    {
        $images = collect($service->images ?? [])->map(fn ($p) => [
            'path' => $p,
            'url'  => ImageHelper::url($p),
        ])->values()->all();

        $data = [
            'id'             => $service->id,
            'artist_id'      => $service->artist_id,
            'title'          => $service->title,
            'description'    => $service->description,
            'price_min'      => $service->price_min,
            'price_max'      => $service->price_max,
            'delivery_days'  => $service->delivery_days,
            'revision_limit' => $service->revision_limit,
            'tags'           => $service->tags,
            'status'         => $service->status,
            'total_orders'   => $service->total_orders,
            'images'         => $images,
            'created_at'     => $service->created_at,
            'category'       => $service->relationLoaded('category') && $service->category
                ? [
                    'id'   => $service->category->id,
                    'name' => is_string($raw = $service->category->getRawOriginal('name'))
                        ? json_decode($raw, true)
                        : $raw,
                    'slug' => $service->category->slug,
                ]
                : null,
            'artist'         => $service->relationLoaded('artist') && $service->artist
                ? [
                    'id'             => $service->artist->id,
                    'name'           => $service->artist->name,
                    'username'       => $service->artist->username,
                    'avatar'         => $service->artist->avatar ? ImageHelper::url($service->artist->avatar) : null,
                    'governorate'    => $service->artist->governorate,
                    'average_rating' => $service->artist->artistProfile
                        ? (float) $service->artist->artistProfile->average_rating
                        : 0,
                    'total_reviews'  => $service->artist->artistProfile
                        ? (int) $service->artist->artistProfile->total_reviews
                        : 0,
                ]
                : null,
        ];

        if ($full && $service->relationLoaded('artist') && $service->artist?->artistProfile) {
            $profile = $service->artist->artistProfile;
            $data['artist']['commission_status'] = $profile->commission_status;
            $data['artist']['specialties']       = $profile->specialties;
        }

        return $data;
    }

    private function authorizeOwner(Request $request, ArtistService $service): void
    {
        $user = $request->user();
        if (! $user->isAdmin() && $service->artist_id !== $user->id) {
            abort(403, 'You do not own this service.');
        }
    }
}
