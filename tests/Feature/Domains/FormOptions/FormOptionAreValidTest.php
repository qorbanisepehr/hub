<?php

use App\Domains\FormOptions\Models\FormOption;
use App\Domains\FormOptions\Services\FormOptionService;

/*
|--------------------------------------------------------------------------
| B1 regression — FormOptionService::areValid
|--------------------------------------------------------------------------
|
| areValid() compared the number of matched option rows against the raw
| array length, so a repeated-but-valid value was rejected: two rows of
| input naming the same valid option matched one row in the table and
| failed the equality. The comparison now runs against the distinct
| value list; repetition is the caller's business, validity is ours.
|
*/

describe('FormOptionService::areValid', function () {
    it('accepts a valid value that appears more than once', function () {
        FormOption::create([
            'group' => 'military_status',
            'value' => 'exempt',
            'label' => 'معاف',
            'sort_order' => 0,
            'is_active' => true,
        ]);

        $service = app(FormOptionService::class);

        expect($service->areValid('military_status', ['exempt', 'exempt']))->toBeTrue()
            ->and($service->areValid('military_status', ['exempt', 'exempt', 'exempt']))->toBeTrue();
    });

    it('still rejects a mix of valid and invalid values', function () {
        FormOption::create([
            'group' => 'military_status',
            'value' => 'exempt',
            'label' => 'معاف',
            'sort_order' => 0,
            'is_active' => true,
        ]);

        expect(app(FormOptionService::class)->areValid('military_status', ['exempt', 'missing-option']))
            ->toBeFalse();
    });

    it('ignores inactive options even when their values match', function () {
        FormOption::create([
            'group' => 'military_status',
            'value' => 'exempt',
            'label' => 'معاف',
            'sort_order' => 0,
            'is_active' => false,
        ]);

        expect(app(FormOptionService::class)->areValid('military_status', ['exempt', 'exempt']))
            ->toBeFalse();
    });

    it('keeps accepting an empty list', function () {
        expect(app(FormOptionService::class)->areValid('military_status', []))->toBeTrue();
    });
});
