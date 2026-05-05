<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Release 2 — activate the social feed.
 * Adds the design fields the original stub schema didn't have:
 *   - title           : displayed in My Posts grid + post detail header
 *   - hashtags        : array — also fuels Trending in the Archive
 *   - linked_product_id : optional store item shown overlaid on the media
 *   - status          : draft | published (only published posts appear in feed)
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('posts', function (Blueprint $table) {
            $table->string('title', 255)->nullable()->after('artist_id');
            $table->json('hashtags')->nullable()->after('media_paths');
            $table->foreignId('linked_product_id')
                ->nullable()
                ->after('hashtags')
                ->constrained('products')
                ->nullOnDelete();
            $table->enum('status', ['draft', 'published'])
                ->default('published')
                ->after('linked_product_id');
        });
    }

    public function down(): void
    {
        Schema::table('posts', function (Blueprint $table) {
            $table->dropForeign(['linked_product_id']);
            $table->dropColumn(['title', 'hashtags', 'linked_product_id', 'status']);
        });
    }
};
