<?php

namespace App\Http\Controllers\Api\V1;

use App\Helpers\ImageHelper;
use App\Models\Product;
use App\Models\User;
use App\Models\ArtistService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class SearchController extends ApiController
{
    /**
     * Unified search across products, artists, and services.
     * GET /api/v1/search?q=...&limit=5
     */
    public function __invoke(Request $request): JsonResponse
    {
        $q = trim($request->get('q', ''));

        if (mb_strlen($q) < 2) {
            return $this->success([
                'products' => [],
                'artists'  => [],
                'services' => [],
            ]);
        }

        $limit = min((int) $request->get('limit', 5), 10);
        $term  = "%{$q}%";

        // ── Products ─────────────────────────────────────────────────
        $products = Product::with(['images', 'artist', 'category'])
            ->where('status', 'active')
            ->where(function ($sub) use ($term) {
                $sub->where('title', 'like', $term)
                    ->orWhere('description', 'like', $term)
                    ->orWhere('tags', 'like', $term)
                    ->orWhereHas('category', function ($cat) use ($term) {
                        $cat->where('name', 'like', $term);
                    })
                    ->orWhereHas('artist', function ($artist) use ($term) {
                        $artist->where('name', 'like', $term);
                    });
            })
            ->orderByDesc('sales_count')
            ->limit($limit)
            ->get()
            ->map(fn ($p) => [
                'id'        => $p->id,
                'title'     => $p->title,
                'price'     => $p->price,
                'image'     => $p->images->firstWhere('is_primary')?->url
                    ?? $p->images->first()?->url,
                'artist'    => $p->artist?->name,
                'category'  => $p->category ? (
                    is_string($raw = $p->category->getRawOriginal('name'))
                        ? json_decode($raw, true)
                        : $raw
                ) : null,
            ]);

        // ── Artists ──────────────────────────────────────────────────
        $artists = User::where('role', 'artist')
            ->where('is_active', true)
            ->where(function ($sub) use ($term) {
                $sub->where('name', 'like', $term)
                    ->orWhere('username', 'like', $term)
                    ->orWhereHas('artistProfile', function ($ap) use ($term) {
                        $ap->where('display_name', 'like', $term)
                           ->orWhere('specialties', 'like', $term);
                    });
            })
            ->with('artistProfile')
            ->limit($limit)
            ->get()
            ->map(fn ($u) => [
                'id'          => $u->id,
                'name'        => $u->artistProfile?->display_name ?? $u->name,
                'username'    => $u->username,
                'avatar'      => $u->avatar ? ImageHelper::url($u->avatar) : null,
                'specialties' => $u->artistProfile?->specialties ?? [],
                'governorate' => $u->governorate,
            ]);

        // ── Services ─────────────────────────────────────────────────
        $services = ArtistService::with(['artist', 'category'])
            ->where('status', 'active')
            ->where(function ($sub) use ($term) {
                $sub->where('title', 'like', $term)
                    ->orWhere('description', 'like', $term)
                    ->orWhereHas('category', function ($cat) use ($term) {
                        $cat->where('name', 'like', $term);
                    })
                    ->orWhereHas('artist', function ($artist) use ($term) {
                        $artist->where('name', 'like', $term);
                    });
            })
            ->orderByDesc('total_orders')
            ->limit($limit)
            ->get()
            ->map(fn ($s) => [
                'id'        => $s->id,
                'title'     => $s->title,
                'price_min' => $s->price_min,
                'price_max' => $s->price_max,
                'artist'    => $s->artist?->name,
                'category'  => $s->category ? (
                    is_string($raw = $s->category->getRawOriginal('name'))
                        ? json_decode($raw, true)
                        : $raw
                ) : null,
            ]);

        return $this->success([
            'products' => $products,
            'artists'  => $artists,
            'services' => $services,
        ]);
    }
}
