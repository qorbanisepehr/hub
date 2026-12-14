<?php

namespace App\Domains\Employee\Exports;

use App\Domains\Employee\Models\Employee;
use App\Domains\Employee\Services\EmployeeService;
use App\Support\Exports\Value\DetailColumn;
use App\Support\Exports\Value\DetailSheetSpec;

/**
 * The repeater detail sheets: their specs (derived from the section
 * definitions), their labels (through the shared label chain) and their
 * row hydration from the gathered JSONB payloads.
 *
 * One row per entry, addressed by personnel code and national ID — for
 * xlsx; other formats drop them until M2 defines their flat semantics.
 * Detail columns type through the shared catalog's rule mapping, so a
 * base column and a detail column built from the same rule always carry
 * the same shape.
 */
final class EmployeeDetailSheets
{
    /**
     * Repeater fields exported as their own detail sheets: sheet name →
     * definition. `path` is the rule-path from the section payload root to
     * the rows (`dependents` for a flat repeater, `software_skills.specialized`
     * for a nested one, `histories.*.monthly_breakdown` for a repeater
     * INSIDE another repeater's rows); `fields` are the leaf names under the
     * repeater entry, `special` marks a scalar-value list (no entry objects).
     * A `.*` in the path makes the sheet hierarchical: the parent entry's
     * fields (CARRY_FIELDS) repeat on every child row.
     *
     * @var array<string, array{path?: string, fields?: list<string>, special?: string}>
     */
    private const DETAIL_SHEETS = [
        'dependents' => [
            'fields' => [
                'relationship_type', 'custom_relationship', 'first_name', 'last_name',
                'id_number', 'gender', 'birth_date', 'marriage_date',
            ],
        ],
        'education_records' => [
            'fields' => [
                'degree', 'field', 'orientation', 'institution', 'location',
                'from', 'to', 'thesis_title', 'graduation_date', 'gpa',
            ],
        ],
        'work_experiences' => [
            'fields' => [
                'company', 'location', 'industry', 'position', 'from', 'to',
                'contract_type', 'phone', 'manager_name', 'last_salary', 'leave_reason',
            ],
        ],
        'languages' => [
            'fields' => ['language', 'reading', 'writing', 'speaking', 'comprehension'],
        ],
        'software_specialized' => [
            'path' => 'software_skills.specialized',
            'fields' => ['name', 'level'],
        ],
        'software_general' => [
            'path' => 'software_skills.general',
            'fields' => ['name', 'level'],
        ],
        'certificates' => [
            'fields' => ['title', 'expire_at'],
        ],
        'special_skills' => [
            'special' => 'special_skills',
        ],
        'training_courses' => [
            'fields' => [
                'course_name', 'duration', 'institution', 'held_at',
                'evaluation', 'certificate',
            ],
        ],
        'researches' => [
            'fields' => ['title'],
        ],
        'references' => [
            'fields' => ['full_name', 'relationship', 'workplace_phone'],
        ],
        'job_titles' => [
            'fields' => [
                'insurance_number', 'start_date', 'job_title',
                'workshop_code', 'workshop_name',
            ],
        ],
        'monthly_breakdown' => [
            'path' => 'histories.*.monthly_breakdown',
            'fields' => ['month', 'days', 'wage'],
        ],
        'contracts' => [
            'fields' => ['start_date', 'end_date'],
        ],
        'bank_accounts' => [
            'fields' => ['bank_name', 'account_number', 'card_number', 'shaba_number'],
        ],
        'insurance_dependents' => [
            'fields' => ['first_name', 'last_name', 'relationship', 'note'],
        ],
        'histories' => [
            'fields' => [
                'workshop_code', 'workshop_name', 'job_title', 'start_date',
                'end_date', 'description',
            ],
        ],
    ];

    /**
     * Parent-entry fields repeated on every child row of a hierarchical
     * sheet (path contains `.*`), keyed by the path. Without them a monthly
     * breakdown line could not be attributed to the insurance history (and
     * employee) it belongs to.
     *
     * @var array<string, list<string>>
     */
    private const CARRY_FIELDS = [
        'histories.*.monthly_breakdown' => ['workshop_code', 'workshop_name', 'job_title', 'start_date', 'end_date'],
    ];

