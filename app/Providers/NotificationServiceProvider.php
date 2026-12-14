<?php

namespace App\Providers;

use App\Domains\Auth\Events\LoginFailed;
use App\Domains\Auth\Listeners\NotifyAccountOwnerOfFailedLogin;
use App\Domains\BoardMeeting\Events\MeetingSummaryGenerated;
use App\Domains\BoardMeeting\Listeners\NotifySummaryRequesterOfRun;
use App\Domains\Questionnaire\Events\QuestionnaireSubmitted;
use App\Domains\Questionnaire\Listeners\NotifyQuestionnaireViewers;
use Illuminate\Support\Facades\Event;
use Illuminate\Support\ServiceProvider;

/**
 * Wires business events to their notification listeners.
 *
 * Each domain owns the listener that turns its event into a notification
 * dispatch, so the policy sits with the event's owner. The Notification domain
 * supplies the mechanism only. Every listener defers to after-commit, so only
 * committed business data ever produces notifications.
 */
final class NotificationServiceProvider extends ServiceProvider
{
    public function boot(): void
    {
        Event::listen(QuestionnaireSubmitted::class, NotifyQuestionnaireViewers::class);
        Event::listen(LoginFailed::class, NotifyAccountOwnerOfFailedLogin::class);
        Event::listen(MeetingSummaryGenerated::class, NotifySummaryRequesterOfRun::class);
    }
}
