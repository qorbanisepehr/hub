<?php

namespace App\Domains\Tagging\Requests;

/**
 * A tag set to sync onto one taggable: the target plus the slugs that must
 * remain attached. `slugs` is a full re-statement, never a delta.
 */
class AttachTagsRequest extends TaggableRequest
{
    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            ...parent::rules(),
            'slugs' => ['required', 'array'],
            'slugs.*' => ['required', 'string', 'max:100'],
        ];
    }
}
