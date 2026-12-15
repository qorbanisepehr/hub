<?php

namespace App\Domains\Tagging\Requests;

use App\Domains\Tagging\Services\TaggableRegistry;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

/**
 * The taggable identity a tagging write names.
 *
 * Authorization stays where the route put it: `tag.manage` on the route, then
 * the tagged entity's own update permission in the controller - the request
 * only proves the pair is shaped like something the vocabulary knows.
 */
class TaggableRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'taggable_type' => ['required', 'string', Rule::in(app(TaggableRegistry::class)->types())],
            'taggable_id' => ['required', 'integer', 'min:1'],
        ];
    }
}
