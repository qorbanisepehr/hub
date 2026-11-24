<?php

namespace App\Domains\Employee\Services;

use App\Contracts\Authorization;
use App\Domains\Employee\Models\Employee;
use App\Support\ListFilterSet;
use App\Support\ListQuery;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Request;

/**
 * The one scoping of the employee registry the list AND the export read
 * through (review B7 — the BoardMeetingListQuery pattern, generalized to
 * the three profile banks through ListFilterSet).
 *
 * The controller used to build this scope twice, and the two copies had
 * already drifted apart: index() narrowed by search, gender, employment
 * type and the hire-date window, while the export's private copy applied
 * only the status pair — so an export quietly ignored four filters the
 * list on the same screen was showing. The export's own docblock
 * promised "the same rules as index()"; this class is where that promise
 * becomes one piece of code instead of two that have to agree.
 */
final readonly class EmployeeListQuery
{
    private const SEARCHABLE = [
        'personnel_code',
        'first_name',
        'last_name',
    ];

    private readonly ListFilterSet $filters;

    public function __construct(private Authorization $authorization)
    {
        $this->filters = new ListFilterSet(
            equalities: [
                'status' => 'employment_status',
                'employment_type' => 'employment_type',
                'gender' => 'gender',
            ],
            negations: ['status_not' => 'employment_status'],
            dateColumn: 'hire_date',
            dateParams: ['hire_date_from', 'hire_date_to'],
        );
    }

    /**
     * The employees a list request is asking about, before the sort and
     * pagination the controller owns. The user eager load mirrors the
     * list rows (EmployeeResource reads the role through it); consumers
     * that never touch the relation simply never pay for it.
     */
    public function scoped(Request $request): Builder
    {
        $query = Employee::with(['user.activeRole']);

        $this->authorization->scope($request->user(), 'employee.list', $query);

        ListQuery::search($query, ListQuery::filter($request), self::SEARCHABLE);

        return $this->filters->apply($query, $request);
    }
}
