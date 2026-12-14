<?php

namespace App\Domains\BoardMeeting\Value;

use App\Domains\BoardMeeting\Ai\MeetingSummaryField;
use Carbon\CarbonImmutable;
use DateTimeInterface;

/**
 * The decision half of the summary state machine (review B12 — these verbs
 * used to live on {@see MeetingSummary}, which was one class being three
 * things at once: the artifact, the state machine, and the compensation for
 * a person's or the queue's decisions).
 *
 * A decision is always ABOUT one summary — the run a person just accepted
 * fields from, the run folding itself over a stored row, the row whose
 * in-flight stamp needs judging — so the object wraps that subject and
 * answers through it. The artifact itself stays a plain shape: values,
 * per-field states, the envelope, and the two slots (`pending` and
 * `started_at`) a decision reads and writes.
 *
 * Five verbs, in two halves:
 *
 * - deciding between two summaries: {@see narrowedTo()} (a person took some
 *   of a proposal's fields) and {@see mergedOver()} (a run folds over
 *   whatever the row already held);
 * - compensating for a run that will not report: {@see hasAbandonedRun()}
 *   (judging the stamp), {@see withoutAbandonedRun()} (the stamp proved
 *   dead) and {@see withoutRun()} (a person stopped the run).
 *
 * Everything here re-derives the row through the artifact's own
 * {@see MeetingSummary::copy()} and status rule, so the reconstruction
 * discipline — one path, a property can never be forgotten — and the §۶.۳
 * status vocabulary stay single-sourced on the artifact.
 */
