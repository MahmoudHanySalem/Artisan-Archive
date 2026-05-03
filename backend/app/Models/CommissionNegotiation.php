<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class CommissionNegotiation extends Model
{
    protected $fillable = [
        'commission_id',
        'sender_id',
        'type',
        'price_offer',
        'deadline_offer',
        'message',
        'attachments',
    ];

    protected function casts(): array
    {
        return [
            'price_offer'    => 'decimal:2',
            'deadline_offer' => 'date',
            'attachments'    => 'array',
        ];
    }

    public function commission(): BelongsTo
    {
        return $this->belongsTo(CommissionRequest::class, 'commission_id');
    }

    public function sender(): BelongsTo
    {
        return $this->belongsTo(User::class, 'sender_id');
    }
}
