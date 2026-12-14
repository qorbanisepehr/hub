<?php

namespace App\Domains\Settings\Support;

use DOMAttr;
use DOMDocument;
use DOMElement;
use Illuminate\Validation\ValidationException;

/**
 * Allowlist sanitizer for uploaded SVG branding images.
 *
 * Uploaded SVGs end up inlined into the SPA DOM (so they can follow the live
 * brand color via currentColor) and are also reachable as standalone
 * documents through the public image routes. Both paths execute markup, so
 * the file on disk must be safe by construction: sanitize once, at upload
 * time, with a real XML parser — regex filtering is bypassable.
 *
 * Rules:
 * - Only elements from the allowlist survive; everything else (script,
 *   foreignObject, style, animation elements, image/feImage, …) is removed
 *   with its subtree. The XML parser preserves case, so case-variants of
 *   blocked tags (<SCRIPT>) fail the exact-match allowlist too.
 * - Event-handler attributes (on*), style/class (the SVG is inlined into the
 *   host page, so its CSS must never leak into it) and xml:base are dropped.
 * - href / xlink:href survive only as same-document references ("#id");
 *   external URLs and data:/javascript: targets are removed.
 * - Documents carrying a DOCTYPE (entity declarations) or failing to parse
 *   as XML are rejected with a 422.
 */
class SvgSanitizer
{
    private const SVG_NAMESPACE = 'http://www.w3.org/2000/svg';

    /**
     * Structural, shape, text, paint-server and filter elements that cannot
     * reference external resources or execute anything. Deliberately no
     * script, style, foreignObject, image, feImage, a, or SMIL animation
     * elements (animate/set/animateMotion/animateTransform can rewrite href
     * at runtime).
     */
    private const ALLOWED_ELEMENTS = [
        'svg', 'g', 'defs', 'symbol', 'use', 'title', 'desc',
        'path', 'rect', 'circle', 'ellipse', 'line', 'polyline', 'polygon',
        'text', 'tspan', 'textPath',
        'linearGradient', 'radialGradient', 'stop',
        'pattern', 'clipPath', 'mask', 'marker',
        'filter', 'feBlend', 'feColorMatrix', 'feComponentTransfer', 'feComposite',
        'feConvolveMatrix', 'feDiffuseLighting', 'feDisplacementMap', 'feDistantLight',
        'feDropShadow', 'feFlood', 'feFuncA', 'feFuncB', 'feFuncG', 'feFuncR',
        'feGaussianBlur', 'feMerge', 'feMergeNode', 'feMorphology', 'fePointLight',
        'feSpecularLighting', 'feSpotLight', 'feTile', 'feTurbulence',
    ];

    /** Attributes that never survive, independent of the element. */
    private const DROPPED_ATTRIBUTES = ['style', 'class', 'base'];

    /**
     * @throws ValidationException When the markup is not well-formed XML or
     *                             carries a DOCTYPE.
     */
    public static function sanitize(string $svg): string
    {
        $document = self::parse($svg);

        $root = $document->documentElement;

        if ($root === null || $root->localName !== 'svg') {
            self::reject();
        }

        if ($root->namespaceURI !== null && $root->namespaceURI !== self::SVG_NAMESPACE) {
            self::reject();
        }

        if ($root->namespaceURI === null) {
            // Namespace-less markup (hand-written files): upgrade it so the
            // inlined element is a proper SVG element for the HTML parser.
            $root->setAttribute('xmlns', self::SVG_NAMESPACE);
        }

        self::stripDisallowedElements($document);
        self::filterAttributes($document);

        $sanitized = $document->saveXML($root);

        if ($sanitized === false || trim($sanitized) === '') {
            self::reject();
        }

        return $sanitized;
    }

    /**
     * Sanitize without failing: returns null for markup that cannot be
     * cleaned automatically. Used by the resanitizing console command.
     */
    public static function trySanitize(string $svg): ?string
    {
        try {
            return self::sanitize($svg);
        } catch (ValidationException) {
            return null;
        }
    }

    /**
     * Parse as strict XML without network access and without entity
     * substitution; a DOCTYPE means entity declarations, which we refuse.
     */
    private static function parse(string $svg): DOMDocument
    {
        $document = new DOMDocument;

        $internalErrors = libxml_use_internal_errors(true);
        libxml_clear_errors();

        try {
            $loaded = $document->loadXML($svg, LIBXML_NONET);
            $errors = libxml_get_errors();
        } finally {
            libxml_clear_errors();
            libxml_use_internal_errors($internalErrors);
        }

        if ($loaded === false || $errors !== [] || $document->doctype !== null) {
            self::reject();
        }

        return $document;
    }

    private static function stripDisallowedElements(DOMDocument $document): void
    {
        // Snapshot first: removing a parent detaches its children, and the
        // live NodeList would skip entries otherwise.
        $elements = iterator_to_array($document->getElementsByTagName('*'), false);

        foreach ($elements as $element) {
            /** @var DOMElement $element */
            if (! in_array($element->localName, self::ALLOWED_ELEMENTS, true)) {
                $element->parentNode?->removeChild($element);
            }
        }
    }

    private static function filterAttributes(DOMDocument $document): void
    {
        foreach (iterator_to_array($document->getElementsByTagName('*'), false) as $element) {
            /** @var DOMElement $element */
            foreach (iterator_to_array($element->attributes, false) as $attribute) {
                /** @var DOMAttr $attribute */
                if (self::attributeIsUnsafe($attribute)) {
                    $element->removeAttributeNode($attribute);
                }
            }
        }
    }

    private static function attributeIsUnsafe(DOMAttr $attribute): bool
    {
        $local = strtolower($attribute->localName ?? $attribute->nodeName);

        if (str_starts_with($local, 'on')) {
            return true;
        }

        if (in_array($local, self::DROPPED_ATTRIBUTES, true)) {
            return true;
        }

        if ($local === 'href') {
            // Same-document references only ("#gradient", "#shape"); external
            // URLs and data:/javascript: targets never survive.
            return ! str_starts_with(trim($attribute->value), '#');
        }

        return false;
    }

    /**
     * Report the file as invalid so the upload fails with a 422 instead of
     * persisting markup we cannot vouch for.
     */
    private static function reject(): never
    {
        throw ValidationException::withMessages([
            'file' => __('messages.validation.invalid_svg'),
        ]);
    }
}
