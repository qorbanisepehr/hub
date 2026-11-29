<?php

namespace App\Domains\Tagging\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

/**
 * HTTP boundary for tag create/update. `slug` is the stable key filters,
 * URLs and import mapping match on; `name` is the display label. Both are
 * editable on update — pivots reference the tag id, not the slug — but a
 * slug rename is a deliberate vocabulary change, so it is validated exactly
 * like creation (unique, same character rule) against the live table.
 *
 * `color` (F10 / د2-A) and `description` are the tag's presentation layer:
 * nullable on both create and update. A PUT is a full re-statement of the
 * tag, so omitting either clears it — the same replace semantics `name`
 * already has. Color is a strict `#RRGGBB` hex; the client color-picker
 * already speaks that shape.
 */
class TagRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    /**
     * @return array<string, array<mixed>|string>
     */
    public function rules(): array
    {
        $isUpdate = $this->route('tag') !== null;

        $enrichment = [
            'color' => ['nullable', 'string', 'max:7', 'regex:/^#[0-9a-fA-F]{6}$/'],
            'description' => ['nullable', 'string', 'max:255'],
        ];

        if ($isUpdate) {
            $tag = $this->route('tag');

            return [
                'name' => [
                    'required',
                    'string',
                    'max:100',
                    Rule::unique('tags', 'name')->ignore($tag),
                ],
                'slug' => [
                    'sometimes',
                    'required',
                    'string',
                    'max:100',
                    'regex:/^[\p{Arabic}\p{Latin}\p{N}_-]+$/u',
                    Rule::unique('tags', 'slug')->ignore($tag),
                ],
                ...$enrichment,
            ];
        }

        return [
            'name' => ['required', 'string', 'max:100', Rule::unique('tags', 'name')],
            'slug' => ['required', 'string', 'max:100', 'regex:/^[\p{Arabic}\p{Latin}\p{N}_-]+$/u', Rule::unique('tags', 'slug')],
            ...$enrichment,
        ];
    }
}
