<?php

namespace App\Domains\Questionnaire\Services;

use App\Domains\Authorization\Services\PermissionAudience;
use App\Models\User;
use Illuminate\Support\Collection;

/**
 * Who hears about a submitted questionnaire: the holders of questionnaire.view.
 *
 * The audience is Questionnaire's decision, not the notification mechanism's:
 * recipients must respect Authorization, so notifications can never become an
 * information-leak channel (41). PermissionAudience answers the RBAC question;
 * this class answers whose answer it is.
 */
final class QuestionnaireSubmittedRecipients
{
    public function __construct(
        private readonly PermissionAudience $audience,
    ) {}

    /**
     * @return Collection<int, User>
     */
    public function resolve(): Collection
    {
        return $this->audience->usersWith('questionnaire.view');
    }
}
