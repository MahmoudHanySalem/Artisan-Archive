<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        DB::statement("ALTER TABLE conversations MODIFY COLUMN type ENUM('order', 'commission', 'direct') NOT NULL DEFAULT 'direct'");

        Schema::table('conversations', function (Blueprint $table) {
            $table->dropUnique(['type', 'reference_id']);
            $table->unique(['buyer_id', 'artist_id', 'type', 'reference_id']);
        });
    }

    public function down(): void
    {
        // Drop foreign keys that might depend on the unique index
        Schema::table('messages', function (Blueprint $table) {
            $table->dropForeign(['conversation_id']);
        });

        Schema::table('conversations', function (Blueprint $table) {
            $table->dropUnique(['buyer_id', 'artist_id', 'type', 'reference_id']);
            $table->unique(['type', 'reference_id']);
        });

        DB::statement("ALTER TABLE conversations MODIFY COLUMN type ENUM('order', 'commission') NOT NULL DEFAULT 'commission'");

        // Recreate foreign keys
        Schema::table('messages', function (Blueprint $table) {
            $table->foreign('conversation_id')->references('id')->on('conversations')->cascadeOnDelete();
        });
    }
};
