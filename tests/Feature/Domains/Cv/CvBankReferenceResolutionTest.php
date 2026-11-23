<?php

use App\Domains\Cv\Models\Cv;

/*
|--------------------------------------------------------------------------
| B1 regression — CV bank reference resolution
|--------------------------------------------------------------------------
|
| The bank endpoints accepted a free-form {cv} route parameter but fed it
| straight into an id/uuid comparison: on PostgreSQL a reference that is
| neither a uuid nor a numeric id aborted the query (22P02) and surfaced
| as a 500. Resolution now branches on the shape of the reference — the
| twin of the questionnaire controller's guard — so anything else is a
| clean 404. createQuestionnaire() also resolves both shapes now, exactly
| like its siblings show() and document().
|
*/

function bankCvForResolution(): Cv
{
    return Cv::create([
        'first_name' => 'Sara',
        'last_name' => 'Ahmadi',
        'mobile' => '0912'.str_pad((string) random_int(0, 9999999), 7, '0', STR_PAD_LEFT),
        'status' => 'submitted',
    ]);
}

describe('CV bank reference resolution', function () {
    it('answers 404 — never 500 — for references that are neither a uuid nor a numeric id', function (string $reference) {
        $user = createUserWithPermissions(['cv.view']);
        bankCvForResolution();

        $this->actingAs($user)
            ->getJson("/api/cv/bank/{$reference}")
            ->assertNotFound();
    })->with([
        'plain word' => ['not-a-uuid'],
        'mixed alphanum' => ['12abc'],
        'sql-ish' => ['1;--'],
        'decimal' => ['3.14'],
        'path traversal' => ['..%2F..%2Fetc'],
    ]);

    it('resolves show() by uuid and by numeric id', function () {
        $user = createUserWithPermissions(['cv.view']);
        $cv = bankCvForResolution();

        $this->actingAs($user)
            ->getJson("/api/cv/bank/{$cv->uuid}")
            ->assertOk()
            ->assertJsonPath('data.uuid', $cv->uuid);

        $this->actingAs($user)
            ->getJson("/api/cv/bank/{$cv->id}")
            ->assertOk()
            ->assertJsonPath('data.uuid', $cv->uuid);
    });

    it('returns 404 for the document endpoint with a garbage reference', function () {
        $user = createUserWithPermissions(['cv.view']);

        $this->actingAs($user)
            ->getJson('/api/cv/bank/not-a-uuid/document')
            ->assertNotFound();
    });

    it('returns 404 for createQuestionnaire with a garbage reference', function () {
        $user = createUserWithPermissions(['cv.create-questionnaire']);

        $this->actingAs($user)
            ->postJson('/api/cv/bank/12abc/questionnaire')
            ->assertNotFound();
    });
});
