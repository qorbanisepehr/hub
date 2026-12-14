<?php

namespace App\Domains\Auth\Services;

use App\Domains\Auth\Events\LoginFailed;
use App\Models\User;
use Illuminate\Support\Collection;

/**
 * Who hears about a failed sign-in: the account that was targeted.
 *
 * Unlike a permission-based audience this is not a capability question - the
 * alert belongs to the account the attempt was aimed at, not to the person who
 * made it. Two rules therefore apply:
 *
 * - no resolved account (unknown identifier) means no recipient at all, so
 *   there is nobody to tell and no row is written;
 * - the account must be active, mirroring the `is_active` eligibility other
 *   audiences apply - a disabled account is not a takeover target, and
 *   notifying it would produce alerts nobody can act on.
 */
final class LoginFailedRecipients
{
    /**
     * @return Collection<int, User>
     */
    public function resolve(LoginFailed $event): Collection
    {
        if ($event->userId() === null) {
            return collect();
        }

        $user = User::query()
            ->whereKey($event->userId())
            ->where('is_active', true)
            ->first();

        return $user === null ? collect() : collect([$user]);
    }
}
