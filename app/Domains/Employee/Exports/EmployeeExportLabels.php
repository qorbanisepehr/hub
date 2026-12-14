<?php

namespace App\Domains\Employee\Exports;

use App\Domains\FormOptions\Services\FormOptionService;
use App\Support\Exports\Value\DetailSheetSpec;

/**
 * Every Persian string the employee export emits, in one label chain.
 *
 * Labels are TRANSLATION-FIRST: every header comes from the lang files
 * (validation.attributes → employee.exports.fields → section-local), so a
 * future English export is a translation task, not a code change. The dotted
 * key itself is the last-resort fallback so a missing translation is visible
 * instead of silently blank.
 *
 * The maps store literal dotted keys ('personal_info.first_name'), which
 * __() cannot walk into (its dot-path walk hits the parent string) — the
 * maps are pre-loaded whole by EmployeeService::exporter() and matched
 * exactly, like the validator does.
 *
 * The option chain lives here too: the form-options registry that maps an
 * option-typed column to its group, and the label a stored value renders
 * as. Both directions of the pipeline read this one class — the export
 * presenter resolves value → label through it, the import normalizer
 * inverts label → value through the same registry.
 */
final class EmployeeExportLabels
{
    /**
     * Columns whose stored value is a form-options group value, keyed by the
     * export column key. Labels resolve through the options table (their
     * single source); the presenter resolves them at row time.
     *
     * @var array<string, string>
     */
    public const OPTION_GROUPS = [
        'personal_info.gender' => 'gender',
        'personal_info.blood_group' => 'blood_group',
        'personal_info.birth_place' => 'city',
        'personal_info.religion' => 'religion',
        'personal_info.religion_sect' => 'religion_sect',
        'personal_info.marital_status' => 'marital_status',
        'personal_info.spouse_employment_status' => 'spouse_employment_status',
        'additional_info.physical_condition' => 'physical_condition',
        'additional_info.disability_type' => 'disability_type',
        'social_insurance.insurance_status' => 'insurance_type',
        'personal_info.military_status.status' => 'military_status',
        'contact_info.address.province' => 'province',
        'contact_info.address.city' => 'city',
        'document_inquiries.inquiries.education.*.status' => 'inquiry_status',
        'document_inquiries.inquiries.criminal_record.status' => 'inquiry_status',
        'document_inquiries.inquiries.social_insurance.status' => 'inquiry_status',
        'document_inquiries.inquiries.sana_verification.status' => 'inquiry_status',
        'education.student_university' => 'university',
        'dependents.dependents.*.gender' => 'gender',
        'dependents.dependents.*.relationship_type' => 'relationship_type',
        'financial.bank_accounts.*.bank_name' => 'bank_name',
        'social_insurance.histories.*.workshop_code' => 'workshop_code',
        'supplementary_insurance.insurance_dependents.*.relationship' => 'relationship',
    ];

    /**
     * @param  array<string, array<string, string>>  $labels  Pre-loaded
     *                                                        translation maps: ['validation.attributes' => ..., 'employee.exports.fields' => ...].
     */
    public function __construct(
        private readonly FormOptionService $formOptions,
        private readonly array $labels = [],
    ) {}

    /**
     * Persian label for one field: the canonical validation.attributes map
     * first (the same source validation errors use), then the employee
     * export map, then section-local leaves, then the dotted key itself so
     * a missing translation is visible instead of silently blank.
     */
    public function labelFor(string $sectionKey, string $field): string
    {
        $dotted = "{$sectionKey}.{$field}";
        // Sub-map fields ('military_status.status') resolve through their
        // full dotted key first, then their leaf — like the validator does.
        $leaf = str_contains($field, '.')
            ? (string) substr($field, (int) strrpos($field, '.') + 1)
            : $field;

        return $this->labelFromMaps($dotted, $leaf)
            ?? $this->sectionLocalLabel($sectionKey, $leaf)
            ?? $dotted;
    }

    /**
     * Detail-column label: the `section.root.*.field` form first (so a
     * section can disambiguate, e.g. dependents' own names), then the bare
     * field name (fields repeat across sections — «نام» works everywhere),
     * then the dotted key.
     */
    public function detailLabelFor(string $dotted): string
    {
        $leaf = $this->leafField($dotted);

        return $this->labelFromMaps($dotted, $leaf)
            ?? $this->labelFromMaps($leaf, $leaf)
            ?? $dotted;
    }

    /**
     * The leaf field of a detail column key (`dependents.dependents.*.first_name`
     * → `first_name`). Public because the detail-sheet row builder indexes
     * its JSONB rows by the same leaf the label resolved through.
     */
    public function leafField(string $dotted): string
    {
        $parts = explode('.', $dotted);

        return (string) end($parts);
    }

    /**
     * Sheet name from the exports map.
     */
    public function sheetLabelFor(string $root): string
    {
        $label = trans("employee.exports.detail_sheets.{$root}.label");

        return is_string($label) && $label !== '' ? $label : $root;
    }

    /**
     * Count-column header from the exports map.
     */
    public function countLabelFor(string $root): string
    {
        $label = trans("employee.exports.detail_sheets.{$root}.count");

        return is_string($label) && $label !== '' ? $label : $root.DetailSheetSpec::COUNT_COLUMN_SUFFIX;
    }

    /**
     * The Jalali sibling header: the base label + the exports suffix.
     */
    public function jLabel(string $baseLabel): string
    {
        $suffix = trans('employee.exports.jalali_suffix');

        return $baseLabel.(is_string($suffix) && $suffix !== '' ? ' '.$suffix : ' (شمسی)');
    }

    /**
     * Human label for an option-typed cell: form-options groups resolve
     * through the options table (their single source), the fixed in-list
     * enums through the employee exports map. Unknown values return null so
     * the presenter falls back to the stored form instead of guessing.
     */
    public function optionLabel(string $columnKey, string $value): ?string
    {
        $group = self::OPTION_GROUPS[$columnKey] ?? null;

        if ($group !== null) {
            $resolved = $this->formOptions->resolveValues($group, [$value]);

            return $resolved[0]['label'] ?? null;
        }

        $maps = trans('employee.exports.options');

        if (is_array($maps) && is_array($maps[$columnKey] ?? null)) {
            return $maps[$columnKey][$value] ?? null;
        }

        return null;
    }

    /**
     * Exact-match lookup across the pre-loaded translation maps.
     */
    private function labelFromMaps(string $dotted, string $plain): ?string
    {
        foreach ($this->labels as $map) {
            if (is_array($map)) {
                if (array_key_exists($dotted, $map) && $map[$dotted] !== '') {
                    return (string) $map[$dotted];
                }

                if (array_key_exists($plain, $map) && $map[$plain] !== '') {
                    return (string) $map[$plain];
                }
            }
        }

        return null;
    }

    /**
     * Section-local leaf labels (`employee.{$section}.fields.{$field}`),
     * loaded lazily — they are per-section files the export rarely needs.
     */
    private function sectionLocalLabel(string $sectionKey, string $field): ?string
    {
        $local = __("employee.{$sectionKey}.fields.{$field}");

        return $local === "employee.{$sectionKey}.fields.{$field}" ? null : $local;
    }
}
