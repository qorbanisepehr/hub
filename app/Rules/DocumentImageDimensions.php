<?php

namespace App\Rules;

use Closure;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Http\UploadedFile;

/**
 * The image-dimension contract a document upload must satisfy — the same
 * checks the manual pipeline ran inside DocumentService (review B11), now a
 * rule any FormRequest can declare:
 *
 *     'file' => [new DocumentImageDimensions($requirement['dimensions'])],
 *
 * The constructor takes the `dimensions` requirement config the section
 * definitions publish (min_width, min_height, max_width, max_height,
 * aspect_ratio — each key optional). Only image files are judged; anything
 * else is another rule's business, exactly like the old guard. An image
 * whose bytes cannot be read is refused outright rather than measured as
 * zero by zero.
 *
 * Every violated constraint reports its own message (the framework allows a
 * rule to call $fail repeatedly), so a caller sees the full bill — the same
 * list of translated messages the shared upload pipeline has always
 * answered 422 with.
 */
class DocumentImageDimensions implements ValidationRule
{
    /**
     * How far the measured ratio may sit from the expected one — the same
     * 5% tolerance the pipeline always allowed.
     */
    private const ASPECT_TOLERANCE = 0.05;

    /**
     * @param  array<string, mixed>  $dimensions  The requirement's `dimensions` config
     */
    public function __construct(
        private readonly array $dimensions,
    ) {}

    public function validate(string $attribute, mixed $value, Closure $fail): void
    {
        if (! $value instanceof UploadedFile) {
            return;
        }

        if (! str_starts_with($value->getMimeType(), 'image/')) {
            return;
        }

        $imageInfo = getimagesize($value->getRealPath());

        if ($imageInfo === false) {
            $fail(__('validation.invalid_image'));

            return;
        }

        [$width, $height] = $imageInfo;

        if (isset($this->dimensions['min_width']) && $width < $this->dimensions['min_width']) {
            $fail(__('validation.min_width', ['width' => $this->dimensions['min_width']]));
        }

        if (isset($this->dimensions['min_height']) && $height < $this->dimensions['min_height']) {
            $fail(__('validation.min_height', ['height' => $this->dimensions['min_height']]));
        }

        if (isset($this->dimensions['max_width']) && $width > $this->dimensions['max_width']) {
            $fail(__('validation.max_width', ['width' => $this->dimensions['max_width']]));
        }

        if (isset($this->dimensions['max_height']) && $height > $this->dimensions['max_height']) {
            $fail(__('validation.max_height', ['height' => $this->dimensions['max_height']]));
        }

        if (isset($this->dimensions['aspect_ratio'])) {
            $actualRatio = $width / $height;
            $expectedRatio = $this->dimensions['aspect_ratio'];

            if (abs($actualRatio - $expectedRatio) > self::ASPECT_TOLERANCE) {
                $fail(__('validation.aspect_ratio', [
                    'ratio' => number_format($expectedRatio, 2),
                ]));
            }
        }
    }
}
