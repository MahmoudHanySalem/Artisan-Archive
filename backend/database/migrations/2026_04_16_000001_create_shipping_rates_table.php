<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('shipping_rates', function (Blueprint $table) {
            $table->id();
            $table->string('governorate', 100)->unique();
            $table->string('governorate_ar', 100);
            $table->decimal('cost', 8, 2);
            $table->unsignedTinyInteger('delivery_days_min');
            $table->unsignedTinyInteger('delivery_days_max');
            $table->boolean('is_available')->default(true);
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('shipping_rates');
    }
};
