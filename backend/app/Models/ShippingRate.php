<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class ShippingRate extends Model
{
    protected $fillable = [
        'governorate',
        'governorate_ar',
        'cost',
        'delivery_days_min',
        'delivery_days_max',
        'is_available',
    ];

    protected $casts = [
        'cost'              => 'decimal:2',
        'delivery_days_min' => 'integer',
        'delivery_days_max' => 'integer',
        'is_available'      => 'boolean',
    ];

    public function getDeliveryEstimateAttribute(): string
    {
        if ($this->delivery_days_min === $this->delivery_days_max) {
            return "{$this->delivery_days_min} days";
        }
        return "{$this->delivery_days_min}–{$this->delivery_days_max} days";
    }
}
