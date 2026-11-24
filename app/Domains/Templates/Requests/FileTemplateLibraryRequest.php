<?php

namespace App\Domains\Templates\Requests;

use App\Support\Exports\Templates\FileTemplate;
use App\Support\Exports\Templates\TemplateDomains;
use App\Support\Exports\Templates\TemplateFillerRegistry;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

/**
 * Reading or re-addressing the template library: the domain and the
 * format a request is about.
 *
 * Both used to be read raw by the controller, and an unrecognized value
 * SANK WITHOUT A TRACE (review B8): an unknown format fell back to Word —
 * so `?format=word` listed the Word templates and looked like a working
 * filter — and an unknown domain listed nothing, indistinguishable from
 * an empty library. A refusal the caller can see beats an answer they
 * cannot tell is wrong, so both are validated against the same registries
 * the upload path validates against.
 *
 * The params stay OPTIONAL: the library has exactly one domain and Word is
 * the format it grew from, so a caller that names neither gets the
 * default it always got — the tests pin that. `sometimes` keeps the
 * default path untouched while refusing only what is actually wrong.
 */
class FileTemplateLibraryRequest extends FormRequest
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
            'domain' => ['sometimes', 'string', Rule::in(TemplateDomains::all())],
            // Validated against the FILLER registry rather than the renderer
            // one, because a format nobody can fill is a format whose
            // templates could never be exported — the same line the old
            // silent fallback drew, kept as the line the refusal now draws.
            'format' => ['sometimes', 'string', Rule::in($this->allowedFormats())],
            'entity' => ['sometimes', 'nullable', 'string', 'max:255'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'domain.in' => __('board_meeting.template.unknown_domain', [
                'domains' => implode('، ', TemplateDomains::all()),
            ]),
            'format.in' => __('board_meeting.template.unknown_format', [
                'formats' => implode('، ', $this->allowedFormats()),
            ]),
        ];
    }

    public function domain(): string
    {
        return (string) $this->input('domain', TemplateDomains::default());
    }

    /**
     * The format this read is about. Named after the template rather than
     * the request because Request::format() is already the content-negotiation
     * format and must not be shadowed.
     */
    public function templateFormat(): string
    {
        return (string) $this->input('format', FileTemplate::FORMAT_DOCX);
    }

    /**
     * The entity key a listing is narrowed to, when a caller names one.
     */
    public function entity(): ?string
    {
        $entity = $this->input('entity');

        return is_string($entity) && $entity !== '' ? $entity : null;
    }

    /**
     * Every format a template may be stored as — asked of the registry so
     * the error a person sees names what actually works.
     *
     * @return list<string>
     */
    private function allowedFormats(): array
    {
        return app(TemplateFillerRegistry::class)->formats();
    }
}
