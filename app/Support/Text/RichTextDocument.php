<?php

namespace App\Support\Text;

use Closure;
use Illuminate\Contracts\Validation\ValidationRule;
use InvalidArgumentException;
use LengthException;

/**
 * The minutes editor's stored document (ADR-013), validated and projected by
 * one walk.
 *
 * The document is a tree of typed nodes — never HTML — so the allowlist IS the
 * sanitizer: a node this class does not recognise is a 422, and no string from
 * the client ever reaches a renderer as markup. The same walk produces the
 * plain-text projection that `board_meetings.minutes` keeps, which is what
 * exports, the summarizer and the importer already read; nothing downstream
 * learns about the rich form.
 *
 * Projection rules: one line per block, a blank line between blocks, one line
 * per list item, table cells joined with ` | `, a `linebreak` inline becoming a
 * newline, and an image standing in as its alt text. Marks (`bold`, `italic`,
 * …) and `dir` carry no text and are dropped here — they decide rendering, not
 * what the text says.
 */
final class RichTextDocument implements ValidationRule
{
    /** Visible characters the projection may hold. */
    public const MAX_CHARS = 100_000;

    /** Nodes the tree may hold, at every level. */
    public const MAX_NODES = 5_000;

    private int $nodes = 0;

    private int $chars = 0;

    /**
     * @param  array<string, mixed>  $document
     *
     * @throws InvalidArgumentException the tree holds a node type or shape the editor may not store
     * @throws LengthException the projection is over MAX_CHARS or the tree over MAX_NODES
     */
    public static function project(array $document): string
    {
        return (new self)->walk($document);
    }

    /**
     * The rule on `minutes_rich`: store a document only if it can be projected.
     */
    public function validate(string $attribute, mixed $value, Closure $fail): void
    {
        if ($value === null) {
            return;
        }

        if (! is_array($value)) {
            $fail(__('board_meeting.rich_text.invalid'));

            return;
        }

        try {
            self::project($value);
        } catch (InvalidArgumentException) {
            $fail(__('board_meeting.rich_text.invalid'));
        } catch (LengthException) {
            $fail(__('board_meeting.rich_text.too_large', [
                'chars' => self::MAX_CHARS,
                'nodes' => self::MAX_NODES,
            ]));
        }
    }

    /**
     * @param  array<string, mixed>  $document
     */
    private function walk(array $document): string
    {
        $lines = [];

        foreach ($this->childrenOf($document, 'root') as $block) {
            $line = $this->block($block);

            if ($line !== '') {
                $lines[] = $line;
            }
        }

        return implode("\n\n", $lines);
    }

    private function block(mixed $node): string
    {
        if (! is_array($node)) {
            throw new InvalidArgumentException('a block must be an object');
        }

        $this->count();

        return match ($node['type'] ?? null) {
            'paragraph', 'quote' => $this->inline($node),
            'heading' => $this->heading($node),
            'list' => $this->list($node),
            'table' => $this->table($node),
            'image' => $this->image($node),
            default => throw new InvalidArgumentException('unknown block node'),
        };
    }

    /**
     * @param  array<string, mixed>  $node
     */
    private function heading(array $node): string
    {
        if (! in_array($node['level'] ?? null, [1, 2], true)) {
            throw new InvalidArgumentException('a heading is level 1 or 2');
        }

        return $this->inline($node);
    }

    /**
     * @param  array<string, mixed>  $node
     */
    private function list(array $node): string
    {
        if (! is_bool($node['ordered'] ?? null)) {
            throw new InvalidArgumentException('a list says whether it is ordered');
        }

        $items = [];

        foreach ($this->childrenOf($node, 'children') as $item) {
            if (! is_array($item) || ($item['type'] ?? null) !== 'listitem') {
                throw new InvalidArgumentException('a list holds list items');
            }

            $this->count();

            $items[] = $this->inline($item);
        }

        return implode("\n", $items);
    }

