<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ArtistProfile extends Model
{
    protected $fillable = [
        'user_id',
        'display_name',
        'specialties',
        'craft_description',
        'commission_status',
        'website',
        'instagram',
        'facebook',
        'bank_name',
        'account_number',
        'account_holder_name',
        'total_reviews',
        'average_rating',
    ];

    protected function casts(): array
    {
        return [
            'specialties'     => 'array',
            'average_rating'  => 'decimal:2',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function isCommissionOpen(): bool
    {
        return $this->commission_status === 'open';
    }
}
