<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::create('notifications', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->string('type');
            $table->morphs('notifiable');
            $table->text('data');
            $table->timestamp('read_at')->nullable();
            $table->timestamps();

            // Recipient-scoped query paths (list, unread count, read-all) all
            // filter by notifiable + read_at and sort by created_at; the
            // morphs index covers the notifiable pair, these cover the rest.
            $table->index('read_at');
            $table->index('created_at');
        });

        // The bell's hottest query — a recipient's UNREAD notifications, both
        // the count and the newest-first list — is a tiny slice of the table.
        // A partial index over just those rows keeps it an index-only scan on
        // PostgreSQL and SQLite alike, and stays small no matter how much read
        // history accumulates.
        DB::statement(
            'CREATE INDEX notifications_notifiable_unread_index'
            .' ON notifications (notifiable_type, notifiable_id, created_at)'
            .' WHERE read_at IS NULL'
        );
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('notifications');
    }
};
