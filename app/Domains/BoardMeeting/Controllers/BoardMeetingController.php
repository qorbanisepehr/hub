<?php

namespace App\Domains\BoardMeeting\Controllers;

use App\Contracts\BoardMeeting\RegistrySync;
use App\Domains\BoardMeeting\Events\BoardMeetingUpdated;
use App\Domains\BoardMeeting\Models\BoardMeeting;
use App\Domains\BoardMeeting\Requests\BoardMeetingListRequest;
use App\Domains\BoardMeeting\Requests\UpdateBoardMeetingRequest;
use App\Domains\BoardMeeting\Resources\BoardMeetingResource;
use App\Domains\BoardMeeting\Services\BoardMeetingListQuery;
use App\Domains\BoardMeeting\Services\MeetingSummaryApplier;
use App\Domains\BoardMeeting\Value\Attendee;
use App\Support\Audit\AttributeDiff;
use App\Support\ListQuery;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

/**
 * Board meeting list/detail/update. The registry is a read-and-
 * curate surface: the bound source owns the registry columns and a person
 * owns the rest, so this controller reads the former and writes the
 * latter. When a person writes, the audit trail records the exact leaf
 * changes (ADR-008) — the trace that row passed to a human.
 *
 * The export actions this controller used to carry live in their own
 * controllers since the B2 split — {@see BoardMeetingExportController} for
 * the registry-wide table, {@see BoardMeetingSheetController} for one
 * meeting as a document, {@see BoardMeetingBundleController} for archives —
 * so curation and taking a copy away evolve on their own.
 */
class BoardMeetingController
{
    /** Sort whitelist. */
    private const SORTABLE = ['held_on', 'sequence', 'imported_at'];

    public function __construct(
        private readonly BoardMeetingListQuery $listQuery,
        private readonly MeetingSummaryApplier $summaries,
    ) {}

    public function index(BoardMeetingListRequest $request): AnonymousResourceCollection
    {
        $query = $this->scopedQuery($request);

        $query->orderBy(
            ListQuery::sort($request, self::SORTABLE, 'held_on'),
            ListQuery::order($request),
        );

        return BoardMeetingResource::collection(
            $query->paginate(ListQuery::perPage($request, 20, 200)),
        );
    }

    /**
     * The detail read.
     *
     * Before it answers, an in-flight stamp nobody is behind is cleared, so the
     * client's "still generating" state cannot outlive the run it stands for.
     * A write on a read path, deliberately: the alternative is to have the
     * client re-derive the queue's staleness rule, which is the one place such
     * a rule must not live. It is a no-op unless a row is actually stuck, so an
     * ordinary read stays a read.
     */
    public function show(BoardMeeting $meeting): BoardMeetingResource
    {
        $this->summaries->reapAbandonedRun($meeting);

        return new BoardMeetingResource($meeting->load('tags'));
    }

    /**
     * Save a person's edit and — only when something actually changed —
     * record the leaf-key diff as `board-meeting.updated`. The diff is the
     * audit hand-over: the row that just froze against the source.
     */
    public function update(UpdateBoardMeetingRequest $request, BoardMeeting $meeting): BoardMeetingResource
    {
        $old = $this->snapshot($meeting);

        $meeting->update($request->validated());

        $new = $this->snapshot($meeting);
        $changes = AttributeDiff::diff($old, $new);

        if ($changes['old'] !== [] || $changes['new'] !== []) {
            event(new BoardMeetingUpdated(
                $meeting,
                $changes['old'],
                $changes['new'],
            ));
        }

        return new BoardMeetingResource($meeting->load('tags'));
    }

    /**
     * Run the registry sync. Which source is behind the capability is
     * the integration's business, so this endpoint stays a one-liner
     * and works unchanged when a second source is bound.
     */
    public function sync(RegistrySync $sync): JsonResponse
    {
        return response()->json($sync->run());
    }

    /**
     * The query with the exact visibility of index(): the same date
     * window, Jalali year, AND-tag filter, and global search — so the
     * list can never disagree with what it shows.
     */
    private function scopedQuery(BoardMeetingListRequest $request): Builder
    {
        return $this->listQuery->scoped($request);
    }

    /**
     * The human-owned columns as a comparable array. Attendees are read
     * through their cast so the diff compares concept values, not JSON.
     *
     * @return array{title: ?string, minutes: ?string, attendees: list<array{name: string, role: string, is_present: bool}>}
     */
    private function snapshot(BoardMeeting $meeting): array
    {
        return [
            'title' => $meeting->title,
            'minutes' => $meeting->minutes,
            'attendees' => array_map(
                fn (Attendee $attendee) => $attendee->toArray(),
                $meeting->attendees,
            ),
        ];
    }
}