    /**
     * Map-shaped JSONB nodes joined onto a detail sheet BY ROW INDEX —
     * unlike repeaters, their rows are keyed by the placement index of the
     * source detail row (`inquiries.education.{index}` mirrors the index
     * of the `education_records` array, per DocumentInquiriesSection).
     *
     * @var array<string, array{section: string, path: string, fields: list<string>}>
     */
    private const DETAIL_JOINS = [
        'education_records' => [
            'section' => 'document_inquiries',
            'path' => 'inquiries.education',
            'fields' => ['status', 'note'],
        ],
    ];

    /** @var list<DetailSheetSpec>|null */
    private ?array $specs = null;

    public function __construct(
        private readonly EmployeeService $sections,
        private readonly EmployeeExportLabels $labels,
        private readonly EmployeeColumnCatalog $catalog,
    ) {}

    /**
     * Repeater detail sheets: parent-addressed by personnel code and
     * national ID, one row per entry, Persian sheet names.
     *
     * @return list<DetailSheetSpec>
     */
    public function detailSheets(): array
    {
        return $this->specs ??= $this->deriveDetailSheets();
    }

    /**
     * Detail rows for one entity, keyed by sheet key in detailSheets() order.
     *
     * @return array<string, list<array<string, string|int|float|bool|null>>>
     */
    public function detailRowsFor(?object $entity): array
    {
        if (! $entity instanceof Employee) {
            return array_fill_keys(array_map(fn (DetailSheetSpec $s) => $s->key, $this->detailSheets()), []);
        }

        $data = $this->sections->gatherAllData($entity);

        // Pre-resolve the indexed join sources: `inquiries.education.{index}`
        // mirrors the placement index of the `education_records` array, so
        // each detail row merges its own inquiry node (status → Persian label
        // via the presenter; note).
        $joins = [];

        foreach (self::DETAIL_JOINS as $sheetKey => $join) {
            $payload = $data[$join['section']] ?? null;
            $joins[$sheetKey] = is_array($payload)
                ? ($this->catalog->readPath($payload, $join['path']) ?? [])
                : [];
        }

        $payload = [];

        foreach ($this->detailSheets() as $spec) {
            $rows = [];
            $jsonbRows = $this->jsonbRowsFor($spec->jsonbPath(), $data);
            $scalarKey = $this->scalarColumnKey($spec);
            $joinNode = self::DETAIL_JOINS[$spec->key] ?? null;

            foreach ($jsonbRows as $rowIndex => $jsonbRow) {
                if ($scalarKey !== null) {
                    // Scalar-value list: each entry IS the value.
                    if (! is_scalar($jsonbRow) && $jsonbRow !== null) {
                        continue;
                    }

                    $rows[] = [$scalarKey => $jsonbRow instanceof \DateTimeInterface
                        ? $jsonbRow->format('Y-m-d')
                        : $jsonbRow,
                    ];

                    continue;
                }

                if (! is_array($jsonbRow)) {
                    continue;
                }

                $row = [];

                foreach ($spec->columns as $column) {
                    $leaf = $this->labels->leafField($column->key);

                    // Joined columns (education inquiries) read from the
                    // mirrored index node — the JSONB array's own index (the
                    // section's `inquiries.education.{index}` mirrors the
                    // placement index of the education records array).
                    if ($joinNode !== null && str_starts_with($column->key, $joinNode['section'].'.')) {
                        $indexNode = $joins[$spec->key][$rowIndex] ?? null;
                        $value = is_array($indexNode) ? ($indexNode[$leaf] ?? null) : null;
                    } else {
                        $value = $jsonbRow[$leaf] ?? null;
                    }

                    if ($value instanceof \DateTimeInterface) {
                        $value = $value->format('Y-m-d');
                    }

                    $row[$column->key] = $value;
                }

                $rows[] = $row;
            }

            $payload[$spec->key] = $rows;
        }

        return $payload;
    }

