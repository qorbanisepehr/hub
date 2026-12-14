<?php

use App\Domains\BoardMeeting\Controllers\BoardMeetingBundleController;
use App\Domains\BoardMeeting\Controllers\BoardMeetingController;
use App\Domains\BoardMeeting\Controllers\BoardMeetingDocumentController;
use App\Domains\BoardMeeting\Controllers\BoardMeetingExportController;
use App\Domains\BoardMeeting\Controllers\BoardMeetingSheetController;
use Illuminate\Support\Facades\Route;

/*
 * The API contract the B2 split promised to keep: the four controllers that
 * replaced the one 756-line BoardMeetingController answer the same fifteen
 * routes — same URIs, same names, same HTTP verbs, same actions, same
 * permission gates.
 *
 * The behaviour of every endpoint is already pinned by the feature tests that
 * drive them over HTTP; what none of them pins is the *route* itself, because
 * a test that calls `/board-meetings/export` passes whether the route is
 * named `board-meetings.export` or `board-meetings.csv`, and whether it sits
 * on one controller or four. A split is exactly the moment that contract is
 * at risk — a route rewired to the wrong action answers 200 on the old tests
 * and wrong in production — so it is written down here, once, as a table.
 *
 * The client and the queued jobs address these routes by name; a rename is a
 * breaking change to both, and this test is what turns it into a red build
 * instead of a quiet 404.
 */
describe('board meeting route map', function () {
    beforeEach(function () {
        $this->routes = Route::getRoutes();
    });

    it('keeps the split surface on the same routes, names, actions and permissions', function (
        string $name,
        string $uri,
        array $method,
        string $action,
        string $permission,
    ) {
        $route = $this->routes->getByName($name);

        expect($route)->not->toBeNull("route [{$name}] is not registered");

        expect($route->uri())->toBe($uri);
        expect($route->methods())->toContain(...$method);
        expect($route->getActionName())->toBe($action);
        expect($route->middleware())->toContain("permission:{$permission}");
        expect($route->middleware())->toContain('auth:sanctum');
    })->with([
        // The registry surface: read and curate. `store` is the manual
        // meeting (table 7.2) — a single human row, so it sits on the
        // curation permission rather than the sync one.
        'index' => ['board-meetings.index', 'api/board-meetings', ['GET'], BoardMeetingController::class.'@index', 'board-meeting.view'],
        'store' => ['board-meetings.store', 'api/board-meetings', ['POST'], BoardMeetingController::class.'@store', 'board-meeting.update'],
        'sync' => ['board-meetings.sync', 'api/board-meetings/sync', ['POST'], BoardMeetingController::class.'@sync', 'board-meeting.sync'],
        'show' => ['board-meetings.show', 'api/board-meetings/{meeting}', ['GET'], BoardMeetingController::class.'@show', 'board-meeting.view'],
        'update' => ['board-meetings.update', 'api/board-meetings/{meeting}', ['PUT'], BoardMeetingController::class.'@update', 'board-meeting.update'],

        // The resolution experience's one new write (table 7.3): a quick
        // edit of a filing's registry number and title, on the upload
        // permission because correcting a filing is the filing capability.
        'documents update' => ['board-meetings.documents.update', 'api/board-meetings/{meeting}/documents/{usage}', ['PATCH'], BoardMeetingDocumentController::class.'@update', 'board-meeting.documents.upload'],

        // The registry-wide table export: catalog and file.
        'export fields' => ['board-meetings.export-fields', 'api/board-meetings/export/fields', ['GET'], BoardMeetingExportController::class.'@exportFields', 'board-meeting.export'],
        'export' => ['board-meetings.export', 'api/board-meetings/export', ['GET'], BoardMeetingExportController::class.'@export', 'board-meeting.export'],

        // One meeting as a document, in every format the kernel offers.
        'export pdf' => ['board-meetings.export.pdf', 'api/board-meetings/{meeting}/export/pdf', ['GET'], BoardMeetingSheetController::class.'@exportPdf', 'board-meeting.export'],
        'export docx' => ['board-meetings.export.docx', 'api/board-meetings/{meeting}/export/docx', ['GET'], BoardMeetingSheetController::class.'@exportDocx', 'board-meeting.export'],
        'export markdown' => ['board-meetings.export.md', 'api/board-meetings/{meeting}/export/md', ['GET'], BoardMeetingSheetController::class.'@exportMarkdown', 'board-meeting.export'],
        'export json' => ['board-meetings.export.json', 'api/board-meetings/{meeting}/export/json', ['GET'], BoardMeetingSheetController::class.'@exportJson', 'board-meeting.export'],

        // Archives: one meeting, many meetings, the queued follow-up, the catalog.
        'export bundle' => ['board-meetings.export.zip', 'api/board-meetings/{meeting}/export/zip', ['GET'], BoardMeetingBundleController::class.'@exportBundle', 'board-meeting.export'],
        'bundle formats' => ['board-meetings.export.bundle-formats', 'api/board-meetings/export/bundle/formats', ['GET'], BoardMeetingBundleController::class.'@bundleFormats', 'board-meeting.export'],
        'bundle bulk' => ['board-meetings.export.bundle', 'api/board-meetings/export/bundle', ['POST'], BoardMeetingBundleController::class.'@exportBundleBulk', 'board-meeting.export'],
        'bundle download' => ['board-meetings.export.bundle-download', 'api/board-meetings/export/bundle/{token}', ['GET'], BoardMeetingBundleController::class.'@downloadBundle', 'board-meeting.export'],
        'bundle cancel' => ['board-meetings.export.bundle-cancel', 'api/board-meetings/export/bundle/{token}/cancel', ['POST'], BoardMeetingBundleController::class.'@cancelBundle', 'board-meeting.export'],
    ]);
});
