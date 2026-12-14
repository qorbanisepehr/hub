<?php

namespace App\Domains\Employee\Exports;

use App\Domains\Employee\Services\EmployeeService;
use App\Support\Exports\Value\ExportColumn;
use App\Support\Exports\Value\ExportColumnType;
use App\Support\Exports\Value\ExportRequest;
use App\Support\Exports\Value\ValuePresentation;
use App\Support\Exports\ValuePresenter;

/**
 * The base sheet's column catalog, its cell reading and its rule-to-shape
 * mapping — the employee export's single source for "what a structural
 * rule exports as".
 *
 * Column derivation comes from the section definitions themselves — the
 * same single source the forms are built from — so a new section field
 * appears in the export automatically. Structural rules are the one shape
 * every section shares (map-shaped, list-shaped and config-driven sections
 * alike), so they — not fields() — are the derivation source; scalar rules
 * at the top level become base-sheet columns, repeater fields wait for the
 * detail-sheet derivation (EmployeeDetailSheets).
 *
 * The anchor keys (PARENT_ROW_KEYS) are one list serving three roles that
 * used to be three separately-hardcoded copies: they lead the catalog (the
 * import template opens with «کد پرسنلی» and «کد ملی»), they ride every
 * base row so detail lines stay addressable even when the user deselected
 * them, and they head every detail sheet as its parent keys.
 */
final class EmployeeColumnCatalog
{
    /**
     * The upsert/join anchor keys — the two columns the import pipeline
     * addresses a row's employee by, and the parent keys every detail sheet
     * carries. One list because one concept: the employee's coordinates.
     *
     * @var list<string>
     */
    public const PARENT_ROW_KEYS = [
        'employment.personnel_code',
        'personal_info.id_number',
    ];

    /** @var list<ExportColumn>|null */
    private ?array $columns = null;

    public function __construct(
        private readonly EmployeeService $sections,
        private readonly EmployeeExportLabels $labels,
    ) {}

    /**
     * Full column catalog — the two upsert anchors first, then section-
     * definition order.
     *
     * @return list<ExportColumn>
     */
    public function columns(): array
    {
        return $this->columns ??= $this->deriveColumns();
    }

    /**
     * The catalog filtered by a field selection: empty selection resolves
     * to the full catalog; a non-empty one keeps known keys only, emitted
     * in catalog order.
     */
    public function columnsFor(ExportRequest $request): array
    {
        if ($request->fields === []) {
            return $this->columns();
        }

        $known = [];

        foreach ($this->columns() as $column) {
            $known[$column->key] = $column;
        }

        return array_values(array_filter(
            array_map(fn (string $key) => $known[$key] ?? null, $request->fields),
        ));
    }

    /**
     * The parent anchor keys — carried on every base row regardless of the
     * user's field selection, so the detail writer can address each row's
     * employee even when the anchors were deselected.
     *
     * @return list<string>
     */
    public function parentRowKeys(): array
    {
        return self::PARENT_ROW_KEYS;
    }

    /**
     * One cell from the gathered data: `section.leaf` reads the top-level
     * key, deeper paths (`section.map.leaf`, possibly through repeater
     * indexes) walk with readPath.
     *
     * @param  array<string, mixed>  $data
     */
    public function cellValueFor(array $data, string $key): string|int|float|bool|null
    {
        [$sectionKey, $rest] = explode('.', $key, 2);
        $payload = $data[$sectionKey] ?? null;

        if (! is_array($payload)) {
            return null;
        }

        $value = str_contains($rest, '.')
            ? $this->readPath($payload, $rest)
            : ($payload[$rest] ?? null);

        // Real date columns arrive as Carbon; every format gets the plain
        // Y-m-d string (stable for Excel round-trip and M2 import mapping).
        if ($value instanceof \DateTimeInterface) {
            $value = $value->format('Y-m-d');
        }

        return is_scalar($value) || $value === null ? $value : null;
    }