    /**
     * A table projects as pipe-joined rows so no reader of `minutes` needs to
     * know about tables at all. A cell holds inline runs — text, marks, line
     * breaks — never a block, which is what stops a table nesting inside a cell.
     *
     * @param  array<string, mixed>  $node
     */
    private function table(array $node): string
    {
        $rows = $node['rows'] ?? null;

        if (! is_array($rows) || ! array_is_list($rows)) {
            throw new InvalidArgumentException('a table holds rows');
        }

        $lines = [];
        $columns = null;

        foreach ($rows as $row) {
            if (! is_array($row) || ! array_is_list($row)) {
                throw new InvalidArgumentException('a row holds cells');
            }

            $columns ??= count($row);
            $cells = [];

            foreach ($row as $cell) {
                if (! is_array($cell)) {
                    throw new InvalidArgumentException('a cell holds inline nodes');
                }

                $this->count();

                $header = $cell['header'] ?? null;

                if ($header !== null && ! is_bool($header)) {
                    throw new InvalidArgumentException('a cell header flag is boolean');
                }

                $cells[] = $this->inline($cell);
            }

            $lines[] = implode(' | ', $cells);
        }

        $widths = $node['widths'] ?? null;

        if ($widths !== null) {
            if (! is_array($widths) || ! array_is_list($widths) || count($widths) !== $columns) {
                throw new InvalidArgumentException('a table width list matches its columns');
            }

            foreach ($widths as $width) {
                if (! is_int($width) || $width < 20 || $width > 5000) {
                    throw new InvalidArgumentException('a column width is a pixel count in range');
                }
            }
        }

        return implode("\n", $lines);
    }

    /**
     * An image has no text of its own, so the projection stands its alt text
     * in. The stored file is a hub Document, addressed by id — never a URL.
     *
     * @param  array<string, mixed>  $node
     */
    private function image(array $node): string
    {
        $documentId = $node['document_id'] ?? null;

        if (! is_int($documentId) || $documentId < 1) {
            throw new InvalidArgumentException('an image names a stored document');
        }

        $alt = $node['alt'] ?? null;

        if ($alt !== null && ! is_string($alt)) {
            throw new InvalidArgumentException('an image alt is text');
        }

        $width = $node['width'] ?? null;

        if ($width !== null && (! is_int($width) || $width < 10 || $width > 100)) {
            throw new InvalidArgumentException('an image width is a percentage in range');
        }

        $align = $node['align'] ?? null;

        if ($align !== null && ! in_array($align, ['start', 'center', 'end'], true)) {
            throw new InvalidArgumentException('an image alignment is start, center or end');
        }

        return $alt ?? '[تصویر]';
    }

    /**
     * @param  array<string, mixed>  $node
     */
    private function inline(array $node): string
    {
        $text = '';

        foreach ($this->childrenOf($node, 'children') as $child) {
            if (! is_array($child)) {
                throw new InvalidArgumentException('an inline node must be an object');
            }

            $this->count();

            $text .= match ($child['type'] ?? null) {
                'text' => $this->text($child),
                'linebreak' => "\n",
                default => throw new InvalidArgumentException('unknown inline node'),
            };
        }

        return $text;
    }

    /**
     * @param  array<string, mixed>  $node
     */
    private function text(array $node): string
    {
        $value = $node['value'] ?? null;

        if (! is_string($value)) {
            throw new InvalidArgumentException('a text node carries a string');
        }

        $this->chars += mb_strlen($value);

        if ($this->chars > self::MAX_CHARS) {
            throw new LengthException('the projection is too long');
        }

        return $value;
    }

    /**
     * @param  array<string, mixed>  $node
     * @return list<mixed>
     */
    private function childrenOf(array $node, string $key): array
    {
        $children = $node[$key] ?? null;

        if (! is_array($children) || ! array_is_list($children)) {
            throw new InvalidArgumentException("[{$key}] must be a list of nodes");
        }

        return $children;
    }

    private function count(): void
    {
        if (++$this->nodes > self::MAX_NODES) {
            throw new LengthException('the document has too many nodes');
        }
    }
}