    /**
     * The single column key of a scalar-value list sheet (`….*` with no
     * field suffix), or null when the sheet has object rows.
     */
    private function scalarColumnKey(DetailSheetSpec $spec): ?string
    {
        if (count($spec->columns) !== 1) {
            return null;
        }

        $key = $spec->columns[0]->key;

        return str_ends_with($key, '.*') ? $key : null;
    }

    /**
     * Derive the detail-sheet specs from the registered sections: each
     * configured sheet's declared fields are matched against the owning
     * section's structural rules (`{$path}.*.{$field}`, or `{$path}.*` for
     * scalar lists), in rule order — the sections' own order, which is the
     * form order users know.
     *
     * @return list<DetailSheetSpec>
     */
    private function deriveDetailSheets(): array
    {
        $rulesBySection = [];

        foreach ($this->sections->sections() as $sectionKey => $section) {
            foreach ($section->structuralRules() as $field => $rule) {
                $rulesBySection[$sectionKey][$field] = is_string($rule)
                    ? $rule
                    : implode('|', array_filter($rule, 'is_string'));
            }
        }

        // The parent anchors head every sheet — the SAME list the base row
        // carries and the catalog leads with (EmployeeColumnCatalog::PARENT_ROW_KEYS),
        // so the three surfaces can never drift apart.
        $parentKeys = $this->catalog->parentRowKeys();
        $parentLabels = [];

        foreach ($parentKeys as $parentKey) {
            [$sectionKey, $field] = explode('.', $parentKey, 2);
            $parentLabels[$parentKey] = $this->labels->labelFor($sectionKey, $field);
        }

        $specs = [];

        foreach (self::DETAIL_SHEETS as $name => $definition) {
            $path = $definition['path'] ?? $definition['special'] ?? $name;
            $sectionKey = $this->sectionOwningRepeater($path, array_keys($rulesBySection));

            if ($sectionKey === null) {
                continue;
            }

            $columns = [];

            // Hierarchical sheet (path contains `.*`): the parent entry's
            // carry fields lead the sheet, so every child line names the
            // parent it belongs to (e.g. the workshop of the insurance
            // history a monthly row belongs to). Their keys are the parent
            // rule paths — machine-stable like every other column.
            foreach (self::CARRY_FIELDS[$path] ?? [] as $carryField) {
                $parentPath = (string) strstr($path, '.*', true);
                $rule = $rulesBySection[$sectionKey]["{$parentPath}.{$carryField}"] ?? '';
                $dotted = "{$sectionKey}.{$parentPath}.*.{$carryField}";

                $columns[] = new DetailColumn(
                    key: $dotted,
                    column: $this->labels->detailLabelFor($dotted),
                    type: $this->catalog->typeFor($rule),
                    presentation: $this->catalog->presentationFor($rule),
                );
            }

            foreach ($definition['fields'] ?? [] as $field) {
                $rule = $rulesBySection[$sectionKey]["{$path}.{$field}"] ?? '';
                // Same shape as the section's own structural rules
                // (dependents.*.field), prefixed by the section key — the
                // machine-stable path M2's import mapping reads.
                $dotted = "{$sectionKey}.{$path}.*.{$field}";

                $columns[] = new DetailColumn(
                    key: $dotted,
                    column: $this->labels->detailLabelFor($dotted),
                    type: $this->catalog->typeFor($rule),
                    presentation: $this->catalog->presentationFor($rule),
                );
            }

            if (isset($definition['special'])) {
                // A scalar-value list (`skills.special_skills.*` → string):
                // one column, each row the bare value.
                $rule = $rulesBySection[$sectionKey]["{$path}.*"] ?? '';
                $dotted = "{$sectionKey}.{$path}.*";

                $columns[] = new DetailColumn(
                    key: $dotted,
                    column: $this->labels->detailLabelFor($dotted),
                    type: $this->catalog->typeFor($rule),
                    presentation: $this->catalog->presentationFor($rule),
                );
            }

            // Indexed joins (e.g. education inquiries mirrored by row index):
            // their columns trail the sheet's own, keyed by the full rule
            // path the option-label resolver reads.
            foreach (self::DETAIL_JOINS[$name]['fields'] ?? [] as $joinField) {
                $join = self::DETAIL_JOINS[$name];
                $dotted = "{$join['section']}.{$join['path']}.*.{$joinField}";
                $rule = $rulesBySection[$join['section']]["{$join['path']}.*.{$joinField}"] ?? '';

                $columns[] = new DetailColumn(
                    key: $dotted,
                    column: $this->labels->detailLabelFor($dotted),
                    type: $this->catalog->typeFor($rule),
                    presentation: $this->catalog->presentationFor($rule),
                );
            }

            $specs[] = new DetailSheetSpec(
                key: $name,
                label: $this->labels->sheetLabelFor($name),
                columns: $columns,
                parentKeys: $parentKeys,
                // FULL machine path from the gatherAllData root (section key
                // first) — the same prefix the sheet's column keys carry, so
                // the row walker and M2's import mapping read one shape.
                path: "{$sectionKey}.{$path}",
                parentLabels: $parentLabels,
                countLabel: $this->labels->countLabelFor($name),
            );
        }

        return $specs;
    }

