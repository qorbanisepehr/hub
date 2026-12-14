<?php

namespace App\Domains\BoardMeeting\Requests;

use Illuminate\Foundation\Http\FormRequest;

/**
 * Quick-edit boundary for one meeting resolution (review table 7.3).
 *
 * A resolution is a document usage whose `metadata` carries the registry
 * number (ADR-011 decision 9) — there is no resolutions table to write to,
 * so editing one is re-stating the two human keys of the filing:
 * `registry_number` (what the archive filed it under) and `title` (what the
 * meeting called it). The scan itself, the category and the placement are
 * not this request's to touch; a null title removes the key rather than
 * writing a literal null.
 */
class UpdateBoardMeetingDocumentRequest extends FormRequest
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
            'registry_number' => ['required', 'string', 'max:64'],
            'title' => ['nullable', 'string', 'max:255'],
        ];
    }
}
