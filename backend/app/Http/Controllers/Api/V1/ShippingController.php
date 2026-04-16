<?php

namespace App\Http\Controllers\Api\V1;

use App\Models\ShippingRate;
use Illuminate\Http\JsonResponse;

class ShippingController extends ApiController
{
    public function rates(): JsonResponse
    {
        $rates = ShippingRate::where('is_available', true)
            ->orderBy('cost')
            ->get()
            ->map(fn ($r) => [
                'governorate'       => $r->governorate,
                'governorate_ar'    => $r->governorate_ar,
                'cost'              => (float) $r->cost,
                'delivery_days_min' => $r->delivery_days_min,
                'delivery_days_max' => $r->delivery_days_max,
            ]);

        return $this->success($rates);
    }
}
