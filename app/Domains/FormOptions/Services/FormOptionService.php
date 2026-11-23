<?php

namespace App\Domains\FormOptions\Services;

use App\Domains\FormOptions\Events\FormOptionCreated;
use App\Domains\FormOptions\Events\FormOptionDeleted;
use App\Domains\FormOptions\Events\FormOptionUpdated;
use App\Domains\FormOptions\Models\FormOption;
use App\Support\PersianText;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;

class FormOptionService
{
    /**
     * Location groups (province → city). They live in the same table but are
     * excluded from aggregate listings and fetched per parent via the
     * parent_value filter. Deeper levels (county, district, …) can be added
     * back by extending the value paths and this list.
     */
    public const LOCATION_GROUPS = [
        'province',
        'city',
    ];

    /**
     * Location hierarchy invariant (v6 §46–47): a child location's parent_value
     * must reference an active option of the mapped parent group. Enforced by
     * the admin Form Requests via {@see parentGroupFor()}.
     */
    private const LOCATION_PARENT_GROUPS = [
        'city' => 'province',
    ];

    private const CACHE_TTL = 3600;

    /**
     * Tables and their section JSON columns that persist form-option values.
     * Scanned before a hard delete so in-use options are never removed.
     */
    private const REFERENCE_COLUMNS = [
        'employees' => [
            'section_personal', 'section_contact_address', 'section_education',
            'section_work_experience', 'section_skills', 'section_training',
            'section_additional_info', 'section_social_insurance',
        ],
        'cvs' => [
            'section_personal', 'section_contact_address', 'section_education',
            'section_work_experience', 'section_skills', 'section_training',
            'section_additional_info',
        ],
        'questionnaires' => [
            'section_personal', 'section_contact_address', 'section_education',
            'section_work_experience', 'section_skills', 'section_training',
            'section_additional_info', 'section_job_request',
        ],
    ];

    private function optionsCacheKey(string $group): string
    {
        return "form_options:{$group}:options";
    }

    public function isLocationGroup(string $group): bool
    {
        return in_array($group, self::LOCATION_GROUPS, true);
    }

    /**
     * The parent group a location group must reference, if any.
     */
    public function parentGroupFor(string $group): ?string
    {
        return self::LOCATION_PARENT_GROUPS[$group] ?? null;
    }

    private function groupsCacheKey(): string
    {
        return 'form_options:groups';
    }

    /**
     * All groups that currently have at least one active option.
     *
     * @return string[]
     */
    public function getGroups(): array
    {
        return Cache::remember($this->groupsCacheKey(), self::CACHE_TTL, function (): array {
            return FormOption::query()
                ->active()
                ->distinct()
                ->orderBy('group')
                ->pluck('group')
                ->values()
                ->all();
        });
    }

    /**
     * Admin: every stored group — location groups included — with its total
     * row count and display label. Unlike {@see getGroups()} this counts
     * inactive options too, because the management table shows them.
     *
     * @return array<int, array{group: string, label: ?string, count: int}>
     */
    public function getAdminGroups(): array
    {
        return FormOption::query()
            ->select('group')
            ->selectRaw('count(*) as options_count')
            ->selectRaw('max(group_label) as group_label')
            ->groupBy('group')
            ->orderBy('group')
            ->get()
            ->map(fn (FormOption $row): array => [
                'group' => $row->group,
                'label' => $row->group_label,
                'count' => (int) $row->options_count,
            ])
            ->all();
    }

    /**
     * Flat, active, ordered options of a group.
     *
     * When a parent value is given, only the options linked to it are returned
     * (used for cascading location selects). When a search term is given, only
     * options whose label or value contains it are returned, capped by the
     * limit. Both filtered variants are not cached so every parent/child
     * change and search is always reflected.
     *
     * @return array<int, array{value: string, label: string, parent_value: ?string, group_label: ?string, en_name: ?string}>
     */
    public function getOptions(string $group, ?string $parentValue = null, ?string $search = null, ?int $limit = null): array
    {
        if ($parentValue !== null || $search !== null || $limit !== null) {
            return $this->queryOptions($group, $parentValue, $search, $limit);
        }

        return Cache::remember($this->optionsCacheKey($group), self::CACHE_TTL, fn (): array => $this->queryOptions($group));
    }

    /**
     * @return array<int, array{value: string, label: string, parent_value: ?string, group_label: ?string, en_name: ?string}>
     */
    private function queryOptions(string $group, ?string $parentValue = null, ?string $search = null, ?int $limit = null): array
    {
        $query = FormOption::query()
            ->ofGroup($group)
            ->active();

        if ($parentValue !== null) {
            $query->where('parent_value', $parentValue);
        }

        if ($search !== null && $search !== '') {
            // User input is matched literally: LIKE wildcards in the term are
            // escaped so «50%» finds «50% تخفیف», not half the table. English
            // option values are lower-case slugs, so the match is folded on
            // both sides to stay case-insensitive («Mashhad» finds «mashhad»).
            $needle = str_replace(
                ['\\', '%', '_'],
                ['\\\\', '\\%', '\\_'],
                $search,
            );

            $query->where(function (Builder $query) use ($needle): void {
                $query->whereRaw("lower(label) like lower(?) escape '\\'", ["%{$needle}%"])
                    ->orWhereRaw("lower(value) like lower(?) escape '\\'", ["%{$needle}%"]);
            });
        }

        if ($limit !== null) {
            $query->limit($limit);
        }

        return $query->ordered()
            ->get(['value', 'label', 'parent_value', 'group_label', 'meta'])
            ->map(fn (FormOption $option): array => [
                'value' => $option->value,
                'label' => $option->label,
                'parent_value' => $option->parent_value,
                'group_label' => $option->group_label,
                'en_name' => $option->meta['en_name'] ?? null,
            ])
            ->all();
    }

