<?php

use App\Domains\Audit\Services\NullArchiveStore;

return [

    /*
    |--------------------------------------------------------------------------
    | Audit Domain Configuration
    |--------------------------------------------------------------------------
    |
    | Configuration for the Audit Domain. Controls sanitization, retention,
    | and other audit-specific behavior.
    |
    */

    /*
    |--------------------------------------------------------------------------
    | Sensitive Fields
    |--------------------------------------------------------------------------
    |
    | Fields that should be redacted before storage. The sanitizer will replace
    | values in these fields with "[REDACTED]".
    |
    */

    'sensitive_fields' => [
        'password',
        'password_confirmation',
        'current_password',
        'new_password',
        'otp',
        'token',
        'secret',
        'api_key',
        'api_secret',
        // AI provider headers are a credential-shaped bag: an API key sent as
        // `x-api-key`, a bearer token, a signed gateway key.
        'authorization',
        'ssn',
        'national_id',
        'id_number',
        'bank_account',
        'credit_card',
    ],

    /*
    |--------------------------------------------------------------------------
    | Default Retention
    |--------------------------------------------------------------------------
    |
    | Default number of days to retain audit records when no specific policy
    | matches. Records older than this will be pruned by audit:retention.
    |
    */

    'default_retention_days' => 365,

    /*
    |--------------------------------------------------------------------------
    | Archive Store
    |--------------------------------------------------------------------------
    |
    | Strategy used to move expired records to long-term storage before they
    | are pruned. V1 ships a no-op store; swap in a database/file/S3
    | implementation without touching lifecycle logic.
    |
    */

    'archive_store' => NullArchiveStore::class,

    /*
    |--------------------------------------------------------------------------
    | Event Catalog
    |--------------------------------------------------------------------------
    |
    | Registry of every auditable event (v6 PHASE 6): its category and
    | sensitivity level (low | medium | high). The AuditEventCatalogTest
    | enforces that this catalog and the domain Events directories stay in
    | sync in both directions, so a new event cannot ship unregistered.
    |
    */

    'event_catalog' => [
        // Audit lifecycle & retention
        'audit.lifecycle.executed' => ['category' => 'audit', 'sensitivity' => 'low'],
        'audit.retention.created' => ['category' => 'audit', 'sensitivity' => 'medium'],
        'audit.retention.updated' => ['category' => 'audit', 'sensitivity' => 'medium'],
        'audit.retention.deleted' => ['category' => 'audit', 'sensitivity' => 'medium'],

        // Authentication
        'auth.login.success' => ['category' => 'auth', 'sensitivity' => 'low'],
        'auth.login.failed' => ['category' => 'auth', 'sensitivity' => 'medium'],
        'auth.logout.success' => ['category' => 'auth', 'sensitivity' => 'low'],
        'auth.password.changed' => ['category' => 'auth', 'sensitivity' => 'high'],
        'auth.profile.updated' => ['category' => 'auth', 'sensitivity' => 'medium'],

        // Authorization
        'authorization.active_role.changed' => ['category' => 'authorization', 'sensitivity' => 'medium'],
        'authorization.permission.assigned' => ['category' => 'authorization', 'sensitivity' => 'high'],
        'authorization.role.assigned' => ['category' => 'authorization', 'sensitivity' => 'low'],
        'authorization.role.created' => ['category' => 'authorization', 'sensitivity' => 'low'],
        'authorization.role.deleted' => ['category' => 'authorization', 'sensitivity' => 'medium'],
        'authorization.role.removed' => ['category' => 'authorization', 'sensitivity' => 'low'],
        'authorization.role.toggled' => ['category' => 'authorization', 'sensitivity' => 'low'],
        'authorization.role.updated' => ['category' => 'authorization', 'sensitivity' => 'low'],
        'authorization.user.created' => ['category' => 'authorization', 'sensitivity' => 'medium'],
        'authorization.user.updated' => ['category' => 'authorization', 'sensitivity' => 'medium'],

        // Documents
        'document.deleted' => ['category' => 'document', 'sensitivity' => 'medium'],
        'document.downloaded' => ['category' => 'document', 'sensitivity' => 'high'],
        'document.force_deleted' => ['category' => 'document', 'sensitivity' => 'high'],
        'document.placed' => ['category' => 'document', 'sensitivity' => 'medium'],
        'document.restored' => ['category' => 'document', 'sensitivity' => 'medium'],
        'document.uploaded' => ['category' => 'document', 'sensitivity' => 'medium'],
        // One bundle download is many document leaves leaving at once — same
        // weight class as the single-file `downloaded` event.
        'document.zipped' => ['category' => 'document', 'sensitivity' => 'high'],

        // Employees
        'employee.created' => ['category' => 'employee', 'sensitivity' => 'medium'],
        'employee.deleted' => ['category' => 'employee', 'sensitivity' => 'high'],
        'employee.submitted' => ['category' => 'employee', 'sensitivity' => 'medium'],
        'employee.updated' => ['category' => 'employee', 'sensitivity' => 'high'],

        // Questionnaires
        'questionnaire.rejected' => ['category' => 'questionnaire', 'sensitivity' => 'medium'],
        'questionnaire.reviewed' => ['category' => 'questionnaire', 'sensitivity' => 'medium'],
        'questionnaire.submitted' => ['category' => 'questionnaire', 'sensitivity' => 'medium'],

        // AI registry. The credential itself never reaches a snapshot — only
        // whether one exists and which headers are set — so `high` is about who
        // changed the routing, not about what was written.
        'ai.agent.bound' => ['category' => 'ai', 'sensitivity' => 'medium'],
        'ai.model.changed' => ['category' => 'ai', 'sensitivity' => 'medium'],
        'ai.provider.changed' => ['category' => 'ai', 'sensitivity' => 'high'],

        // CV lifecycle — a CV is a candidate's personal dossier; the three
        // review decisions are the same weight class as the questionnaire
        // review events.
        'cv.submitted' => ['category' => 'cv', 'sensitivity' => 'medium'],
        'cv.approved' => ['category' => 'cv', 'sensitivity' => 'medium'],
        'cv.rejected' => ['category' => 'cv', 'sensitivity' => 'medium'],

        // Form options — shared vocabulary every form renders from. Creating
        // a row adds a choice nothing depends on yet; updating or deleting one
        // reshapes (or removes) a choice every form using it already shows.
        'formoptions.option.created' => ['category' => 'form-options', 'sensitivity' => 'low'],
        'formoptions.option.updated' => ['category' => 'form-options', 'sensitivity' => 'medium'],
        'formoptions.option.deleted' => ['category' => 'form-options', 'sensitivity' => 'medium'],

        // Imports — one aggregate per finished run; the payload is counts and
        // outcome flags, never row-level personal data.
        'import.completed' => ['category' => 'import', 'sensitivity' => 'low'],

        // Settings & branding — org-facing configuration; an image deletion
        // is reversible by re-uploading, the config and upload writes are not
        // observable as one action from anywhere else.
        'settings.branding_updated' => ['category' => 'settings', 'sensitivity' => 'medium'],
        'settings.branding_image_uploaded' => ['category' => 'settings', 'sensitivity' => 'medium'],
        'settings.branding_image_deleted' => ['category' => 'settings', 'sensitivity' => 'low'],

        // Board meetings
        'boardmeeting.updated' => ['category' => 'boardmeeting', 'sensitivity' => 'high'],
        'boardmeeting.synced' => ['category' => 'boardmeeting', 'sensitivity' => 'low'],
        // A manual meeting is born human-owned, but nothing existed to be
        // rewritten: the row enters the registry rather than changing it,
        // so it sits a step below `updated` and a step above a vocabulary
        // label — it carries real board content from its first save.
        'boardmeeting.created' => ['category' => 'boardmeeting', 'sensitivity' => 'medium'],
        // A run is the model's act and may have changed nothing; a decision
        // about one is a person changing a board record, like `updated`.
        'boardmeeting.summary_generated' => ['category' => 'boardmeeting', 'sensitivity' => 'medium'],
        'boardmeeting.summary_accepted' => ['category' => 'boardmeeting', 'sensitivity' => 'high'],
        // Refusing a proposal changed no record at all - the same fields, the same
        // tags, one fewer open question - so it is not an `updated`-weight event
        // the way accepting one is.
        'boardmeeting.summary_dismissed' => ['category' => 'boardmeeting', 'sensitivity' => 'low'],
        // Export templates carry the board's letterhead. Replacing, retitling or
        // deleting one is a person changing the document every export is made
        // from, which is exactly what the log is for.
        'boardmeeting.file_template.uploaded' => ['category' => 'boardmeeting', 'sensitivity' => 'medium'],
        'boardmeeting.file_template.updated' => ['category' => 'boardmeeting', 'sensitivity' => 'medium'],
        'boardmeeting.file_template.deleted' => ['category' => 'boardmeeting', 'sensitivity' => 'medium'],

        // Tagging — a merge is a person collapsing vocabulary rows, content
        // change with a diff, same weight class as the other content events.
        'tagging.merged' => ['category' => 'tagging', 'sensitivity' => 'medium'],
        // Plain vocabulary CRUD follows the same scale: creating a tag adds a
        // row nothing depends on yet, while updating or deleting one reshapes
        // (or removes) a label existing attachments already carry.
        'tagging.tag.created' => ['category' => 'tagging', 'sensitivity' => 'low'],
        'tagging.tag.updated' => ['category' => 'tagging', 'sensitivity' => 'medium'],
        'tagging.tag.deleted' => ['category' => 'tagging', 'sensitivity' => 'medium'],
    ],

];
