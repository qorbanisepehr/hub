<?php

namespace App\Domains\Import\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

/**
 * The upload both import arms start from - dry-run and confirm share it, so
 * the plan a person previewed is validated against the same rules the write
 * gets. The file is rejected before the kernel touches it.
 */
class PlanImportRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'file' => ['required', 'file', 'max:20480'],
            'format' => ['sometimes', Rule::in(['xlsx', 'csv'])],
        ];
    }
}
