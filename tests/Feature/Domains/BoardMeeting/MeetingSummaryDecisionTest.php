<?php

use App\Domains\BoardMeeting\Ai\MeetingSummaryField;
use App\Domains\BoardMeeting\Value\MeetingSummary;
use App\Domains\BoardMeeting\Value\MeetingSummaryDecision;
use Carbon\CarbonImmutable;

/*
 * B12 regression — the decision half of the summary state machine.
 *
 * MeetingSummary used to be one class being three things at once (review
 * table 2): the stored artifact, the seven-state machine, and the verbs that
 * compensate for a person's or the queue's decisions. The artifact stays;
 * the decisions now live on MeetingSummaryDecision, and these tests pin the
 * moved seam directly — the same semantics the service-level tests have
 * always covered through the applier, asserted where they now live, so a
 * future edit cannot quietly move them back onto the artifact.
 *
 * The accept flow's two-step chain (narrow the candidate, then merge over
 * the row) is covered end to end by MeetingSummaryTest's "a person deciding
 * about a proposal" describe, and stays out of here on purpose.
 */

/**
 * A run that filled two fields and left one empty — the shape a partial
 * candidate carries.
 */
function decisionCandidate(): MeetingSummary
{
    return new MeetingSummary(
        status: MeetingSummary::STATUS_PARTIAL,
        values: [
            'executive_summary' => 'خلاصهٔ اجرایی',
            'topics' => ['موضوع ۱', 'موضوع ۲'],
        ],
        fields: [
            'executive_summary' => ['status' => MeetingSummary::FIELD_OK, 'error' => null, 'generated_at' => '2026-01-01T00:00:00+00:00'],
            'topics' => ['status' => MeetingSummary::FIELD_OK, 'error' => null, 'generated_at' => '2026-01-01T00:00:00+00:00'],
            'key_decisions' => ['status' => MeetingSummary::FIELD_FAILED, 'error' => MeetingSummary::REASON_EMPTY, 'generated_at' => null],
        ],
        provider: 'z-ai',
        model: 'glm-test',
    );
}

/**
 * A stored row holding one good field and one the run never refilled.
 */
function decisionStoredRow(): MeetingSummary
{
    return new MeetingSummary(
        status: MeetingSummary::STATUS_PARTIAL,
        values: [
            'executive_summary' => 'خلاصهٔ قدیمی',
            'key_decisions' => ['مصوبهٔ ۴۱'],
        ],
        fields: [
            'executive_summary' => ['status' => MeetingSummary::FIELD_OK, 'error' => null, 'generated_at' => '2025-12-01T00:00:00+00:00'],
            'key_decisions' => ['status' => MeetingSummary::FIELD_OK, 'error' => null, 'generated_at' => '2025-12-01T00:00:00+00:00'],
        ],
        provider: 'z-ai',
        model: 'glm-old',
    );
}

describe('narrowing a run to what a person accepted', function () {
    it('keeps only the accepted fields, and derives the status from those alone', function () {
        $narrowed = (new MeetingSummaryDecision(decisionCandidate()))
            ->narrowedTo([MeetingSummaryField::ExecutiveSummary]);

        expect($narrowed->status)->toBe(MeetingSummary::STATUS_OK)
            ->and($narrowed->values)->toBe(['executive_summary' => 'خلاصهٔ اجرایی'])
            ->and(array_keys($narrowed->fields))->toBe(['executive_summary']);
    });

    it('accepts a field the run left empty as failed, not as a blank', function () {
        // Ticking a field the model never filled must not blank the stored
        // value when this is merged — the failed state is what travels.
        $narrowed = (new MeetingSummaryDecision(decisionCandidate()))
            ->narrowedTo([MeetingSummaryField::KeyDecisions]);

        expect($narrowed->status)->toBe(MeetingSummary::STATUS_FAILED)
            ->and($narrowed->fields['key_decisions']['error'])->toBe(MeetingSummary::REASON_EMPTY)
            ->and($narrowed->values['key_decisions'])->toBe([]);
    });
});

describe('folding a run over the stored row', function () {
    it('keeps the old value of a field this run could not fill', function () {
        // decisionCandidate's key_decisions is failed; the stored row holds a
        // good one. The merge must keep it, and the merged status must say
        // partial — not failed, which would throw the working row away.
        $merged = (new MeetingSummaryDecision(decisionCandidate()))
            ->mergedOver(decisionStoredRow());

        expect($merged->values['key_decisions'])->toBe(['مصوبهٔ ۴۱'])
            ->and($merged->values['executive_summary'])->toBe('خلاصهٔ اجرایی')
            ->and($merged->status)->toBe(MeetingSummary::STATUS_PARTIAL);
    });

    it('describes this run in the envelope, and drops the row\'s undecided proposal', function () {
        $row = decisionStoredRow()->withPending(decisionCandidate());

        $merged = (new MeetingSummaryDecision(decisionCandidate()))
            ->mergedOver($row);

        expect($merged->model)->toBe('glm-test')
            ->and($merged->pending)->toBeNull()
            ->and($merged->error)->toBeNull();
    });

    it('returns the subject unchanged when there is nothing to fold over', function () {
        $run = decisionCandidate();

        expect((new MeetingSummaryDecision($run))->mergedOver(null))->toBe($run);
    });
});

