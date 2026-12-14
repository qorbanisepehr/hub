<?php

namespace App\Domains\Templates\Requests;

use App\Support\Exports\Templates\FileTemplateLibrary;

/**
 * Replacing the bytes of an existing template.
 *
 * The file is the only field it adds. Its format is not asked for: the
 * template's own key already decides that, and
 * {@see FileTemplateLibrary::replace()} refuses a file whose extension
 * disagrees with it.
 *
 * Extends the library request so the ADDRESS the replacement is posted to
 * — the domain and the format the template is filed under — is validated
 * exactly like every other read: an unknown value is a 422 the caller can
 * see, not a silent fall to Word or a template that quietly cannot be
 * found.
 */
class ReplaceFileTemplateRequest extends FileTemplateLibraryRequest
{
    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            ...parent::rules(),
            'file' => ['required', 'file'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            ...parent::messages(),
            'file.required' => __('board_meeting.template.file_required'),
            'file.file' => __('board_meeting.template.file_must_be_file'),
        ];
    }
}
