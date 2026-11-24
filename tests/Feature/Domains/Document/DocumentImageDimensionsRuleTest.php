<?php

use App\Domains\Document\Services\DocumentService;
use App\Rules\DocumentImageDimensions;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Validator;

/*
|--------------------------------------------------------------------------
| B11 regression — one dimension contract, two doors
|--------------------------------------------------------------------------
|
| The image-dimension checks used to be a private branch of
| DocumentService::validateDocument(): usable only through the shared
| upload pipeline, invisible to FormRequests. They are now the
| DocumentImageDimensions rule — the same object a FormRequest can declare
| on a `file` attribute — and the pipeline consumes that same rule, so the
| constraint has one implementation and both consumption shapes agree.
|
| These tests pin the FormRequest door (Validator::make with the rule),
| the "one message per violated constraint" answer both doors give, the
| 5% aspect tolerance, the skip for non-image files, the refusal of bytes
| that claim to be an image but cannot be read as one, and the coherence
| of the service pipeline's answer with the rule's own messages.
|
*/

it('passes a compliant image through the validator, as a FormRequest would', function () {
    $file = UploadedFile::fake()->image('photo.jpg', 640, 480);

    $validator = Validator::make(['file' => $file], [
        'file' => [new DocumentImageDimensions([
            'min_width' => 600,
            'min_height' => 400,
            'max_width' => 1000,
            'max_height' => 800,
            'aspect_ratio' => 4 / 3,
        ])],
    ]);

    expect($validator->fails())->toBeFalse();
});

it('reports every violated constraint, not only the first', function () {
    $file = UploadedFile::fake()->image('photo.jpg', 200, 100);

    $validator = Validator::make(['file' => $file], [
        'file' => [new DocumentImageDimensions([
            'min_width' => 300,
            'min_height' => 400,
            'max_height' => 90,
        ])],
    ]);

    expect($validator->fails())->toBeTrue()
        ->and($validator->errors()->get('file'))->toEqual([
            __('validation.min_width', ['width' => 300]),
            __('validation.min_height', ['height' => 400]),
            __('validation.max_height', ['height' => 90]),
        ]);
});

it('keeps the 5% aspect tolerance and names the expected ratio', function () {
    // 640/480 = 1.333…; expected 1.30 sits inside the tolerance → accepted.
    $compliant = UploadedFile::fake()->image('ok.jpg', 640, 480);

    expect(Validator::make(['file' => $compliant], [
        'file' => [new DocumentImageDimensions(['aspect_ratio' => 1.3])],
    ])->fails())->toBeFalse();

    // 640/480 = 1.333…; expected 1.5 sits outside the tolerance → refused,
    // and the message names the expectation, formatted to two decimals.
    $offender = UploadedFile::fake()->image('off.jpg', 640, 480);

    $validator = Validator::make(['file' => $offender], [
        'file' => [new DocumentImageDimensions(['aspect_ratio' => 1.5])],
    ]);

    expect($validator->fails())->toBeTrue()
        ->and($validator->errors()->get('file'))->toEqual([
            __('validation.aspect_ratio', ['ratio' => number_format(1.5, 2)]),
        ]);
});

it('ignores files that are not images — that is another rule\'s business', function () {
    $file = UploadedFile::fake()->createWithContent('report.pdf', '%PDF-1.4 report body');

    $validator = Validator::make(['file' => $file], [
        'file' => [new DocumentImageDimensions(['min_width' => 500])],
    ]);

    expect($validator->fails())->toBeFalse();
});

it('refuses bytes that claim to be an image but cannot be read as one', function () {
    // A PNG signature with a truncated IHDR chunk: the sniffer sees an
    // image, the parser cannot — exactly the partially-written file the
    // guard exists for (it used to be measured as zero by zero).
    $file = UploadedFile::fake()->createWithContent(
        'broken.png',
        "\x89PNG\r\n\x1a\n\x00\x00\x00\x0DIHDR\x08\x06\x00\x00",
    );

    $validator = Validator::make(['file' => $file], [
        'file' => [new DocumentImageDimensions(['min_width' => 500])],
    ]);

    expect($validator->fails())->toBeTrue()
        ->and($validator->errors()->get('file'))->toEqual([
            __('validation.invalid_image'),
        ]);
});

it('answers through the service pipeline with the same messages the rule produces', function () {
    $file = UploadedFile::fake()->image('photo.jpg', 200, 100);

    $messages = app(DocumentService::class)->validateDocument($file, [
        'dimensions' => [
            'min_width' => 300,
            'min_height' => 400,
        ],
    ]);

    // The pipeline's list shape and the rule's validator-bag shape are the
    // same messages — one implementation behind both doors.
    expect($messages)->toEqual([
        __('validation.min_width', ['width' => 300]),
        __('validation.min_height', ['height' => 400]),
    ]);
});
