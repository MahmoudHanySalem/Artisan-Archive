<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Support\Str;

class Order extends Model
{
    use SoftDeletes;

    protected $fillable = [
        'buyer_id',
        'order_number',
        'status',
        'total_egp',
        'payment_method',
        'payment_status',
        'stripe_payment_intent_id',
        'paypal_order_id',
        'shipping_address',
        'shipping_cost_egp',
        'notes',
        'delivered_at',
    ];

    protected function casts(): array
    {
        return [
            'shipping_address' => 'array',
            'total_egp'          => 'decimal:2',
            'shipping_cost_egp'  => 'decimal:2',
            'delivered_at'       => 'datetime',
        ];
    }

    protected static function boot(): void
    {
        parent::boot();
        static::creating(function (self $order) {
            if (empty($order->order_number)) {
                $order->order_number = 'ORD-' . strtoupper(Str::random(8));
            }
        });
    }

    public function buyer(): BelongsTo
    {
        return $this->belongsTo(User::class, 'buyer_id');
    }

    public function items(): HasMany
    {
        return $this->hasMany(OrderItem::class);
    }

    public function reviews(): HasMany
    {
        return $this->hasMany(ProductReview::class);
    }

    public function refundRequest(): HasOne
    {
        return $this->hasOne(RefundRequest::class);
    }

    public function conversation(): HasOne
    {
        return $this->hasOne(Conversation::class, 'reference_id')
            ->where('type', 'order');
    }

    public function isDelivered(): bool
    {
        return $this->status === 'delivered';
    }

    public function canRequestRefund(int $windowDays = 7): bool
    {
        return $this->isDelivered()
            && $this->delivered_at
            && $this->delivered_at->addDays($windowDays)->isFuture()
            && ! $this->refundRequest()->exists();
    }
}