    /**
     * Whether the given value is an active option of the group.
     */
    public function isValid(string $group, string $value): bool
    {
        return FormOption::query()
            ->ofGroup($group)
            ->where('value', $value)
            ->active()
            ->exists();
    }

    /**
     * Human label → stored value key for one option group (e.g.
     * «مرد» → `male`), case-insensitive on the label. Used by import
     * flows that receive Persian display words instead of the stable
     * value keys the form submits. Unknown labels return null so the
     * caller can fall back to treating the input as a value already.
     */
    public function labelToValue(string $group, string $label): ?string
    {
        $options = Cache::remember(
            $this->optionsCacheKey($group),
            self::CACHE_TTL,
            fn (): array => $this->queryOptions($group),
        );

        foreach ($options as $option) {
            if (PersianText::fold($option['label']) === PersianText::fold($label)) {
                return $option['value'];
            }
        }

        return null;
    }

    /**
     * Resolve stored values (active or not) back to their option rows so saved
     * records can still display the Persian label of an option that was
     * deactivated after the record was written. Unknown values are omitted.
     *
     * @param  string[]  $values
     * @return array<int, array{value: string, label: string, parent_value: ?string, group_label: ?string, en_name: ?string}>
     */
    public function resolveValues(string $group, array $values): array
    {
        if ($values === []) {
            return [];
        }

        return FormOption::query()
            ->ofGroup($group)
            ->whereIn('value', $values)
            ->ordered()
            ->get(['value', 'label', 'parent_value', 'group_label', 'meta'])
            ->map(fn (FormOption $option): array => [
                'value' => $option->value,
                'label' => $option->label,
                'parent_value' => $option->parent_value,
                'group_label' => $option->group_label,
                'en_name' => $option->meta['en_name'] ?? null,
            ])
            ->all();
    }

    /**
     * Whether the combined place value string matches an active city option.
     *
     * Form sections now persist the city option's own value (e.g.
     * «123-1230001001576») as the birth_place / place field. This method looks
     * up the city by its full value and verifies its parent province is active.
     */
    public function isValidCityPlaceSlug(string $combined): bool
    {
        if (! is_string($combined) || $combined === '') {
            return false;
        }

        $cityOption = FormOption::query()
            ->ofGroup('city')
            ->where('value', $combined)
            ->active()
            ->first();

        return $cityOption !== null
            && $this->isValid('province', $cityOption->parent_value);
    }

    /**
     * Whether every given value is an active option of the group. Repeated
     * values are the caller's business — a duplicated but valid value must
     * not fail the check — so the comparison runs against the distinct
     * value list, not the raw array length.
     *
     * @param  list<string>  $values
     */
    public function areValid(string $group, array $values): bool
    {
        if (empty($values)) {
            return true;
        }

        $distinctValues = array_values(array_unique($values));

        $validCount = FormOption::query()
            ->ofGroup($group)
            ->whereIn('value', $distinctValues)
            ->active()
            ->count();

        return $validCount === count($distinctValues);
    }

    public function create(array $data): FormOption
    {
        $option = FormOption::create($data);
        $this->flush($option->group);

        event(new FormOptionCreated($option));

        return $option->fresh();
    }

    public function update(FormOption $option, array $data): FormOption
    {
        $oldGroup = $option->group;
        $old = $option->only(['group', 'value', 'label', 'parent_value', 'group_label', 'sort_order', 'is_active']);

        $option->update($data);

        $this->flush($oldGroup);
        $this->flush($option->group);

        event(new FormOptionUpdated(
            $option,
            $old,
            $option->only(['group', 'value', 'label', 'parent_value', 'group_label', 'sort_order', 'is_active']),
        ));

        return $option->fresh();
    }

    public function delete(FormOption $option): void
    {
        $group = $option->group;
        $id = $option->getKey();
        $value = (string) $option->value;

        $option->delete();

        $this->flush($group);

        event(new FormOptionDeleted($group, $id, $value));
    }

    /**
     * Whether any employee, CV, or questionnaire section JSON stores this
     * option's value (soft-deleted rows included — they can be restored).
     *
     * Matches the value as a quoted JSON token anywhere inside the section
     * documents, using only portable SQL so it runs on every supported
     * engine. Slight over-matching (e.g. a key named exactly like the value)
     * errs on the safe side: the option is kept.
     */
    public function isReferenced(FormOption $option): bool
    {
        $needle = str_replace(
            ['\\', '%', '_'],
            ['\\\\', '\\%', '\\_'],
            '"'.$option->value.'"',
        );

        foreach (self::REFERENCE_COLUMNS as $table => $columns) {
            foreach ($columns as $column) {
                $exists = DB::table($table)
                    ->whereRaw("cast({$column} as text) like ? escape '\\'", ["%{$needle}%"])
                    ->exists();

                if ($exists) {
                    return true;
                }
            }
        }

        return false;
    }

    public function toggleActive(FormOption $option): FormOption
    {
        $old = $option->only(['group', 'value', 'label', 'is_active']);

        $option->update(['is_active' => ! $option->is_active]);

        $this->flush($option->group);

        event(new FormOptionUpdated(
            $option,
            $old,
            $option->only(['group', 'value', 'label', 'is_active']),
        ));

        return $option->fresh();
    }

    public function flush(string $group): void
    {
        Cache::forget($this->optionsCacheKey($group));
        Cache::forget($this->groupsCacheKey());
    }
}
