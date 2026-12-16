<?php

return [
    /*
     * Only what the API itself has to say. The summary's status words and
     * failure reasons are stored as stable keys precisely so the client can
     * render them in its own language, and it owns that copy — duplicating the
     * same vocabulary here would be a second translation of one contract.
     */
    'summary' => [
        'nothing_pending' => 'There is no summary awaiting a decision.',
        'stale_pending' => 'This proposal was replaced by a newer run since you opened it; re-read the meeting.',
        'bulk_queued' => ':count meetings queued. :skipped skipped.',
        'run_in_flight' => 'A summary run for this meeting is already under way; wait for it to finish before starting another.',
        'nothing_running' => 'There is no summary run here to stop.',
        'batch_cancelled' => 'Stopped :count runs that were still queued or under way.',
    ],

    /*
     * The manual meeting's own two answers (table 7.2): the typed day is not
     * a real Jalali day, or the registry key (day + sequence) is already
     * taken by another meeting. Both ride the 422 as field errors, so the
     * create form can point at the row it rejected.
     */
    'manual' => [
        'invalid_date' => 'This date is not a real day in the Jalali calendar.',
        'duplicate_key' => 'A meeting already exists for this date and sequence; the registry files one meeting per key.',
    ],

    /*
     * The minutes editor's own refusals (ADR-013): the document is a tree of
     * the node types the editor knows, so anything else — or a document past
     * the size ceiling — is rejected here rather than stored and rendered
     * later. Nothing is ever kept as markup.
     */
    'rich_text' => [
        'invalid' => 'The minutes formatting was not recognised. Reload the page and try again.',
        'too_large' => 'The minutes are larger than allowed (at most :chars characters or :nodes pieces). Split the text or attach the rest as a file.',
    ],

    /*
     * The resolution experience's own answer (review table 7.3): a quick edit
     * of a filing's registry number and title, on the same usage the scan
     * already lives on.
     */
    'resolution' => [
        'updated' => 'The resolution was updated.',
    ],

    /*
     * The placeholders every template may use, whatever domain it belongs to. Their
     * own group rather than entries in `print.fields`, because they are not about a
     * board meeting: a template that says `{{domain_label}}` is asking what kind of
     * document it is making.
     */
    'print' => [
        'title' => 'Board meeting minutes',
        'yes' => 'Yes',
        'no' => 'No',
        'sections' => [
            'identity' => 'Meeting details',
            'attendees' => 'Attendees',
            'agenda' => 'Agenda',
            'minutes' => 'Minutes',
            'summary' => 'Summary',
            'approvals' => 'Resolutions',
            'tags' => 'Tags',
            'attachments' => 'Attachments',
        ],
        'fields' => [
            'note' => 'Note',
            'title' => 'Title',
            'held_on' => 'Meeting date (Gregorian)',
            'sequence' => 'Meeting number',
            'origin' => 'Source',
            'generated_at' => 'Generated at',
            'status' => 'Status',
            'error' => 'Reason',
            'provider' => 'Provider',
            'model' => 'Model',
            'executive_summary' => 'Executive summary',
            'topics' => 'Topics',
            'bullet_points' => 'Highlights',
            'key_decisions' => 'Key decisions',
            'suggested_tags' => 'Suggested tags',
        ],
        'columns' => [
            'value' => 'Item',
            'name' => 'Name',
            'role' => 'Role',
            'present' => 'Present',
            'position' => 'No.',
            'agenda_title' => 'Title',
            'registry_number' => 'Resolution no.',
            'document_title' => 'Document title',
            'tag' => 'Tag',
            'file_name' => 'File name',
            'size' => 'Size',
            'mime' => 'Type',
            'uploaded_at' => 'Uploaded at',
        ],
        'roles' => [
            'chair' => 'Chair',
            'member' => 'Member',
            'secretary' => 'Secretary',
            'observer' => 'Observer',
            'guest' => 'Guest',
        ],
        'statuses' => [
            'ok' => 'Complete',
            'partial' => 'Partial',
            'failed' => 'Failed',
            'pending' => 'Running',
            'none' => 'No summary',
            'cancelled' => 'Cancelled',
        ],
        'reasons' => [
            'no_structured_output' => 'The model did not return the requested structure.',
            'no_fields_returned' => 'None of the fields returned anything usable.',
            'not_configured' => 'No provider is configured.',
            'unavailable' => 'The provider did not answer.',
            'abandoned' => 'This run never reported.',
            'empty' => 'This field came back empty.',
        ],
        'notes' => [
            'accepted' => 'This summary has been accepted.',
            'pending' => 'This summary is an undecided proposal, not the record.',
            'none' => 'This meeting has no summary.',
        ],

        // The archive's index — what is inside, and which meeting each file is
        // for. Without it a zip of many meetings is a folder of unidentified
        // files, and the reader has to open things to find out.
        'bundle_manifest' => 'Bundle contents',
        'bundle_items' => 'Meetings',
        'bundle_files' => 'File',
        'bundle_empty' => 'No meetings matched, so there was nothing to bundle.',
        'bundle_queued' => 'That bundle is large; it is being built in the background and we will tell you when it is ready.',
        'bundle_gone' => 'That bundle is no longer available; it expired or was removed.',
        'bundle_stop_requested' => 'Stop requested; the build will stop at the next meeting boundary.',
    ],

    'template' => [
        // The placeholders every template may use, whatever domain it belongs
        // to. Not part of `print.fields`: these are not about a board meeting,
        // they are what a GENERAL template needs in order to work on a domain
        // it was not written for.
        'general' => [
            'export_date' => 'Export date',
            'created_date' => 'Record created',
            'domain_label' => 'Domain label',
            'entity_label' => 'Record label',
        ],

        'index' => 'Export templates',
        'read' => 'Meeting template',
        'saved' => 'The template was saved.',
        'cleared' => "This meeting's template was cleared and falls back to the domain's.",
        'unknown_section' => ':sections is not a section this document can print.',
        'duplicate_section' => 'A section can appear in a template only once.',

        'library' => 'Word templates',
        'fields' => 'Available names',
        'deleted' => 'The template was deleted.',
        'not_found' => 'No such template.',
        'preview_no_meeting' => 'There is no meeting to preview this template with yet.',
        'unknown_domain' => 'No templates exist for :domains.',
        'file_required' => 'Choose a template file.',
        'file_must_be_file' => 'That upload is not a readable file.',
        'bytes_unreadable' => 'The uploaded file could not be read.',
        'empty_file' => 'The uploaded file is empty.',
        'invalid_encoding' => 'The text file is not UTF-8.',
        'invalid_word_archive' => 'The uploaded file is not a valid Word archive.',
        'macro_file' => 'This file contains macros and cannot be used; upload a macro-free Word document.',
        'missing_document_part' => 'This file is not a Word document; its main part was not found.',
        'empty_file' => 'The uploaded file is empty.',
        'invalid_encoding' => 'The text file is not UTF-8.',
        'invalid_word_archive' => 'The uploaded file is not a valid Word archive.',
        'macro_file' => 'This file contains macros and cannot be used; upload a macro-free Word document.',
        'missing_document_part' => 'This file is not a Word document; its main part was not found.',
        'slug_collision' => 'This template name is already taken; please try again.',
        'format_mismatch' => 'This template only accepts .:format files.',
        'file_missing' => 'The file behind this template could not be found on disk.',
        'replaced' => 'The template file was replaced.',
    ],
];
