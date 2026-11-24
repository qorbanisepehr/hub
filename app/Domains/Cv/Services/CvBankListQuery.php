<?php

namespace App\Domains\Cv\Services;

use App\Contracts\Authorization;
use App\Domains\Cv\Models\Cv;
use App\Support\ListFilterSet;
use App\Support\ListQuery;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Request;

/**
 * The one scoping of the CV bank list (review B7 — the
 * BoardMeetingListQuery pattern, generalized to the three profile banks
 * through ListFilterSet).
 *
 * Every status surfaces by default — there is no base status filter, so
 * the bank table shows pending and approved alike; the status pair
 * narrows on demand. The eager loads are what CvResource's rows read
 * (usages, the reviewer and their role), kept here so any future
 * consumer of the scope — an export, a bulk action — sees the same rows
 * the list does instead of rebuilding the scope from memory.
 */
final readonly class CvBankListQuery
{
    private const SEARCHABLE = [
        'first_name',
        'last_name',
        'email',
        'mobile',
    ];

    private readonly ListFilterSet $filters;

    public function __construct(private Authorization $authorization)
    {
        $this->filters = new ListFilterSet(
            equalities: ['status' => 'status'],
            negations: ['status_not' => 'status'],
            presenceFlags: [
                'mobile_verified' => 'mobile_verified_at',
                'email_verified' => 'email_verified_at',
            ],
        );
    }

    /**
     * The bank records a list request is asking about, before the sort
     * and pagination the controller owns.
     */
    public function scoped(Request $request): Builder
    {
        $query = Cv::query()
            ->with('documentUsages.document')
            ->with('reviewer.employee')
            ->with('reviewer.activeRole');

        $this->authorization->scope($request->user(), 'cv.view', $query);

        ListQuery::search($query, ListQuery::filter($request), self::SEARCHABLE);

        return $this->filters->apply($query, $request);
    }
}
