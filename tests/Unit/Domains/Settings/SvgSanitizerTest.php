<?php

use App\Domains\Settings\Support\SvgSanitizer;
use Illuminate\Validation\ValidationException;
use Tests\TestCase;

uses(TestCase::class);

it('keeps clean structural markup intact', function () {
    $svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><g><path fill="#000000" d="M0 0h100v100H0z"/></g></svg>';

    expect(SvgSanitizer::sanitize($svg))->toBe($svg);
});

it('keeps internal href references', function () {
    $svg = '<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 10 10"><defs><linearGradient id="g"><stop offset="0" stop-color="#fff"/></linearGradient></defs><path fill="url(#g)" d="M0 0h10v10z"/><use xlink:href="#x"/></svg>';

    expect(SvgSanitizer::sanitize($svg))->toContain('url(#g)')
        ->toContain('xlink:href="#x"');
});

it('removes script elements with their content', function () {
    $svg = '<svg xmlns="http://www.w3.org/2000/svg"><path d="M0 0"/><script>alert(1)</script></svg>';

    expect(SvgSanitizer::sanitize($svg))->not->toContain('script')
        ->not->toContain('alert');
});

it('removes case-variant script elements', function () {
    $svg = '<svg xmlns="http://www.w3.org/2000/svg"><SCRIPT>alert(1)</SCRIPT></svg>';

    expect(SvgSanitizer::sanitize($svg))->not->toContain('SCRIPT')
        ->not->toContain('alert');
});

it('removes foreignObject with its subtree', function () {
    $svg = '<svg xmlns="http://www.w3.org/2000/svg"><foreignObject><div xmlns="http://www.w3.org/1999/xhtml"><img src="x" onerror="alert(1)"/></div></foreignObject><path d="M0 0"/></svg>';

    $sanitized = SvgSanitizer::sanitize($svg);

    expect($sanitized)->not->toContain('foreignObject')
        ->not->toContain('onerror')
        ->toContain('<path');
});

it('removes inline event handlers', function () {
    $svg = '<svg xmlns="http://www.w3.org/2000/svg" onload="alert(1)"><path d="M0 0" onclick="alert(2)"/></svg>';

    $sanitized = SvgSanitizer::sanitize($svg);

    expect($sanitized)->not->toContain('onload')
        ->not->toContain('onclick')
        ->toContain('<path');
});

it('removes external and unsafe href targets but keeps fragment refs', function () {
    $svg = '<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink"><use xlink:href="https://evil.example/steal.svg#x"/><use href="data:image/svg+xml;base64,PHN2Zz4="/><use href="#local"/><a href="javascript:alert(1)"><path d="M0 0"/></a></svg>';

    $sanitized = SvgSanitizer::sanitize($svg);

    expect($sanitized)->not->toContain('evil.example')
        ->not->toContain('data:image')
        ->not->toContain('javascript:')
        ->not->toContain('<a ')
        ->toContain('href="#local"');
});

it('removes style elements and attributes so host-page CSS cannot leak', function () {
    $svg = '<svg xmlns="http://www.w3.org/2000/svg"><style>body{background:url(//evil/x)}</style><path d="M0 0" style="fill:red" class="hidden"/></svg>';

    $sanitized = SvgSanitizer::sanitize($svg);

    expect($sanitized)->not->toContain('<style')
        ->not->toContain('style=')
        ->not->toContain('class=')
        ->toContain('<path');
});

it('removes smil animation elements', function () {
    $svg = '<svg xmlns="http://www.w3.org/2000/svg"><path d="M0 0"/><animate attributeName="href" values="javascript:alert(1)"/></svg>';

    expect(SvgSanitizer::sanitize($svg))->not->toContain('animate');
});

it('removes image and feImage elements', function () {
    $svg = '<svg xmlns="http://www.w3.org/2000/svg"><image href="https://evil.example/x.png"/><filter><feImage href="https://evil.example/y.png"/></filter></svg>';

    $sanitized = SvgSanitizer::sanitize($svg);

    expect($sanitized)->not->toContain('<image')
        ->not->toContain('feImage')
        ->not->toContain('evil.example');
});

it('rejects malformed xml', function () {
    SvgSanitizer::sanitize('<svg xmlns="http://www.w3.org/2000/svg"><path');
})->throws(ValidationException::class);

it('rejects documents with a doctype', function () {
    $svg = '<!DOCTYPE svg [<!ENTITY xxe SYSTEM "file:///etc/passwd">]><svg xmlns="http://www.w3.org/2000/svg"><text>&xxe;</text></svg>';

    SvgSanitizer::sanitize($svg);
})->throws(ValidationException::class);

it('rejects non-svg roots', function () {
    SvgSanitizer::sanitize('<html xmlns="http://www.w3.org/1999/xhtml"><body>x</body></html>');
})->throws(ValidationException::class);

it('upgrades namespace-less svg roots', function () {
    $svg = SvgSanitizer::sanitize('<svg viewBox="0 0 10 10"><path d="M0 0"/></svg>');

    expect($svg)->toContain('xmlns="http://www.w3.org/2000/svg"');
});

it('keeps filter and gradient vocabulary', function () {
    $svg = '<svg xmlns="http://www.w3.org/2000/svg"><defs><filter id="f"><feGaussianBlur stdDeviation="2"/><feMerge><feMergeNode/></feMerge></filter><radialGradient id="r"><stop offset="0"/></radialGradient></defs><text font-family="Vazirmatn">HR</text></svg>';

    expect(SvgSanitizer::sanitize($svg))->toContain('feGaussianBlur')
        ->toContain('radialGradient')
        ->toContain('font-family');
});
