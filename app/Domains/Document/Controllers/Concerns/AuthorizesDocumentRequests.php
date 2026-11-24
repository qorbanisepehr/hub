<?php

namespace App\Domains\Document\Controllers\Concerns;

use App\Contracts\DocumentAuthorization;
use App\Domains\Document\Auth\DocumentAuthorizationContext;
use App\Domains\Document\Enums\DocumentAction;
use App\Domains\Document\Models\Document;
use Illuminate\Http\Request;

/**
 * The row-level document authorization every document-serving controller
 * runs, in the same order, with the same refusals.
 *
 * The route middleware only proves the capability — the permission named in
 * the route. The actual policy (owner unit, sensitivity, conditional rules)
 * is enforced against the usage a document hangs on, and that part was a
 * forty-line block pasted into three controllers verbatim: BoardMeeting,
 * Document and Employee each owned a private copy of "actor, 401, context,
 * authorize, 403" with the same words and the same shape. A policy fix —
 * a new refusal key, a different context fallback — would land in one copy
 * and miss the others, which is precisely how one domain's documents end up
 * guarded differently from another's.
 *
 * The usage-first fallback rule is the one that matters most: a document
 * with a live usage is authorized against THAT usage (so section and field
 * policies can see it), and only a usage-less document falls back to the
 * bare document row.
 *
 * Consumers promote `DocumentAuthorization $documentAuthorization` in their
 * constructor — the same name in every one of them, which is what lets the
 * concern reach it without a second hook.
 *
 * @property DocumentAuthorization $documentAuthorization
 */
trait AuthorizesDocumentRequests
{
    /**
     * Resource-level authorization for a document operation. The route
     * middleware only checks the capability; this enforces the rule against
     * the context the caller built — a usage, a document, or an owner.
     */
    protected function authorizeDocumentRequest(
        Request $request,
        DocumentAction $action,
        DocumentAuthorizationContext $context,
    ): void {
        $actor = $request->user();

        if ($actor === null) {
            abort(401);
        }

        if (! $this->documentAuthorization->authorize($actor, $action, $context)) {
            abort(403, __('messages.permission_denied'));
        }
    }

    /**
     * Authorize a document-level operation against its first usage, falling
     * back to the bare document when no usage exists yet. Usage-level policies
     * (section_key, field_key) evaluate against the usage resource.
     */
    protected function authorizeDocumentUsage(
        Request $request,
        Document $document,
        DocumentAction $action,
    ): void {
        if ($document->relationLoaded('usages')) {
            $usage = $document->usages->first();
        } else {
            $usage = $document->usages()->whereNull('document_usages.deleted_at')->first();
        }

        $this->authorizeDocumentRequest(
            $request,
            $action,
            $usage !== null
                ? DocumentAuthorizationContext::forUsage($usage)
                : DocumentAuthorizationContext::forDocument($document),
        );
    }
}
