<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('refund_requests', function (Blueprint $table) {
            $table->id();
            $table->foreignId('buyer_id')->constrained('users')->cascadeOnDelete();
            $table->foreignId('order_id')->nullable()->constrained()->nullOnDelete();
            $table->foreignId('commission_id')->nullable()->constrained('commission_requests')->nullOnDelete();
            $table->enum('reason_category', [
                'item_not_as_described',
                'not_delivered',
                'quality_issue',
                'wrong_item',
                'other',
            ])->default('other');
            $table->text('description');
            $table->enum('status', ['open', 'admin_review', 'approved', 'rejected'])->default('open');
            $table->text('admin_note')->nullable();
            $table->timestamp('resolved_at')->nullable();
            $table->timestamps();
        });

        Schema::create('app_notifications', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->string('type');                     // e.g. "new_order", "new_message"
            $table->json('data');                       // payload specific to type
            $table->timestamp('read_at')->nullable();
            $table->timestamps();

            $table->index(['user_id', 'read_at']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('app_notifications');
        Schema::dropIfExists('refund_requests');
    }
};