describe('judging an in-flight stamp', function () {
    it('trusts a stamp only until its age passes the threshold', function () {
        $fresh = new MeetingSummary(
            status: MeetingSummary::STATUS_PENDING,
            values: [],
            fields: [],
            startedAt: CarbonImmutable::now()->subMinutes(5)->toIso8601String(),
        );
        $dead = new MeetingSummary(
            status: MeetingSummary::STATUS_PENDING,
            values: [],
            fields: [],
            startedAt: CarbonImmutable::now()->subHours(3)->toIso8601String(),
        );

        expect((new MeetingSummaryDecision($fresh))->hasAbandonedRun(3600))->toBeFalse()
            ->and((new MeetingSummaryDecision($dead))->hasAbandonedRun(3600))->toBeTrue();
    });

    it('reads the stamp\'s own layer, falling back to the assumed start', function () {
        // Review mode: the row's content survives untouched and the stamp
        // lives on `pending` — the age must come from there, not the row.
        $review = decisionStoredRow()->withPending(
            new MeetingSummary(
                status: MeetingSummary::STATUS_PENDING,
                values: [],
                fields: [],
                startedAt: CarbonImmutable::now()->subHours(2)->toIso8601String(),
            ),
        );

        // Apply mode before `started_at` existed: the stamp is the row itself
        // and carries no date, so the assumed start (the row's updated_at) is
        // the only thing the age can be measured against.
        $applyNoDate = new MeetingSummary(status: MeetingSummary::STATUS_PENDING, values: [], fields: []);

        expect((new MeetingSummaryDecision($review))->hasAbandonedRun(3600))->toBeTrue()
            ->and((new MeetingSummaryDecision($applyNoDate))->hasAbandonedRun(3600, null))->toBeTrue()
            ->and((new MeetingSummaryDecision($applyNoDate))->hasAbandonedRun(3600, CarbonImmutable::now()->subHour()))->toBeTrue()
            ->and((new MeetingSummaryDecision($applyNoDate))->hasAbandonedRun(3600, CarbonImmutable::now()))->toBeFalse();
    });

    it('never judges a row that has no run in flight', function () {
        expect((new MeetingSummaryDecision(decisionStoredRow()))->hasAbandonedRun(3600))->toBeFalse()
            ->and((new MeetingSummaryDecision(MeetingSummary::none()))->hasAbandonedRun(3600))->toBeFalse();
    });
});

describe('compensating for a run that will not report', function () {
    it('re-derives what the row still holds when a dead stamp is cleared', function () {
        $repaired = (new MeetingSummaryDecision(
            decisionStoredRow()->copy(['status' => MeetingSummary::STATUS_PENDING, 'startedAt' => CarbonImmutable::now()->subHours(3)->toIso8601String()]),
        ))->withoutAbandonedRun();

        expect($repaired->status)->toBe(MeetingSummary::STATUS_OK)
            ->and($repaired->error)->toBeNull()
            ->and($repaired->startedAt)->toBeNull()
            ->and($repaired->values['key_decisions'])->toBe(['مصوبهٔ ۴۱']);
    });

    it('fails an empty row with the abandoned reason rather than claiming a decision', function () {
        $repaired = (new MeetingSummaryDecision(MeetingSummary::pending()))->withoutAbandonedRun();

        expect($repaired->status)->toBe(MeetingSummary::STATUS_FAILED)
            ->and($repaired->error)->toBe(MeetingSummary::REASON_ABANDONED);
    });

    it('returns a stopped review row to exactly what it was', function () {
        $row = decisionStoredRow()->withPending(MeetingSummary::pending());

        $cleared = (new MeetingSummaryDecision($row))->withoutRun();

        expect($cleared->pending)->toBeNull()
            ->and($cleared->status)->toBe(decisionStoredRow()->status)
            ->and($cleared->values)->toBe(decisionStoredRow()->values);
    });

    it('returns a stopped apply row with nothing in it to none, not to a failure', function () {
        // A person stopped the only run this meeting ever had: nothing was
        // failed at, and `none` is the honest word for it.
        $cleared = (new MeetingSummaryDecision(MeetingSummary::pending()))->withoutRun();

        expect($cleared->status)->toBe(MeetingSummary::STATUS_NONE)
            ->and($cleared->error)->toBeNull()
            ->and($cleared->startedAt)->toBeNull();
    });
});

describe('the split itself', function () {
    it('keeps the decision verbs off the artifact and on the decision object', function () {
        // The shape of B12: MeetingSummary is the artifact, and the five
        // decision verbs live on MeetingSummaryDecision. A forwarding method
        // quietly re-added to the artifact would put the three roles back in
        // one class — the thing this patch took apart.
        foreach (['narrowedTo', 'mergedOver', 'hasAbandonedRun', 'withoutRun', 'withoutAbandonedRun'] as $verb) {
            expect(method_exists(MeetingSummary::class, $verb))->toBeFalse()
                ->and(method_exists(MeetingSummaryDecision::class, $verb))->toBeTrue();
        }
    });
});
