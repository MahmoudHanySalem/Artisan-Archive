<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;

class ArtistService extends Model
{
    use SoftDeletes;

    protected $fillable = [
        'artist_id',
        'category_id',
        'title',
        'description',
        'price_min',
        'price_max',
        'delivery_days',
        'revision_limit',
        'tags',
        'images',
        'status',
        'total_orders',
    ];

    protected function casts(): array
    {
        return [
            'tags'          => 'array',
            'images'        => 'array',
            'price_min'     => 'decimal:2',
            'price_max'     => 'decimal:2',
            'delivery_days' => 'integer',
            'revision_limit'=> 'integer',
            'total_orders'  => 'integer',
        ];
    }

    public function artist(): BelongsTo
    {
        return $this->belongsTo(User::class, 'artist_id');
    }

    public function category(): BelongsTo
    {
        return $this->belongsTo(Category::class);
    }

    public function commissions(): HasMany
    {
        return $this->hasMany(CommissionRequest::class, 'service_id');
    }

    public function isAvailable(): bool
    {
        return $this->status === 'active';
    }

    public function scopeActive($query)
    {
        return $query->where('status', 'active');
    }
}
