<?php

use App\Support\Exports\Templates\FileTemplateLibrary;
use App\Support\Exports\Templates\FileTemplateStore;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use PhpOffice\PhpWord\IOFactory;
use PhpOffice\PhpWord\PhpWord;

/**
 * An UploadedFile that counts how often its size was read. The inspector
 * reads the size at the top of every inspect() — and nothing else in the
 * replace flow does — so the count IS the number of times the archive was
 * opened and parsed.
 */
class CountingUploadedFile extends UploadedFile
{
    public int $sizeReads = 0;

    public function getSize(): int|false
    {
        $this->sizeReads++;

        return parent::getSize();
    }
}

/**
 * The template library's address validation (review B8): the domain and
 * the format every library endpoint is addressed by are validated like
 * the upload's, because an unrecognized value used to sink silently — an
 * unknown format fell back to Word and looked like a filter that worked,
 * an unknown domain listed nothing and looked like an empty library.
 */
describe('the template library address validation', function () {
    beforeEach(function () {
        Storage::fake('local');

        $this->library = app(FileTemplateLibrary::class);
        $this->store = app(FileTemplateStore::class);
    });

    /** A real docx upload. */
    $upload = function (string $filename, ?string $text = 'متن') {
        $phpWord = new PhpWord;
        $phpWord->addSection()->addText($text ?? 'متن');

        $path = tempnam(sys_get_temp_dir(), 'api-').'.docx';
        IOFactory::createWriter($phpWord, 'Word2007')->save($path);

        return new UploadedFile($path, $filename, null, null, true);
    };

    it('refuses an unknown format instead of silently listing Word', function () use ($upload) {
        $reader = createUserWithPermissions(['export-template.view']);

        $this->library->upload($upload('official.docx', '{{title}}'), 'docx', 'boardmeeting', 'رسمی');

        // Before B8 this was a 200 carrying the Word templates — a typo in the
        // format param looked exactly like a filter that matched.
        $this->actingAs($reader)
            ->getJson('/api/templates?format=word')
            ->assertStatus(422)
            ->assertJsonValidationErrors('format');
    });

    it('refuses an unknown domain instead of silently listing nothing', function () use ($upload) {
        $reader = createUserWithPermissions(['export-template.view']);

        $this->library->upload($upload('official.docx', '{{title}}'), 'docx', 'boardmeeting', 'رسمی');

        // Before B8 this was a 200 with an empty list — an unknown domain was
        // indistinguishable from an empty library.
        $this->actingAs($reader)
            ->getJson('/api/templates?domain=employees')
            ->assertStatus(422)
            ->assertJsonValidationErrors('domain');
    });

    it('validates the address a replacement is posted to like every other read', function () use ($upload) {
        $manager = createUserWithPermissions(['export-template.manage']);

        $template = $this->library->upload($upload('official.docx', '{{title}}'), 'docx', 'boardmeeting', 'رسمی');

        // The replacement's own file is fine; the FORMAT it is addressed by is
        // not — a 422 about the address, not a 404 that hides the cause.
        $this->actingAs($manager)
            ->post('/api/templates/'.$template->slug().'/file?format=doc', [
                'file' => $upload('official.docx'),
            ])
            ->assertStatus(422)
            ->assertJsonValidationErrors('format');
    });
});

/**
 * The replacement inspection (review B8): the library's replace() inspects
 * the file once — the row's new size and the response's inspection payload
 * come from the same single opening. The old flow inspected twice: once
 * inside replace(), once more in the controller for the response.
 */
describe('the replacement inspection', function () {
    beforeEach(function () {
        Storage::fake('local');

        $this->library = app(FileTemplateLibrary::class);
    });

    it('inspects a replacement once, for the row and the response', function () {
        $manager = createUserWithPermissions(['export-template.manage', 'export-template.view']);

        $phpWord = new PhpWord;
        $phpWord->addSection()->addText('نسخهٔ قبلی');
        $seedPath = tempnam(sys_get_temp_dir(), 'api-').'.docx';
        IOFactory::createWriter($phpWord, 'Word2007')->save($seedPath);

        $template = $this->library->upload(
            new UploadedFile($seedPath, 'letterhead.docx', null, null, true),
            'docx',
            'boardmeeting',
            'سربرگ',
        );

        $replacementWord = new PhpWord;
        $replacementWord->addSection()->addText('نسخهٔ تازه {{title}}');
        $replacementPath = tempnam(sys_get_temp_dir(), 'api-').'.docx';
        IOFactory::createWriter($replacementWord, 'Word2007')->save($replacementPath);

        $replacement = new CountingUploadedFile($replacementPath, 'letterhead.docx', null, null, true);

        $this->actingAs($manager)
            ->post('/api/templates/'.$template->slug().'/file?format=docx', [
                'file' => $replacement,
            ])
            ->assertOk()
            ->assertJsonPath('data.slug', $template->slug())
            ->assertJsonPath('inspection.placeholders', ['title']);

        // One size read == one inspect() == one opening of the archive. The
        // double inspect B8 removed read the file's size twice.
        expect($replacement->sizeReads)->toBe(1);
    });
});
