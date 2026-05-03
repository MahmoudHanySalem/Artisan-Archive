<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        DB::statement("ALTER TABLE commission_negotiations MODIFY COLUMN type ENUM('message', 'offer', 'counter_offer', 'accept', 'decline', 'system') DEFAULT 'message'");
    }

    public function down(): void
    {
        DB::statement("ALTER TABLE commission_negotiations MODIFY COLUMN type ENUM('message', 'offer', 'counter_offer', 'accept', 'decline') DEFAULT 'message'");
    }
};
