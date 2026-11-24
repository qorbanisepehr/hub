<?php

namespace App\Domains\Questionnaire\Services;

use App\Contracts\Authorization;
use App\Domains\Questionnaire\Models\Questionnaire;
use App\Support\ListFilterSet;
use App\Support\ListQuery;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Request;

/**
 * The one scoping of the management questionnaire list (review B7 — the
 * BoardMeetingListQuery pattern, generalized to the three profile banks
 * through ListFilterSet).
 *
 * Every status surfaces by default — the management list deliberately
 * has no base status filter; the status pair narrows on demand. The
 * option equalities (gender, marital status, employment type), the
 * currently-employed boolean and the verified-at presence flags are the
 * chain the old controller carried inline; here it is declared once,
 * beside the searchable columns, so any future consumer of the scope
 * sees the same rows the list does.
 */
final readonly class QuestionnaireListQuery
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
            equalities: [
                'status' => 'status',
                'gender' => 'gender',
                'marital_status' => 'marital_status',
                'employment_type' => 'employment_type',
            ],
            negations: ['status_not' => 'status'],
            presenceFlags: [
                'mobile_verified' => 'mobile_verified_at',
                'email_verified' => 'email_verified_at',
            ],
            booleans: ['currently_employed' => 'currently_employed'],
        );
    }

    /**
     * The questionnaires a list request is asking about, before the sort
     * and pagination the controller owns.
     */
    public function scoped(Request $request): Builder
    {
        $query = Questionnaire::query();

        $this->authorization->scope($request->user(), 'questionnaire.view', $query);

        ListQuery::search($query, ListQuery::filter($request), self::SEARCHABLE);

        return $this->filters->apply($query, $request);
    }
}
