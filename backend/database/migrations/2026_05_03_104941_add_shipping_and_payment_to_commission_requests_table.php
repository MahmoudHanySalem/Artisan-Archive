<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::table('commission_requests', function (Blueprint $table) {
            $table->json('shipping_address')->nullable()->after('payment_method');
            $table->enum('payment_status', ['unpaid', 'paid', 'refunded'])->default('unpaid')->after('shipping_address');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('commission_requests', function (Blueprint $table) {
            $table->dropColumn(['shipping_address', 'payment_status']);
        });
    }
};
