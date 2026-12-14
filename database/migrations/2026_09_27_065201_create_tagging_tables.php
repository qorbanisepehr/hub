<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Tagging (K3 = general service): polymorphic tags usable by any domain
     * (board meetings today, employees/CVs later). Column set and unique
     * keys deliberately match the TCK source (`name`/`slug` unique) so the
     * archive import can upsert tags without translation.
     *
     * The tag's presentation layer (F10 / د2-A) lives here rather than in a
     * stacked ALTER: pre-production, the database is rebuilt from the dump
     * plus this file, so the enrichment belongs to the one migration that
     * owns the table — `color` (#RRGGBB, nullable until chosen) and
     * `description` (nullable).
     */
    public function up(): void
    {
        Schema::create('tags', function (Blueprint $table) {
            $table->id();
            $table->string('name')->unique();
            $table->string('slug')->unique();
            $table->string('color')->nullable()->after('slug');
            $table->string('description')->nullable()->after('color');
            $table->timestamps();
        });

        Schema::create('taggables', function (Blueprint $table) {
            $table->id();
            $table->foreignId('tag_id')->constrained()->cascadeOnDelete();
            $table->morphs('taggable');
            $table->timestamps();

            $table->unique(['tag_id', 'taggable_type', 'taggable_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('taggables');
        Schema::dropIfExists('tags');
    }
};
