<?php

namespace App\Domains\BoardMeeting\Value;

use App\Domains\Ai\Value\AiRun;
use App\Domains\BoardMeeting\Ai\MeetingSummaryAgent;
use App\Domains\BoardMeeting\Ai\MeetingSummaryField;

/**
 * One summary, in the shape §۶.۳ stores on the meeting.
 *
 * The status vocabulary is deliberately three-valued per field plus a
 * `pending` row state, because "the model had nothing to say about the
 * decisions" and "we never asked" are different facts and a reader has to be
 * able to tell them apart — that is what makes D26's "regenerate just this
 * field" actionable instead of guesswork.
 *
 * A stored summary holds two of these, not one: itself, which is what the
 * meeting is, and `pending`, which is what the last run proposed and a person
 * has not decided about yet. Both are the same shape on purpose — the thing a
 * person is being asked to choose between has to be readable by the same code
 * that reads the thing already chosen, or "show me what changed" becomes a
 * second, differently-shaped reader. The nesting is one level by construction:
 * a candidate never has a candidate of its own, because a new run supersedes
 * the one before it rather than queueing behind it.
 *
 * `error` holds a stable reason key, never prose. A reason string written
 * into the database is read again in whatever language the UI is in next
 * year, so it must be translatable rather than already translated; the field
 * states use the same discipline for `error`.
 *
 * The decision verbs that COMPARE two of these — narrowing a run to the
 * fields a person accepted, folding a run over what the row already holds,
 * judging and clearing an in-flight stamp — live on
 * {@see MeetingSummaryDecision}, the other half of the state machine. This
 * class is the artifact those decisions read and write: it keeps the shape,
 * the vocabulary, the serialization, and the two state reads a caller can
 * make without deciding anything (`isInFlight`, `withPending`).
 *
 * @phpstan-type FieldState array{status: string, error?: string, generated_at: string|null}
 * @phpstan-type Values array<string, string|list<string>|list<array{name: string, slug: string}>>
 */
