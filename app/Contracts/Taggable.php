<?php

namespace App\Contracts;

use App\Domains\Tagging\Models\Tag;
use Illuminate\Database\Eloquent\Relations\MorphToMany;

/**
 * A model the tag vocabulary can be attached to.
 *
 * Tagging owns the mechanism - the vocabulary, the pivot, the attach flow. The
 * tagged entity owns the two facts only it knows: where its tags live, and
 * which permission a retag counts as. Retagging is a write on the tagged
 * entity (P5), so `tag.manage` alone must not be enough.
 */
interface Taggable
{
    /** @return MorphToMany<Tag, $this> */
    public function tags(): MorphToMany;

    public function tagUpdatePermission(): string;
}