    /**
     * The section whose structural rules declare `{$path}.{$anything}` (or
     * `{$path}.*` for scalar lists).
     *
     * @param  list<string>  $sectionKeys
     */
    private function sectionOwningRepeater(string $path, array $sectionKeys): ?string
    {
        foreach ($sectionKeys as $sectionKey) {
            foreach (array_keys($this->sections->sections()[$sectionKey]->structuralRules()) as $field) {
                if (str_starts_with($field, "{$path}.*")) {
                    return $sectionKey;
                }
            }
        }

        return null;
    }

    /**
     * JSONB rows for one sheet: `gatherAllData` nests each section's payload
     * under its section key, then the path walks down. A `.*` in the path
     * marks a repeater INSIDE another repeater's rows
     * (`histories.*.monthly_breakdown`): the walk descends the parent list
     * and concatenates each parent entry's child rows — with the parent
     * entry's carry fields merged onto every child row so the sheet can
     * attribute each line to its parent (e.g. the workshop of the history a
     * month belongs to).
     *
     * @param  array<string, mixed>  $data
     * @return list<array<string, mixed>>
     */
    private function jsonbRowsFor(string $path, array $data): array
    {
        $segments = explode('.', $path);
        $sectionKey = array_shift($segments);
        $sectionPayload = $data[$sectionKey] ?? null;

        if (! is_array($sectionPayload)) {
            return [];
        }

        // Flat path (possibly nested, e.g. software_skills.specialized):
        // descend segments as plain keys.
        if (! str_contains($path, '.*')) {
            $rows = $sectionPayload;

            foreach ($segments as $segment) {
                if (! is_array($rows)) {
                    return [];
                }

                $rows = $rows[$segment] ?? null;
            }

            // Values pass through unfiltered: object-row sheets guard for
            // arrays and scalar-list sheets for scalars in detailRowsFor.
            return is_array($rows) ? array_values($rows) : [];
        }

        // Hierarchical path: walk to the parent repeater list (`*`), then
        // the child list is the last segment inside each parent entry.
        $starAt = array_search('*', $segments, true);
        $parents = $sectionPayload;

        foreach (array_slice($segments, 0, (int) $starAt) as $segment) {
            if (! is_array($parents)) {
                return [];
            }

            $parents = $parents[$segment] ?? null;
        }

        $leafSegment = (string) end($segments);
        // CARRY_FIELDS is keyed by the section-relative path.
        $carryFields = self::CARRY_FIELDS[implode('.', $segments)] ?? [];
        $rows = [];

        foreach (is_array($parents) ? array_values($parents) : [] as $parent) {
            if (! is_array($parent)) {
                continue;
            }

            $children = $parent[$leafSegment] ?? null;

            if (! is_array($children)) {
                continue;
            }

            foreach (array_values($children) as $child) {
                if (! is_array($child)) {
                    continue;
                }

                $merged = $child;

                foreach ($carryFields as $carryField) {
                    $merged[$carryField] = $parent[$carryField] ?? null;
                }

                $rows[] = $merged;
            }
        }

        return $rows;
    }
}
