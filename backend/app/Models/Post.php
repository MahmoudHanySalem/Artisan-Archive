<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;

class Post extends Model
{
    use SoftDeletes;

    protected $fillable = [
        'artist_id',
        'title',
        'type',
        'category',
        'caption',
        'media_paths',
        'hashtags',
        'linked_product_id',
        'status',
        'likes_count',
        'comments_count',
    ];

    protected function casts(): array
    {
        return [
            'media_paths'    => 'array',
            'hashtags'       => 'array',
            'likes_count'    => 'integer',
            'comments_count' => 'integer',
        ];
    }

    // ── Relationships ─────────────────────────────────────────────────────────

    public function artist(): BelongsTo
    {
        return $this->belongsTo(User::class, 'artist_id');
    }

    public function linkedProduct(): BelongsTo
    {
        return $this->belongsTo(Product::class, 'linked_product_id');
    }

    public function likes(): HasMany
    {
        return $this->hasMany(PostLike::class);
    }

    public function saves(): HasMany
    {
        return $this->hasMany(SavedPost::class);
    }

    public function comments(): HasMany
    {
        return $this->hasMany(PostComment::class)->orderByDesc('created_at');
    }

    // ── Scopes ────────────────────────────────────────────────────────────────

    public function scopePublished(Builder $query): Builder
    {
        return $query->where('status', 'published');
    }

    public function scopeFromArtist(Builder $query, int $artistId): Builder
    {
        return $query->where('artist_id', $artistId);
    }
}