final readonly class MeetingSummaryDecision
{
    public function __construct(
        private readonly MeetingSummary $of,
    ) {}

    /**
     * Whether the in-flight stamp is old enough that no run can be behind it.
     *
     * A `pending` stamp is only ever a lie in one direction. It is written
     * when a run starts and cleared when it reports, so a run that dies
     * without reporting — a worker killed mid-call, a queue stopped with the
     * job still on it — leaves the stamp behind and the row says "queued" for
     * ever. The queue is no help: a job nothing ever picked up is exactly the
     * case where nothing retries it and nothing fails it.
     *
     * The age is measured against the bounds of a live run, not a guessed
     * timeout: a worker kills a call at the job's `$timeout`, and the
     * uniqueness lock that owns the run expires sooner than this threshold
     * too, so anything older than both is work nobody is doing. Clearing it
     * therefore cannot take a run away from a worker still performing it.
     *
     * `$assumedStart` is the fallback for a stamp written before `started_at`
     * existed: the row's own `updated_at`, which is when the stamp landed. A
     * stamp with no date at all is treated the same, because it can never be
     * told apart from a dead one and the cost of guessing wrong is one run.
     */
    public function hasAbandonedRun(
        int $afterSeconds,
        string|DateTimeInterface|null $assumedStart = null,
        ?DateTimeInterface $now = null,
    ): bool {
        if (! $this->of->isInFlight()) {
            return false;
        }

        $startedAt = $this->of->pending?->startedAt ?? $this->of->startedAt ?? $assumedStart;

        if ($startedAt === null) {
            return true;
        }

        return CarbonImmutable::parse($startedAt)
            ->addSeconds($afterSeconds)
            ->lte($now ?? CarbonImmutable::now());
    }

    /**
     * This row with an abandoned run cleared.
     *
     * What "cleared" means depends on what the stamp was hiding. Content that
     * survives the run — the fields of a row under `Review` (whose own
     * content the run never touched), or those an `Apply`-mode stamp carried
     * over — is kept and its status re-derived, so the row reads as what it
     * actually holds rather than as a failure. Only a row with nothing else in
     * it becomes a failure, and then with a reason naming what happened:
     * leaving it `pending` would lie again, and `none` would claim a decision
     * nobody made.
     */
    public function withoutAbandonedRun(): MeetingSummary
    {
        if ($this->of->fields === []) {
            return MeetingSummary::failure(MeetingSummary::REASON_ABANDONED);
        }

        $status = MeetingSummary::deriveStatus($this->of->fields);

        return $this->of->copy([
            'status' => $status,
            // The reason only ever explains a row with nothing usable in it;
            // a row whose fields survived says nothing rather than claiming a
            // failure it did not have.
            'error' => $status === MeetingSummary::STATUS_FAILED ? MeetingSummary::REASON_ABANDONED : null,
            'pending' => null,
            'startedAt' => null,
        ]);
    }

    /**
     * This row with its in-flight stamp removed, because the run will not
     * report.
     *
     * Not the same repair as {@see withoutAbandonedRun()}, even though both
     * clear a stamp. That one answers "nothing is behind this stamp any more";
     * this one answers "somebody stopped it", and the difference is the empty
     * case. A row with nothing else in it goes back to `none` — asked about,
     * nothing accepted — rather than to a failure with a reason, because a
     * meeting whose only run was cancelled has not failed at anything. Calling
     * it `abandoned` would report a lost job, and a reason exists to explain
     * something that went wrong, not something a person chose.
     *
     * The two shapes of an in-flight stamp decide how it is removed. Under
     * `Review` the run lives on `pending` and the record itself was never
     * touched, so dropping the proposal restores it exactly. Under `Apply` the
     * run *is* the row, so there is nothing to drop back to: the status is
     * re-derived from the fields the stamp carried over, which is what those
     * fields actually hold.
     */
    public function withoutRun(): MeetingSummary
    {
        if ($this->of->pending !== null) {
            return $this->of->copy(['pending' => null, 'startedAt' => null]);
        }

        if ($this->of->fields === []) {
            return MeetingSummary::none();
        }

        $status = MeetingSummary::deriveStatus($this->of->fields);

        return $this->of->copy([
            'status' => $status,
            // Only a row that ends up with nothing usable keeps a reason; the
            // reason already on the row explained a different state.
            'error' => $status === MeetingSummary::STATUS_FAILED ? $this->of->error : null,
            'startedAt' => null,
        ]);
    }

    /**
     * This run seen as only the fields a person accepted.
     *
     * The same narrowing the agent was asked for, on the way back: accepting
     * two of five fields writes a summary of two, so its status is derived from
     * those two and not from the run as a whole. A field the run left empty can
     * still be accepted — it carries its failed state, and merging that over a
     * stored value keeps the stored one, so ticking it changes nothing rather
     * than blanking the row.
     *
     * @param  list<MeetingSummaryField>  $accepted
     */
    public function narrowedTo(array $accepted): MeetingSummary
    {
        $values = [];
        $states = [];

        foreach ($accepted as $field) {
            $name = $field->value;

            $values[$name] = $this->of->values[$name] ?? ($field->isList() ? [] : null);
            $states[$name] = $this->of->fields[$name] ?? [
                'status' => MeetingSummary::FIELD_FAILED,
                'error' => MeetingSummary::REASON_EMPTY,
                'generated_at' => null,
            ];
        }

        return $this->of->copy([
            'status' => MeetingSummary::deriveStatus($states),
            'values' => $values,
            'fields' => $states,
        ]);
    }

    /**
     * Fold this run's outcome into whatever the row already held.
     *
     * Overwriting instead would make the second run of a meeting destroy the
     * first, and D26 is built on the opposite promise: regenerating one bad
     * field must leave the other four alone. So the rules are —
     *
     *  - a field this run filled replaces the old value;
     *  - a field this run could not fill *keeps* its old value, because a
     *    failed regeneration throwing away a good answer helps nobody, while
     *    the state map still says the field failed and `generated_at: null`
     *    still says the value on screen is older than the run that just
     *    finished. Nothing stale is ever presented as fresh;
     *  - a field this run was not asked about is carried over untouched;
     *  - the envelope describes this run, not an average of them — "which
     *    model wrote this?" has to name the model that wrote the most recent
     *    thing written;
     *  - any undecided proposal is dropped, because this run supersedes it
     *    rather than queueing behind it.
     *
     * The row status is then re-derived from the *merged* field map rather
     * than carried over, because it answers a question about the row and not
     * about the run: regenerating one field that comes back empty leaves four
     * good fields and one bad one, which is partial, and deriving from this
     * run alone would call it failed and throw away a working summary. A run
     * that never judged any field — pending, or failed before a model was
     * reached — keeps saying so, since it knows nothing about the others.
     *
     * The row `error` follows the same rule and for the same reason. Carrying
     * the run's reason over unconditionally would store `partial` next to
     * `no_fields_returned` — a row that has usable content telling the reader
     * something went wrong. A reason exists to explain a row with nothing
     * usable in it, so it survives only while the status is `failed`, and the
     * failures inside a partially-successful row are already named per field.
     */
    public function mergedOver(?MeetingSummary $previous): MeetingSummary
    {
        if ($previous === null) {
            return $this->of;
        }

        $values = $this->of->values;

        foreach ($previous->values as $name => $value) {
            $refilled = array_key_exists($name, $values)
                && ($this->of->fields[$name]['status'] ?? null) === MeetingSummary::FIELD_OK;

            if (! $refilled) {
                $values[$name] = $value;
            }
        }

        $fields = $this->of->fields + $previous->fields;
        $status = $this->of->fields === [] ? $this->of->status : MeetingSummary::deriveStatus($fields);

        return $this->of->copy([
            'status' => $status,
            'values' => $values,
            'fields' => $fields,
            'error' => $status === MeetingSummary::STATUS_FAILED ? $this->of->error : null,
            // Whatever the row was waiting on, this run has answered.
            'pending' => null,
        ]);
    }
}
