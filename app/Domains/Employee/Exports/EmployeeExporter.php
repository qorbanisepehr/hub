<?php

namespace App\Domains\Employee\Exports;

use App\Domains\Employee\Models\Employee;
use App\Domains\Employee\Services\EmployeeService;
use App\Domains\FormOptions\Services\FormOptionService;
use App\Support\Exports\Contract\ProvidesDetailSheets;
use App\Support\Exports\Contract\ProvidesDocumentTitle;
use App\Support\Exports\Contract\ProvidesOptionLabels;
use App\Support\Exports\Contract\TabularExporter;
use App\Support\Exports\Contract\TemplateMetaProvider;
use App\Support\Exports\Value\DetailSheetSpec;
use App\Support\Exports\Value\ExportColumn;
use App\Support\Exports\Value\ExportOptions;
use App\Support\Exports\Value\ExportRequest;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\LazyCollection;

/**
 * Tabular export of employee profiles — the facade the export pipeline
 * talks to. The derivation itself lives on three collaborators, split
 * along the three things the old 997-line exporter did at once:
 *
 * - EmployeeColumnCatalog: the base-sheet columns, their cell reading and
 *   the rule-to-shape mapping (also the parent anchor keys' one home).
 * - EmployeeDetailSheets: the repeater detail sheets, their specs and row
 *   hydration (see the M2 contract notes below).
 * - EmployeeExportLabels: every Persian header and option label, and the
 *   option-group registry the import normalizer shares.
 *
 * What stays here is the pipeline contract: the streaming rows with the
 * current-entity lockstep the xlsx detail writer depends on, and the
 * facade methods each contract asks for.
 *
 * Derivation details (the contract with M2's import pipeline):
 * - The header of every column is its dotted section key (e.g.
 *   `personal_info.gender`), machine-stable; the Persian label travels in
 *   the fields endpoint payload and the xlsx `_meta` template sheet.
 * - Top-level scalar fields are base-sheet columns; repeater fields go to
 *   their own detail sheets (ProvidesDetailSheets) — one row per entry,
 *   addressed by personnel code and national ID — for xlsx; other formats
 *   drop them until M2 defines their flat semantics.
 * - An empty field selection resolves to the full catalog; a non-empty one
 *   is filtered to known keys and emitted in catalog order.
 *
 * The query passed to the constructor MUST already be authorization-scoped
 * by the caller (same pattern as RoleChartExporter): the exporter never
 * sees the HTTP request or the authenticated user.
 */
final class EmployeeExporter implements ProvidesDetailSheets, ProvidesDocumentTitle, ProvidesOptionLabels, TabularExporter, TemplateMetaProvider
{
    /**
     * Bumped whenever the column catalog changes shape in a way the import
     * pipeline must care about (rename, type change, removal).
     */
    public const SCHEMA_VERSION = 1;

    private ?Employee $currentEntity = null;

    private readonly EmployeeExportLabels $labels;

    private readonly EmployeeColumnCatalog $catalog;

    private readonly EmployeeDetailSheets $sheets;

    /**
     * @param  Builder<Employee>  $query  Authorization-scoped query.
     * @param  array<string, array<string, string>>  $labels  Pre-loaded
     *                                                        translation maps: ['validation.attributes' => ..., 'employee.exports.fields' => ...].
     */
    public function __construct(
        private readonly EmployeeService $sections,
        private readonly Builder $query,
        FormOptionService $formOptions,
        array $labels = [],
    ) {
        $this->labels = new EmployeeExportLabels($formOptions, $labels);
        $this->catalog = new EmployeeColumnCatalog($sections, $this->labels);
        $this->sheets = new EmployeeDetailSheets($sections, $this->labels, $this->catalog);
    }

    public function baseFilename(): string
    {
        return 'employees';
    }

    public function documentTitle(): string
    {
        return (string) __('exports.documents.titles.employees');
    }

    /**
     * Byte options for files a human opens in Excel. The formula guard is
     * always on; the BOM follows the format (a CSV/Excel concern for Persian
     * text — xlsx has no byte-order mark by design and its writer rejects
     * one as a bug-catcher).
     */
    public static function defaultOptions(string $format = 'csv'): ExportOptions
    {
        return new ExportOptions(bom: $format === 'csv', formulaGuard: true);
    }

    /**
     * Full column catalog — the two upsert anchors first, then section-
     * definition order.
     *
     * @return list<ExportColumn>
     */
    public function columns(): array
    {
        return $this->catalog->columns();
    }

    /**
     * The catalog filtered by a field selection.
     */
    public function columnsFor(ExportRequest $request): array
    {
        return $this->catalog->columnsFor($request);
    }

    /**
     * The base rows: one per employee, the selected columns' cells plus the
     * parent anchors the detail writer reads in lockstep.
     *
     * @return iterable<array<string, string|int|float|bool|null>>
     */
    public function rows(ExportRequest $request): iterable
    {
        $columns = $this->columnsFor($request);

        return LazyCollection::make(function () use ($columns) {
            foreach ($this->query->lazy() as $employee) {
                $data = $this->sections->gatherAllData($employee);

                $row = [];

                foreach ($columns as $column) {
                    $row[$column->key] = $this->catalog->cellValueFor($data, $column->key);
                }

                // Detail-sheet parent anchors travel on EVERY row so detail
                // lines stay addressable even when the user deselected them.
                foreach ($this->catalog->parentRowKeys() as $parentKey) {
                    $row[$parentKey] ??= $this->catalog->cellValueFor($data, $parentKey);
                }

                // The detail writer reads the CURRENT entity while emitting
                // this row — set immediately before the yield (lockstep).
                $this->currentEntity = $employee;

                yield $row;
            }
        });
    }

    public function currentEntity(): ?object
    {
        return $this->currentEntity;
    }

    /**
     * Template meta: the schema version plus the full key → Persian-label
     * map, so a template filled by hand is self-describing for the M2
     * import reader and for humans.
     *
     * @return array<string, string>
     */
    public function templateMeta(): array
    {
        $meta = ['_schema_version' => (string) self::SCHEMA_VERSION];

        foreach ($this->columns() as $column) {
            $meta[$column->key] = $column->faLabel;
        }

        return $meta;
    }

    /**
     * Repeater detail sheets: parent-addressed by personnel code and
     * national ID, one row per entry, Persian sheet names.
     *
     * @return list<DetailSheetSpec>
     */
    public function detailSheets(): array
    {
        return $this->sheets->detailSheets();
    }

    /**
     * Detail rows for one entity, keyed by sheet key in detailSheets() order.
     *
     * @return array<string, list<array<string, string|int|float|bool|null>>>
     */
    public function detailRowsFor(?object $entity): array
    {
        return $this->sheets->detailRowsFor($entity);
    }

    /**
     * Human label for an option-typed cell: form-options groups resolve
     * through the options table (their single source), the fixed in-list
     * enums through the employee exports map. Unknown values return null so
     * the presenter falls back to the stored form instead of guessing.
     */
    public function optionLabel(string $columnKey, string $value): ?string
    {
        return $this->labels->optionLabel($columnKey, $value);
    }
}
