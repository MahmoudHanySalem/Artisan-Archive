<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('commission_requests', function (Blueprint $table) {
            $table->id();
            $table->foreignId('buyer_id')->constrained('users')->cascadeOnDelete();
            $table->foreignId('artist_id')->constrained('users')->cascadeOnDelete();
            $table->string('title');
            $table->text('description');
            $table->json('ref_images')->nullable();       // ["path/to/img1.jpg", ...]
            $table->decimal('budget_min', 10, 2)->nullable();
            $table->decimal('budget_max', 10, 2)->nullable();
            $table->decimal('agreed_price', 10, 2)->nullable();
            $table->date('deadline')->nullable();
            $table->enum('status', [
                'pending',
                'negotiating',
                'accepted',
                'declined',
                'in_progress',
                'delivered',
                'revision_requested',
                'completed',
                'disputed',
                'cancelled',
            ])->default('pending');
            $table->string('payment_method')->nullable();
            $table->string('stripe_payment_intent_id')->nullable();
            $table->string('paypal_order_id')->nullable();
            $table->unsignedTinyInteger('revision_count')->default(0);
            $table->timestamp('delivered_at')->nullable();
            $table->timestamp('completed_at')->nullable();
            $table->timestamps();
            $table->softDeletes();
        });

        Schema::create('commission_negotiations', function (Blueprint $table) {
            $table->id();
            $table->foreignId('commission_id')->constrained('commission_requests')->cascadeOnDelete();
            $table->foreignId('sender_id')->constrained('users')->cascadeOnDelete();
            $table->enum('type', ['message', 'offer', 'counter_offer', 'accept', 'decline'])->default('message');
            $table->decimal('price_offer', 10, 2)->nullable();
            $table->date('deadline_offer')->nullable();
            $table->text('message')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('commission_negotiations');
        Schema::dropIfExists('commission_requests');
    }
};
