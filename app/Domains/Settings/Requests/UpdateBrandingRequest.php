<?php

namespace App\Domains\Settings\Requests;

use Closure;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateBrandingRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    /** @return array<string, mixed> */
    public function rules(): array
    {
        return [
            'name' => ['sometimes', 'required', 'string', 'max:100'],
            'sub_name' => ['sometimes', 'nullable', 'string', 'max:100'],
            'primary_color' => ['sometimes', 'nullable', 'string', 'regex:/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/'],
            'secondary_color' => ['sometimes', 'nullable', 'string', 'regex:/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/'],

            // Theme tokens, emitted verbatim into the generated theme.css —
            // shapes are locked down and the font is only a key into the
            // config allowlist (the CSS stack never comes from the request).
            'radius' => [
                'sometimes', 'nullable', 'string',
                'regex:/^[0-9]*\.?[0-9]+(?:rem|px)$/',
                $this->radiusBound(),
            ],
            'density' => ['sometimes', 'nullable', 'string', 'regex:/^(?:1[2-9]|20)px$/'],
            'font' => ['sometimes', 'nullable', 'string', Rule::in(array_keys((array) config('settings.branding.fonts', [])))],
        ];
    }

    /**
     * 0–2rem (or the px equivalent) so the radius scale stays sane.
     */
    private function radiusBound(): Closure
    {
        return function (string $attribute, mixed $value, Closure $fail): void {
            $amount = (float) $value;
            $limit = str_ends_with((string) $value, 'rem') ? 2.0 : 32.0;

            if ($amount < 0 || $amount > $limit) {
                $fail(__('messages.validation.theme_radius'));
            }
        };
    }
}
