<?php

namespace App\Domains\BoardMeeting\Services;

use App\Domains\BoardMeeting\Exports\BoardMeetingSheetExport;
use App\Support\Exports\Templates\FileTemplate;
use App\Support\Exports\Templates\FileTemplateLibrary;

/**
 * The template a request asked for: the named slug, else the format's domain default.
 *
 * ONE ANSWER FOR EVERY FORMAT AND BOTH CALLS. "Download this meeting" and
 * "download every meeting" must not produce differently-shaped files for one
 * domain, so the precedence — and the refusal below — live in one place. The
 * format is part of the lookup: naming a Word template on the Markdown route is
 * a name that does not exist there, not a Word file wearing a `.md` extension.
 *
 * A slug nobody has is a 404 rather than a fallback. Silently exporting the default
 * would hand somebody the wrong kind of document with nothing to say so, and in a
 * bundle that is fifty files they have to open them before they notice.
 *
 * Was a private method on the controller (B2): the split would otherwise have
 * forced a second copy onto the bundle controller, and two places deciding
 * what "the template for this export" means is how a single meeting's PDF and
 * the same meeting inside a bulk archive stop matching.
 */
final readonly class SheetTemplateResolver
{
    public function __construct(
        private readonly FileTemplateLibrary $library,
    ) {}

    public function resolve(?string $slug, string $format): ?FileTemplate
    {
        $domain = BoardMeetingSheetExport::TEMPLATE_DOMAIN;

        if ($slug === null || $slug === '') {
            return $this->library->defaultFor($format, $domain);
        }

        $template = $this->library->find($format, $domain, $slug);

        if ($template === null) {
            abort(404, __('board_meeting.template.not_found'));
        }

        return $template;
    }
}
