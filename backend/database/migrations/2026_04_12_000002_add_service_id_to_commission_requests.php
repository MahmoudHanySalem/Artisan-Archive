<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('commission_requests', function (Blueprint $table) {
            $table->foreignId('service_id')
                ->nullable()
                ->after('artist_id')
                ->constrained('artist_services')
                ->nullOnDelete();
        });
    }

    public function down(): void
    {
        Schema::table('commission_requests', function (Blueprint $table) {
            $table->dropForeignIdFor(\App\Models\ArtistService::class);
            $table->dropColumn('service_id');
        });
    }
};
