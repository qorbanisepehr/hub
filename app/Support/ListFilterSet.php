<?php

namespace App\Support;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Request;

/**
 * The one declarative filter chain behind the profile-bank lists.
 *
 * The CV bank, questionnaire and employee lists carried the same chain
 * inline — a status pair, a handful of option equalities, the verified-at
 * presence flags, a boolean column or two and a date window — with only
 * the column names differing (review B7). Each copy drifted on its own:
 * the employee one, for instance, had already stopped agreeing with the
 * export's narrower second copy of itself.
 *
 * A set declares the param-to-column mapping once; apply() is the chain.
 * The param-presence semantics are the historical contract, kept exactly:
 *
 * - equalities and negations use `filled` — an empty value never filters;
 * - booleans and presence flags use `has` — the param's presence is the
 *   signal and the value is read as a boolean, so `?email_verified=0`
 *   filters for the unverified, it does not vanish;
 * - the date window uses `filled`, and malformed dates raise the same
 *   422 ListQuery::validateDateFilters has always raised.
 *
 * Sort and pagination are presentation and stay with the controller; the
 * escaped LIKE search is a one-liner the domain list query keeps beside
 * its searchable columns (see BoardMeetingListQuery for the shape).
 */
final readonly class ListFilterSet
{
    /**
     * @param  array<string, string>  $equalities  request param => column, `where(column, =, value)`
     * @param  array<string, string>  $negations  request param => column, `where(column, !=, value)`
     * @param  array<string, string>  $presenceFlags  request param => timestamp column, notNull/null by the param's boolean
     * @param  array<string, string>  $booleans  request param => boolean column, the param's boolean is the comparison value
     * @param  string  $dateColumn  the column both date params window
     * @param  array{0: string, 1: string}  $dateParams  [from param, to param]
     */
    public function __construct(
        public readonly array $equalities = [],
        public readonly array $negations = [],
        public readonly array $presenceFlags = [],
        public readonly array $booleans = [],
        public readonly string $dateColumn = 'created_at',
        public readonly array $dateParams = ['date_from', 'date_to'],
    ) {}

    /**
     * Append the chain to a query. AND-composed, order-of-application
     * irrelevant; returns the builder for fluency.
     */
    public function apply(Builder $query, Request $request): Builder
    {
        ListQuery::validateDateFilters($request, $this->dateParams);

        foreach ($this->equalities as $param => $column) {
            if ($request->filled($param)) {
                $query->where($column, $request->input($param));
            }
        }

        foreach ($this->negations as $param => $column) {
            if ($request->filled($param)) {
                $query->where($column, '!=', $request->input($param));
            }
        }

        foreach ($this->booleans as $param => $column) {
            if ($request->has($param)) {
                $query->where($column, filter_var($request->input($param), FILTER_VALIDATE_BOOLEAN));
            }
        }

        foreach ($this->presenceFlags as $param => $column) {
            if (! $request->has($param)) {
                continue;
            }

            if (filter_var($request->input($param), FILTER_VALIDATE_BOOLEAN)) {
                $query->whereNotNull($column);
            } else {
                $query->whereNull($column);
            }
        }

        [$fromParam, $toParam] = $this->dateParams;

        if ($request->filled($fromParam)) {
            $query->where($this->dateColumn, '>=', $request->input($fromParam));
        }

        if ($request->filled($toParam)) {
            $query->where($this->dateColumn, '<=', $request->input($toParam));
        }

        return $query;
    }
}
