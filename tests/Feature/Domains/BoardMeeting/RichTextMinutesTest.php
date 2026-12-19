<?php

use App\Domains\BoardMeeting\Models\BoardMeeting;
use App\Support\Text\RichTextDocument;

use function Pest\Laravel\actingAs;

/**
 * @param  list<array<string, mixed>>  $blocks
 * @return array<string, mixed>
 */
function richMinutesBody(array $blocks): array
{
    return ['root' => $blocks];
}

/**
 * @return array<string, mixed>
 */
function richMinutesSection(string $value, bool $bold = false): array
{
    return [
        'type' => 'paragraph',
        'children' => [['type' => 'text', 'value' => $value, 'bold' => $bold]],
    ];
}

it('stores the editor document and derives the plain minutes from it', function () {
    $meeting = BoardMeeting::factory()->create();

    actingAs(createUserWithPermissions(['board-meeting.update']))
        ->putJson("/api/board-meetings/{$meeting->id}", [
            'minutes_rich' => richMinutesBody([
                richMinutesSection('بند اول', bold: true),
                richMinutesSection('بند دوم'),
            ]),
            // The client never supplies the projection; when it does anyway,
            // the document is what the server believes.
            'minutes' => 'متن دستی',
        ])
        ->assertOk();

    $meeting->refresh();

    expect($meeting->minutes)->toBe("بند اول\n\nبند دوم")
        ->and($meeting->minutes_rich['root'][0]['children'][0]['value'])->toBe('بند اول');
});

it('hands both forms back on the detail read', function () {
    $meeting = BoardMeeting::factory()->create([
        'minutes' => 'بند اول',
        'minutes_rich' => richMinutesBody([richMinutesSection('بند اول')]),
    ]);

    actingAs(createUserWithPermissions(['board-meeting.view']))
        ->getJson("/api/board-meetings/{$meeting->id}")
        ->assertOk()
        ->assertJsonPath('data.minutes', 'بند اول')
        ->assertJsonPath('data.minutes_rich.root.0.type', 'paragraph');
});

it('keeps the list payload free of the document', function () {
    BoardMeeting::factory()->create([
        'minutes_rich' => richMinutesBody([richMinutesSection('بند')]),
    ]);

    actingAs(createUserWithPermissions(['board-meeting.view']))
        ->getJson('/api/board-meetings')
        ->assertOk()
        ->assertJsonMissingPath('data.0.minutes_rich');
});

it('refuses a document holding a node the editor does not offer', function () {
    $meeting = BoardMeeting::factory()->create();
    $before = $meeting->minutes;

    actingAs(createUserWithPermissions(['board-meeting.update']))
        ->putJson("/api/board-meetings/{$meeting->id}", [
            'minutes_rich' => richMinutesBody([['type' => 'html', 'value' => '<b>x</b>']]),
        ])
        ->assertUnprocessable()
        ->assertJsonValidationErrors(['minutes_rich']);

    expect($meeting->refresh()->minutes)->toBe($before);
});

it('refuses a document past the size ceiling', function () {
    $meeting = BoardMeeting::factory()->create();

    actingAs(createUserWithPermissions(['board-meeting.update']))
        ->putJson("/api/board-meetings/{$meeting->id}", [
            'minutes_rich' => richMinutesBody([
                richMinutesSection(str_repeat('ا', RichTextDocument::MAX_CHARS + 1)),
            ]),
        ])
        ->assertUnprocessable()
        ->assertJsonValidationErrors(['minutes_rich']);
});

it('leaves the source unlocked when the editor saves the content unchanged', function () {
    $document = richMinutesBody([richMinutesSection('بند اول')]);

    $meeting = BoardMeeting::factory()->create([
        'minutes' => 'بند اول',
        'minutes_rich' => $document,
    ]);

    actingAs(createUserWithPermissions(['board-meeting.update']))
        ->putJson("/api/board-meetings/{$meeting->id}", ['minutes_rich' => $document])
        ->assertOk();

    expect($meeting->refresh()->source_locked_at)->toBeNull();
});

it('freezes the row on a formatting-only edit, though the text is the same', function () {
    $meeting = BoardMeeting::factory()->create([
        'minutes' => 'بند اول',
        'minutes_rich' => richMinutesBody([richMinutesSection('بند اول')]),
    ]);

    actingAs(createUserWithPermissions(['board-meeting.update']))
        ->putJson("/api/board-meetings/{$meeting->id}", [
            'minutes_rich' => richMinutesBody([richMinutesSection('بند اول', bold: true)]),
        ])
        ->assertOk();

    $meeting->refresh();

    expect($meeting->source_locked_at)->not->toBeNull()
        ->and($meeting->minutes)->toBe('بند اول');
});

it('keeps a plain minutes write working for the importer and old clients', function () {
    $meeting = BoardMeeting::factory()->create();

    actingAs(createUserWithPermissions(['board-meeting.update']))
        ->putJson("/api/board-meetings/{$meeting->id}", ['minutes' => 'متن ساده'])
        ->assertOk();

    $meeting->refresh();

    expect($meeting->minutes)->toBe('متن ساده')
        ->and($meeting->minutes_rich)->toBeNull();
});

it('clears both columns when the document is cleared', function () {
    $meeting = BoardMeeting::factory()->create([
        'minutes' => 'بند اول',
        'minutes_rich' => richMinutesBody([richMinutesSection('بند اول')]),
    ]);

    actingAs(createUserWithPermissions(['board-meeting.update']))
        ->putJson("/api/board-meetings/{$meeting->id}", [
            'minutes' => null,
            'minutes_rich' => null,
        ])
        ->assertOk();

    $meeting->refresh();

    expect($meeting->minutes)->toBeNull()
        ->and($meeting->minutes_rich)->toBeNull();
});

it('files a manual meeting born with its rich minutes', function () {
    actingAs(createUserWithPermissions(['board-meeting.update']))
        ->postJson('/api/board-meetings', [
            'held_on_jalali' => '1405-09-23',
            'sequence' => 1,
            'title' => 'جلسه دستی',
            'minutes_rich' => richMinutesBody([richMinutesSection('صورت‌جلسه')]),
        ])
        ->assertCreated();

    expect(BoardMeeting::query()->sole()->minutes)->toBe('صورت‌جلسه');
});

it('stores a table and projects it as pipe-joined rows', function () {
    $meeting = BoardMeeting::factory()->create();

    $cell = fn (string $value, bool $header = false): array => [
        'header' => $header,
        'children' => [['type' => 'text', 'value' => $value]],
    ];

    actingAs(createUserWithPermissions(['board-meeting.update']))
        ->putJson("/api/board-meetings/{$meeting->id}", [
            'minutes_rich' => richMinutesBody([
                ['type' => 'table', 'rows' => [
                    [$cell('نام', true), $cell('نقش', true)],
                    [$cell('رئیس'), $cell('chair')],
                ]],
            ]),
        ])
        ->assertOk();

    expect($meeting->refresh()->minutes)->toBe("نام | نقش\nرئیس | chair");
});
