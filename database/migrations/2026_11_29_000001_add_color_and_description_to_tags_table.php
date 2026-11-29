<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Tag enrichment (review decision د2, option A — F10 / table 7.5): a
     * color and a description per tag. Nullable on purpose: the existing
     * vocabulary stays valid as-is, and chips fall back to their current
     * single-color rendering until a color is chosen. No new table — the
     * decision explicitly spends one small migration on the tags table
     * itself.
     */
    public function up(): void
    {
        Schema::table('tags', function (Blueprint $table) {
            $table->string('color')->nullable()->after('slug');
            $table->string('description')->nullable()->after('color');
        });
    }

    public function down(): void
    {
        Schema::table('tags', function (Blueprint $table) {
            $table->dropColumn(['color', 'description']);
        });
    }
};