final readonly class MeetingSummary
{
    /** Every requested field came back with something in it. */
    public const STATUS_OK = 'ok';

    /** Some fields came back and some did not. */
    public const STATUS_PARTIAL = 'partial';

    /** No field came back at all, or the run never reached a model. */
    public const STATUS_FAILED = 'failed';

    /** Queued or in flight — the run started and has not reported yet. */
    public const STATUS_PENDING = 'pending';

    /**
     * Asked, and nothing has been accepted yet.
     *
     * A fourth row state, and the one that would have been missing: a meeting
     * whose only summary is a candidate nobody has looked at has no content
     * and has not failed, and reporting it as `failed` would tell a user their
     * summary is broken when in fact it is waiting for them. `pending` cannot
     * carry it either — that says a run is in flight, and this one has already
     * reported.
     */
    public const STATUS_NONE = 'none';

    /**
     * A run somebody stopped before it reported.
     *
     * The one status that describes a *run* and is never written to a row: a
     * cancelled run holds nothing, so clearing its stamp leaves the meeting
     * exactly as it was, and the status travels only on the event that says the
     * run was stopped. It exists so a stopped run is not *miscounted* — a batch
     * has to be able to tell "this one was cancelled" apart from "this one
     * failed", because one was a person's decision and the other was the
     * model's.
     *
     * Deliberately not a realtime run state: that kernel's vocabulary answers
     * "is there still work outstanding" for the client's live notice, and it
     * refuses a cancelled state because it cannot deliver one for a job it does
     * not own. This domain *does* own its job, and it does stop the run, so the
     * fact belongs here rather than being denied globally.
     */
    public const STATUS_CANCELLED = 'cancelled';

    public const FIELD_OK = 'ok';

    public const FIELD_FAILED = 'failed';

    /** The agent answered with prose instead of the requested structure. */
    public const REASON_NO_STRUCTURED_OUTPUT = 'no_structured_output';

    /** The structure arrived, but nothing the model put in it was usable. */
    public const REASON_NO_FIELDS_RETURNED = 'no_fields_returned';

    /** No active provider exists, so the run never left the hub. */
    public const REASON_NOT_CONFIGURED = 'not_configured';

    /**
     * The provider was configured but never answered: the connection timed
     * out, the model was still loading, the gateway refused.
     *
     * Kept apart from `not_configured` because the two are different news to
     * the person reading it. Not configured is an administrator's task and will
     * not fix itself; unavailable is infrastructure, and the same run usually
     * succeeds on a second attempt.
     */
    public const REASON_UNAVAILABLE = 'unavailable';

    /**
     * A run that was stamped and never reported — the worker died, or the
     * queue was stopped with the job still on it.
     *
     * Kept apart from `unavailable`, which is a provider that answered badly
     * or not at all: this one says the run itself was lost, so the row has to
     * be cleared by something other than the run. Without it a stamp nobody is
     * behind reads as "still queued" for ever.
     */
    public const REASON_ABANDONED = 'abandoned';

    /** Per-field: the model left this one empty. */
    public const REASON_EMPTY = 'empty';

    /**
     * @param  Values  $values  one entry per requested field
     * @param  array<string, FieldState>  $fields  one entry per requested field
     * @param  array{input_tokens: int, output_tokens: int, total_tokens: int}|null  $usage
     * @param  string|null  $startedAt  when the run behind a `pending` stamp
     *                                  began, so a reader can measure the wait
     *                                  without asking the server again. Null
     *                                  for every state that is not a run in
     *                                  flight: the stamp and the date are
     *                                  written together and cleared together
     * @param  self|null  $pending  the last run's proposal, undecided
     */
    public function __construct(
        public string $status,
        public array $values,
        public array $fields,
        public ?string $provider = null,
        public ?string $model = null,
        public ?array $usage = null,
        public ?string $error = null,
        public ?string $generatedAt = null,
        public ?string $startedAt = null,
        public ?self $pending = null,
    ) {}

    /**
     * The row state for a meeting whose run has been dispatched but has not
     * reported. Written before the model is called so a bulk action over the
     * whole registry reads as "queued" rather than as "never asked".
     *
     * The date it started is stamped here rather than being left to
     * `generated_at`, which answers a different question: that one is "when
     * was this row's content established", and a run in flight has established
     * nothing yet. Both are needed - one to date the content, one to measure
     * the wait - and sharing a key would make them able to disagree.
     */
    public static function pending(): self
    {
        return new self(
            status: self::STATUS_PENDING,
            values: [],
            fields: [],
            startedAt: now()->toIso8601String(),
        );
    }

    /**
     * Whether a run is queued or under way for this summary.
     *
     * The stamp sits in two places depending on the mode, which is the whole
     * reason this is a method rather than a comparison at each call site: under
     * `Review` the record's own content is left untouched, so the run reports
     * on `pending`, while under `Apply` the run is the row and reports on the
     * status itself. Read from either, at either level - a candidate never has
     * a candidate of its own, so calling this on the proposal reads its own
     * status and nothing else.
     *
     * This is what a second request for a run has to ask before it starts one.
     * Two runs of the same meeting race for one `summary` column, and the one
     * that lands second takes the first one's proposal with it.
     */
    public function isInFlight(): bool
    {
        return $this->status === self::STATUS_PENDING
            || $this->pending?->status === self::STATUS_PENDING;
    }

    /**
     * A run that was stopped before it reported.
     *
     * Carries no content and no reason: there is nothing to explain about a run
     * that a person chose to stop. It exists so a stopped run can be told apart
     * from a failed one wherever runs are counted.
     */
    public static function cancelled(): self
    {
        return new self(
            status: self::STATUS_CANCELLED,
            values: [],
            fields: [],
        );
    }

    /**
     * A stored summary that holds nothing: asked about, nothing accepted.
     *
     * Only reachable as the outer layer of a review-mode write, where the run's
     * output has to live somewhere and the record itself must stay untouched.
     */
    public static function none(): self
    {
        return new self(status: self::STATUS_NONE, values: [], fields: []);
    }

    /**
     * A run that could not start, and a run whose output is unusable, are
     * both failures — but they are different failures and the reason key is
     * the only thing that tells them apart later.
     */
    public static function failure(string $reason): self
    {
        return new self(
            status: self::STATUS_FAILED,
            values: [],
            fields: [],
            error: $reason,
            generatedAt: now()->toIso8601String(),
        );
    }

    /**
     * The stored shape. Field values sit at the top level next to the
     * envelope so a reader can reach `summary.executive_summary` without
     * walking the per-field status map first, and `pending` sits beside the
     * envelope as the same shape again rather than as a flattened variant of
     * it.
     *
     * @return array<string, mixed>
     */
    public function toArray(): array
    {
        return [
            'status' => $this->status,
            ...$this->values,
            'fields' => $this->fields,
            'agent' => MeetingSummaryAgent::REGISTRY_KEY,
            'provider' => $this->provider,
            'model' => $this->model,
            'usage' => $this->usage,
            'error' => $this->error,
            'generated_at' => $this->generatedAt,
            // Always present, null included: a reader must not have to tell
            // "nothing awaits a decision" from "an older shape that had no
            // pending key at all".
            'pending' => $this->pending?->toArray(),
            // Beside `pending` rather than inside it because both modes need
            // it: `Apply` stamps the row itself, and only the row is written.
            'started_at' => $this->startedAt,
        ];
    }

    /**
     * Read one run's structured output into an artifact.
     *
     * The response is treated as untrusted: a model that was asked for three
     * fields can return two, five, or a string where a list belongs, and
     * none of those may reach the row as anything other than a value the
     * BoardMeeting domain is willing to read back. A field the model skipped
     * is recorded as failed and the row as partial, not silently absent.
     *
     * @param  list<MeetingSummaryField>  $requested
     */
    public static function fromRun(AiRun $run, array $requested): self
    {
        $generatedAt = now()->toIso8601String();
        $structured = $run->structured;

        $values = [];
        $fields = [];

        foreach ($requested as $field) {
            $value = self::readValue($structured, $field);
            $filled = $field->isList() ? $value !== [] : $value !== null;

            $values[$field->value] = $value;
            $fields[$field->value] = [
                'status' => $filled ? self::FIELD_OK : self::FIELD_FAILED,
                // Always present, so a reader never has to tell "no reason"
                // from "an older shape that had no reason key".
                'error' => $filled ? null : self::REASON_EMPTY,
                'generated_at' => $filled ? $generatedAt : null,
            ];
        }

        $status = self::deriveStatus($fields);

        // The SDK wraps a prose answer from a structured agent as a
        // structured response with an empty array, so null and [] are the
        // same no-structure case here. A non-empty structure that filled
        // nothing is the other failure.
        $hasStructuredOutput = $structured !== null && $structured !== [];

        return new self(
            status: $status,
            values: $values,
            fields: $fields,
            provider: $run->provider,
            model: $run->model,
            usage: $run->usage,
            // Derived from the status rather than recounted here, so the
            // reason can never disagree with the state it explains. Which of
            // the two reasons it is depends on whether a structure ever
            // arrived: prose where fields were asked for is a different
            // failure from a structure with nothing usable in it.
            error: $status === self::STATUS_FAILED
                ? ($hasStructuredOutput ? self::REASON_NO_FIELDS_RETURNED : self::REASON_NO_STRUCTURED_OUTPUT)
                : null,
            // Stamped even when nothing was filled, because it answers "when
            // was the row's current state established" — and a run that
            // established "all five fields failed" is a state worth dating.
            // Whether an individual value is fresh is the per-field
            // timestamp's job, not this one. `pending()` is the one state
            // with no date, because nothing has been established yet.
            generatedAt: $generatedAt,
        );
    }

    /**
     * Read a stored artifact back off a row.
     *
     * Tolerant on read, because the row it reads is the one most likely to
     * need regenerating: refusing to parse it would make a stale artifact the
     * one thing the feature cannot fix. So unknown keys are ignored and a
     * missing state defaults rather than throws.
     *
     * A field that was never generated stays absent from both maps. That is
     * the difference between "asked and came back empty" and "never asked",
     * and the whole per-field map exists to keep them apart.
     *
     * A candidate is read as the same shape, one level only. A `pending` nested
     * inside a `pending` is dropped rather than followed: nothing writes one,
     * so honouring it would let a hand-edited row claim a queue of proposals
     * that has no meaning.
     *
     * @param  array<string, mixed>|null  $raw
     */
    public static function fromArray(?array $raw): ?self
    {
        if ($raw === null || $raw === []) {
            return null;
        }

        $stored = self::read($raw);
        $candidate = is_array($raw['pending'] ?? null) ? $raw['pending'] : null;

        return $candidate === null || $candidate === []
            ? $stored
            : $stored->withPending(self::read($candidate));
    }

    /**
     * @param  array<string, mixed>  $raw
     */
    private static function read(array $raw): self
    {
        $values = [];
        $fields = [];
        $rawStates = is_array($raw['fields'] ?? null) ? $raw['fields'] : [];

        foreach (MeetingSummaryField::cases() as $field) {
            $name = $field->value;
            $state = is_array($rawStates[$name] ?? null) ? $rawStates[$name] : [];

            if (! array_key_exists($name, $raw) && $state === []) {
                continue;
            }

            $values[$name] = self::readValue($raw, $field);

            $fields[$name] = [
                'status' => ($state['status'] ?? null) === self::FIELD_OK ? self::FIELD_OK : self::FIELD_FAILED,
                'error' => is_string($state['error'] ?? null) ? $state['error'] : null,
                'generated_at' => is_string($state['generated_at'] ?? null) ? $state['generated_at'] : null,
            ];
        }

        return new self(
            status: self::readStatus($raw['status'] ?? null),
            values: $values,
            fields: $fields,
            provider: is_string($raw['provider'] ?? null) ? $raw['provider'] : null,
            model: is_string($raw['model'] ?? null) ? $raw['model'] : null,
            usage: self::readUsage($raw['usage'] ?? null),
            error: is_string($raw['error'] ?? null) ? $raw['error'] : null,
            generatedAt: is_string($raw['generated_at'] ?? null) ? $raw['generated_at'] : null,
            startedAt: is_string($raw['started_at'] ?? null) ? $raw['started_at'] : null,
        );
    }

    /**
     * This row with a proposal waiting on a person, or with none.
     *
     * Passing null is how a decision is recorded: a person who looked at the
     * candidate and took none of it has still decided, and the row must stop
     * offering it. There is no separate "dismissed" marker, because a dismissed
     * proposal and one that was never made look the same from here — which is
     * the truth, and the reason a fresh run is the only way to get another.
     */
    public function withPending(?self $pending): self
    {
        return $this->copy(['pending' => $pending]);
    }

    /**
     * §۶.۳: every field ok is `ok`, some is `partial`, none is `failed`.
     *
     * An empty map is `none` rather than `failed` — nothing was judged, which
     * is not the same as everything having failed. The callers that mean
     * "failed" for an empty map say so themselves, with a reason key.
     *
     * @internal Public for one caller beside this class:
     * {@see MeetingSummaryDecision} re-derives row statuses through the same
     * §۶.۳ rule, so the vocabulary stays one rule rather than two that agree
     * today. Everything else should read `status`, not derive it.
     *
     * @param  array<string, FieldState>  $fields
     */
    public static function deriveStatus(array $fields): string
    {
        if ($fields === []) {
            return self::STATUS_NONE;
        }

        $filled = count(array_filter(
            $fields,
            fn (array $state): bool => ($state['status'] ?? null) === self::FIELD_OK,
        ));

        return $filled === count($fields)
            ? self::STATUS_OK
            : ($filled === 0 ? self::STATUS_FAILED : self::STATUS_PARTIAL);
    }

    /**
     * Pull one field's value out of whatever the model actually sent.
     *
     * The rule lives with the field's own spec, because "what counts as this
     * field" and "what shape does it carry" are one question: a reader that
     * knows `suggested_tags` is a list of pairs but not why is the half of the
     * contract the other half drifts away from. See
     * {@see MeetingSummaryField::read()}.
     *
     * @param  array<string, mixed>|null  $source
     * @return string|null|list<string>|list<array{name: string, slug: string}>
     */
    private static function readValue(?array $source, MeetingSummaryField $field): string|null|array
    {
        return $field->read($source[$field->value] ?? null);
    }

    /**
     * An unrecognised status reads as failed rather than as anything better:
     * every other value would tell a user to trust a row whose shape this
     * code no longer recognises, and regenerating is cheap.
     *
     * `cancelled` is recognised even though nothing stores it — a cancelled
     * run's stamp is cleared rather than written — so a row that somehow
     * carries it is read as what it says instead of being silently rewritten to
     * a failure on the way out.
     */
    private static function readStatus(mixed $status): string
    {
        return in_array($status, [
            self::STATUS_OK,
            self::STATUS_PARTIAL,
            self::STATUS_FAILED,
            self::STATUS_PENDING,
            self::STATUS_NONE,
            self::STATUS_CANCELLED,
        ], true) ? $status : self::STATUS_FAILED;
    }

    /**
     * This summary with some of its parts replaced.
     *
     * Every derived summary goes through here rather than through a second
     * hand-written constructor call, because a property added to this class
     * and forgotten in one of them is a silent data loss that no test of the
     * decision object's five operations would necessarily catch.
     *
     * `array_key_exists`, not `??`, because `pending`, `error` and `startedAt`
     * all take a meaningful null: `??` would make "clear the proposal"
     * unreachable and silently keep the one being cleared.
     *
     * @internal Public for one caller beside this class:
     * {@see MeetingSummaryDecision} reconstitutes through here for exactly
     * the reason below — its derived summaries must go through the same
     * single reconstruction path, or a property added here and forgotten
     * there is the same silent data loss. Everything else should build a
     * summary through a named constructor, not by patching one.
     *
     * @param  array<string, mixed>  $overrides
     */
    public function copy(array $overrides): self
    {
        $read = fn (string $key, mixed $fallback): mixed => array_key_exists($key, $overrides)
            ? $overrides[$key]
            : $fallback;

        return new self(
            status: (string) $read('status', $this->status),
            values: (array) $read('values', $this->values),
            fields: (array) $read('fields', $this->fields),
            provider: $read('provider', $this->provider),
            model: $read('model', $this->model),
            usage: $read('usage', $this->usage),
            error: $read('error', $this->error),
            generatedAt: $read('generatedAt', $this->generatedAt),
            startedAt: $read('startedAt', $this->startedAt),
            pending: $read('pending', $this->pending),
        );
    }

    /** @return array{input_tokens: int, output_tokens: int, total_tokens: int}|null */
    private static function readUsage(mixed $usage): ?array
    {
        if (! is_array($usage)) {
            return null;
        }

        foreach (['input_tokens', 'output_tokens', 'total_tokens'] as $key) {
            if (! is_int($usage[$key] ?? null)) {
                return null;
            }
        }

        return [
            'input_tokens' => $usage['input_tokens'],
            'output_tokens' => $usage['output_tokens'],
            'total_tokens' => $usage['total_tokens'],
        ];
    }
}
