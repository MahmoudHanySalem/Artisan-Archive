<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Database\Eloquent\SoftDeletes;
use App\Models\ArtistService;

class CommissionRequest extends Model
{
    use SoftDeletes;

    protected $fillable = [
        'buyer_id',
        'artist_id',
        'service_id',
        'title',
        'description',
        'ref_images',
        'budget_min',
        'budget_max',
        'agreed_price',
        'deadline',
        'status',
        'payment_method',
        'shipping_address',
        'payment_status',
        'stripe_payment_intent_id',
        'paypal_order_id',
        'revision_count',
        'delivered_at',
        'completed_at',
    ];

    protected function casts(): array
    {
        return [
            'ref_images'       => 'array',
            'shipping_address' => 'array',
            'budget_min'       => 'decimal:2',
            'budget_max'       => 'decimal:2',
            'agreed_price'     => 'decimal:2',
            'deadline'         => 'date',
            'delivered_at'     => 'datetime',
            'completed_at'     => 'datetime',
        ];
    }

    public function buyer(): BelongsTo
    {
        return $this->belongsTo(User::class, 'buyer_id');
    }

    public function artist(): BelongsTo
    {
        return $this->belongsTo(User::class, 'artist_id');
    }

    public function negotiations(): HasMany
    {
        return $this->hasMany(CommissionNegotiation::class, 'commission_id');
    }

    public function conversation(): HasOne
    {
        return $this->hasOne(Conversation::class, 'reference_id')
            ->where('type', 'commission');
    }

    public function refundRequest(): HasOne
    {
        return $this->hasOne(RefundRequest::class, 'commission_id');
    }

    public function service(): BelongsTo
    {
        return $this->belongsTo(ArtistService::class, 'service_id');
    }
}