    /**
     * Dot-path read inside one section payload (`military_status.status`,
     * `inquiries.criminal_record.status`) — shared by the base-sheet cell
     * reader and the detail sheets' join resolution.
     *
     * @param  array<string, mixed>  $payload
     */
    public function readPath(array $payload, string $path): mixed
    {
        $current = $payload;

        foreach (explode('.', $path) as $segment) {
            if (! is_array($current) || ! array_key_exists($segment, $current)) {
                return null;
            }

            $current = $current[$segment];
        }

        return $current;
    }

    /**
     * The ExportColumnType a structural rule's type words produce — one
     * mapping for the base columns and the detail columns alike.
     */
    public function typeFor(string $rule): ExportColumnType
    {
        if (preg_match('/(^|\|)date($|\|)/', $rule) === 1) {
            return ExportColumnType::Date;
        }

        if (str_contains($rule, 'boolean')) {
            return ExportColumnType::Boolean;
        }

        if (str_contains($rule, 'integer') || str_contains($rule, 'numeric')) {
            return ExportColumnType::Number;
        }

        return ExportColumnType::Text;
    }

    /**
     * The ValuePresentation a structural rule's type words produce.
     */
    public function presentationFor(string $rule): ValuePresentation
    {
        if (preg_match('/(^|\|)date($|\|)/', $rule) === 1) {
            return ValuePresentation::Date;
        }

        if (str_contains($rule, 'boolean')) {
            return ValuePresentation::Boolean;
        }

        if (str_contains($rule, 'integer') || str_contains($rule, 'numeric')) {
            return ValuePresentation::Number;
        }

        return ValuePresentation::Raw;
    }

    /**
     * Derive the base catalog from the registered section definitions.
     *
     * Rules come in string form ('nullable|date') and array form
     * (['nullable', new FormOptionValue('gender')]); the scalar type words
     * are always plain strings, so flatten the array form by keeping its
     * string members only. Dotted non-array rules (military_status.status,
     * address.province, inquiries.criminal_record.status, …) are sub-map
     * nodes: each leaf becomes its own base column so the catalog covers
     * the full section shape. Repeater entries (`.*`) stay on their detail
     * sheets.
     *
     * @return list<ExportColumn>
     */
    private function deriveColumns(): array
    {
        $derived = [];

        foreach ($this->sections->sections() as $sectionKey => $section) {
            foreach ($section->structuralRules() as $field => $rule) {
                $rule = is_string($rule)
                    ? $rule
                    : implode('|', array_filter($rule, 'is_string'));

                if ($rule === '' || str_contains($rule, 'array') || str_contains($field, '.*')) {
                    continue;
                }

                $key = "{$sectionKey}.{$field}";
                $type = $this->typeFor($rule);
                $derived[] = new ExportColumn(
                    key: $key,
                    faLabel: $this->labels->labelFor($sectionKey, $field),
                    column: $key,
                    type: $type,
                    presentation: $this->presentationFor($rule),
                    bothSibling: $this->bothSiblingFor($key, $type),
                );
            }
        }

        // The upsert anchors open the sheet; their section-order slots
        // disappear so no key is duplicated.
        $leading = [];

        foreach (self::PARENT_ROW_KEYS as $leadingKey) {
            foreach ($derived as $i => $column) {
                if ($column->key === $leadingKey) {
                    $leading[] = $column;
                    unset($derived[$i]);

                    break;
                }
            }
        }

        return [...$leading, ...array_values($derived)];
    }

    /**
     * The both-calendars Jalali sibling for one Date column: header from
     * the same translation source (label + suffix), same presentation.
     */
    private function bothSiblingFor(string $key, ExportColumnType $type): ?ExportColumn
    {
        if ($type !== ExportColumnType::Date) {
            return null;
        }

        [$sectionKey, $field] = explode('.', $key, 2);

        return new ExportColumn(
            key: $key.ValuePresenter::JALALI_SUFFIX,
            faLabel: $this->labels->jLabel($this->labels->labelFor($sectionKey, $field)),
            column: $key.ValuePresenter::JALALI_SUFFIX,
            type: ExportColumnType::Text,
            presentation: ValuePresentation::Raw,
        );
    }
}
