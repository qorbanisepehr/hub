<?php

use App\Support\Text\RichTextDocument;

/**
 * @param  list<array<string, mixed>>  $blocks
 * @return array<string, mixed>
 */
function richMinutesDocument(array $blocks): array
{
    return ['root' => $blocks];
}

/**
 * @return array<string, mixed>
 */
function richMinutesParagraph(string $value, bool $bold = false): array
{
    return [
        'type' => 'paragraph',
        'children' => [['type' => 'text', 'value' => $value, 'bold' => $bold]],
    ];
}

it('projects a block to its text and drops the marks', function () {
    expect(RichTextDocument::project(richMinutesDocument([
        richMinutesParagraph('صورت‌جلسه', bold: true),
    ])))->toBe('صورت‌جلسه');
});

it('keeps a blank line between blocks', function () {
    expect(RichTextDocument::project(richMinutesDocument([
        richMinutesParagraph('اول'),
        richMinutesParagraph('دوم'),
    ])))->toBe("اول\n\nدوم");
});

it('projects a heading and a quote like any other text block', function () {
    expect(RichTextDocument::project(richMinutesDocument([
        ['type' => 'heading', 'level' => 2, 'children' => [['type' => 'text', 'value' => 'عنوان']]],
        ['type' => 'quote', 'children' => [['type' => 'text', 'value' => 'نقل']]],
    ])))->toBe("عنوان\n\nنقل");
});

it('projects one list item per line', function () {
    expect(RichTextDocument::project(richMinutesDocument([
        ['type' => 'list', 'ordered' => false, 'children' => [
            ['type' => 'listitem', 'children' => [['type' => 'text', 'value' => 'یک']]],
            ['type' => 'listitem', 'children' => [['type' => 'text', 'value' => 'دو']]],
        ]],
    ])))->toBe("یک\nدو");
});

it('joins table cells with a pipe and rows with a newline', function () {
    $cell = fn (string $value): array => [
        'children' => [['type' => 'text', 'value' => $value]],
    ];

    expect(RichTextDocument::project(richMinutesDocument([
        ['type' => 'table', 'rows' => [
            [$cell('نام'), $cell('نقش')],
            [$cell('رئیس'), $cell('chair')],
        ]],
    ])))->toBe("نام | نقش\nرئیس | chair");
});

it('turns a linebreak into a newline inside a block', function () {
    expect(RichTextDocument::project(richMinutesDocument([
        ['type' => 'paragraph', 'children' => [
            ['type' => 'text', 'value' => 'اول'],
            ['type' => 'linebreak'],
            ['type' => 'text', 'value' => 'دوم'],
        ]],
    ])))->toBe("اول\nدوم");
});

it('stands an image in as its alt text, or a placeholder without one', function () {
    expect(RichTextDocument::project(richMinutesDocument([
        ['type' => 'image', 'document_id' => 12, 'alt' => 'تصویر جلسه'],
        ['type' => 'image', 'document_id' => 13],
    ])))->toBe("تصویر جلسه\n\n[تصویر]");
});

it('projects an empty document to an empty string', function () {
    expect(RichTextDocument::project(['root' => []]))->toBe('')
        ->and(RichTextDocument::project(richMinutesDocument([
            ['type' => 'paragraph', 'children' => []],
        ])))->toBe('');
});

it('refuses a node type the editor does not offer', function () {
    expect(fn () => RichTextDocument::project(richMinutesDocument([
        ['type' => 'html', 'value' => '<script>alert(1)</script>'],
    ])))->toThrow(InvalidArgumentException::class);

    expect(fn () => RichTextDocument::project(richMinutesDocument([
        ['type' => 'paragraph', 'children' => [['type' => 'mention', 'id' => 3]]],
    ])))->toThrow(InvalidArgumentException::class);
});

it('refuses a malformed node', function () {
    expect(fn () => RichTextDocument::project(richMinutesDocument([
        ['type' => 'heading', 'level' => 3, 'children' => []],
    ])))->toThrow(InvalidArgumentException::class);

    expect(fn () => RichTextDocument::project(['root' => 'not a list']))
        ->toThrow(InvalidArgumentException::class);

    expect(fn () => RichTextDocument::project(richMinutesDocument([
        ['type' => 'image', 'document_id' => 'uuid'],
    ])))->toThrow(InvalidArgumentException::class);
});

it('refuses a document past its ceiling', function () {
    expect(fn () => RichTextDocument::project(richMinutesDocument(
        array_fill(0, RichTextDocument::MAX_NODES + 1, ['type' => 'paragraph', 'children' => []]),
    )))->toThrow(LengthException::class);

    expect(fn () => RichTextDocument::project(richMinutesDocument([
        richMinutesParagraph(str_repeat('ا', RichTextDocument::MAX_CHARS + 1)),
    ])))->toThrow(LengthException::class);
});

it('joins table rows and keeps a header flag out of the text', function () {
    $cell = fn (string $value, bool $header = false): array => [
        'header' => $header,
        'children' => [['type' => 'text', 'value' => $value]],
    ];

    $document = richMinutesDocument([
        ['type' => 'table', 'rows' => [
            [$cell('نام', true), $cell('نقش', true)],
            [$cell('رئیس'), $cell('chair')],
        ]],
    ]);

    expect(RichTextDocument::project($document))->toBe("نام | نقش\nرئیس | chair");
});

it('refuses a table nested in a cell and a non-boolean header', function () {
    expect(fn () => RichTextDocument::project(richMinutesDocument([
        ['type' => 'table', 'rows' => [[['children' => [['type' => 'table', 'rows' => []]]]]]],
    ])))->toThrow(InvalidArgumentException::class);

    expect(fn () => RichTextDocument::project(richMinutesDocument([
        ['type' => 'table', 'rows' => [[['header' => 'yes', 'children' => []]]]],
    ])))->toThrow(InvalidArgumentException::class);
});

it('accepts column widths that match the table columns', function () {
    $cell = fn (string $value): array => [
        'children' => [['type' => 'text', 'value' => $value]],
    ];

    expect(RichTextDocument::project(richMinutesDocument([
        ['type' => 'table', 'widths' => [200, 400], 'rows' => [
            [$cell('نام'), $cell('نقش')],
        ]],
    ])))->toBe('نام | نقش');
});

it('refuses column widths that do not fit the table', function () {
    $row = [
        ['children' => [['type' => 'text', 'value' => 'a']]],
        ['children' => [['type' => 'text', 'value' => 'b']]],
    ];

    foreach ([[100], [10, 100], [100, 6000], ['100', 200]] as $widths) {
        expect(fn () => RichTextDocument::project(richMinutesDocument([
            ['type' => 'table', 'widths' => $widths, 'rows' => [$row, $row]],
        ])))->toThrow(InvalidArgumentException::class);
    }
});

it('accepts an image width and alignment and refuses values outside the allowlist', function () {
    $image = fn (array $extra): array => [
        ['type' => 'image', 'document_id' => 12, 'alt' => 'تصویر', ...$extra],
    ];

    expect(RichTextDocument::project(richMinutesDocument($image(['width' => 50, 'align' => 'center']))))
        ->toBe('تصویر');

    foreach ([['width' => 5], ['width' => 120], ['width' => '50'], ['align' => 'right']] as $extra) {
        expect(fn () => RichTextDocument::project(richMinutesDocument($image($extra))))
            ->toThrow(InvalidArgumentException::class);
    }
});
