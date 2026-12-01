<?php

use App\Domains\Tagging\Controllers\TagConsolidationController;
use App\Domains\Tagging\Controllers\TagController;
use App\Domains\Tagging\Controllers\TagSuggestionController;
use Illuminate\Support\Facades\Route;

Route::middleware('auth:sanctum')->group(function () {
    // Management surface (tag management UI).
    Route::get('tags', [TagController::class, 'index'])
        ->name('tags.index')
        ->middleware('permission:tag.view');
    Route::post('tags', [TagController::class, 'store'])
        ->name('tags.store')
        ->middleware('permission:tag.manage');
    Route::put('tags/{tag}', [TagController::class, 'update'])
        ->name('tags.update')
        ->middleware('permission:tag.manage');
    Route::delete('tags/{tag}', [TagController::class, 'destroy'])
        ->name('tags.destroy')
        ->middleware('permission:tag.manage');

    // Vocabulary-wide consolidation: propose near-duplicate merges (read-only,
    // but a `tag.manage` capability because it is the same audience), and
    // accept the ones a person chose.
    // Queued, and on the AI spend bucket: proposing is one model call per
    // press, and the request now returns as soon as the run is accepted.
    Route::post('tags/consolidate', [TagConsolidationController::class, 'store'])
        ->name('tags.consolidate')
        ->middleware(['permission:tag.manage', 'throttle:ai-spend']);
    // The re-read behind a finished run. A GET because it answers with the
    // current vocabulary and writes nothing; the run events are what say when
    // asking again is worth it.
    Route::get('tags/consolidate', [TagConsolidationController::class, 'proposal'])
        ->name('tags.consolidate.proposal')
        ->middleware(['permission:tag.manage', 'throttle:ai-spend']);
    Route::post('tags/consolidate/accept', [TagConsolidationController::class, 'accept'])
        ->name('tags.consolidate.accept')
        ->middleware('permission:tag.manage');

    // Tag suggestions for a tagged entity (meetings today): queued like the
    // consolidation, on the AI spend bucket, gated twice like attach — the
    // person asking is about to edit the entity's tags (P5). The run writes
    // nothing; the save the person makes in the editor is the write.
    Route::post('tags/suggest', [TagSuggestionController::class, 'store'])
        ->name('tags.suggest')
        ->middleware(['permission:tag.manage', 'throttle:ai-spend']);
    // The re-read behind a finished run — a cache read, never a model call.
    Route::get('tags/suggest', [TagSuggestionController::class, 'suggestion'])
        ->name('tags.suggest.result')
        ->middleware(['permission:tag.manage', 'throttle:ai-spend']);

    // Picker options for filter bars (any tag.view holder).
    Route::get('tags/options', [TagController::class, 'options'])
        ->name('tags.options')
        ->middleware('permission:tag.view');

    // The near-miss check behind an inline create field and the editor
    // dialog: which existing tags a name would collide with or sit beside.
    // Read-only, so `tag.view` — the picker's audience, not the manager's.
    Route::get('tags/near', [TagController::class, 'near'])
        ->name('tags.near')
        ->middleware('permission:tag.view');

    // Attach a tag set to a taggable entity (meetings today).
    Route::post('tags/attach', [TagController::class, 'attach'])
        ->name('tags.attach')
        ->middleware('permission:tag.manage');
});
