import { t } from "@/lib/i18n";

/**
 * The summary run's step vocabulary, and this feature's copy of it.
 *
 * The server sends the keys and nothing else — `preparing`, `prompting`,
 * `calling_model`, `parsing`, `storing` — and this file is where they become
 * Persian. That split is the same one the summary's status words and failure
 * reasons already use, and for the same reason: a string written into an event
 * is read again in whatever language the client is in next year, so it has to
 * be translatable rather than already translated.
 *
 * Unknown keys are shown as themselves rather than dropped. A step added on the
 * server before this file catches up would otherwise vanish silently, and a
 * narration that skips a phase looks like a run that jumped a step.
 */
export const SUMMARY_STEP_LABELS: Readonly<Record<string, string>> = {
    preparing: t("boardMeetings.run.steps.active.preparing"),
    prompting: t("boardMeetings.run.steps.active.prompting"),
    calling_model: t("boardMeetings.run.steps.active.callingModel"),
    parsing: t("boardMeetings.run.steps.active.parsing"),
    storing: t("boardMeetings.run.steps.active.storing"),
};

/** One step's Persian label, falling back to the key it was given. */
export function summaryStepLabel(step: string): string {
    return SUMMARY_STEP_LABELS[step] ?? step;
}

/**
 * A short sentence per step, for the trail.
 *
 * Separate from the label because the label answers "where is it now" — a
 * status line — while a trail answers "what did it just do", and past tense in
 * English is past tense in Persian too. Reusing one string for both would make
 * the trail read as a list of statuses rather than of things that happened.
 */
export const SUMMARY_STEP_DONE_LABELS: Readonly<Record<string, string>> = {
    preparing: t("boardMeetings.run.steps.done.preparing"),
    prompting: t("boardMeetings.run.steps.done.prompting"),
    calling_model: t("boardMeetings.run.steps.done.callingModel"),
    parsing: t("boardMeetings.run.steps.done.parsing"),
    storing: t("boardMeetings.run.steps.done.storing"),
};

export function summaryStepDoneLabel(step: string): string {
    return SUMMARY_STEP_DONE_LABELS[step] ?? step;
}

/**
 * What each phase is waiting on, for the line under the current step.
 *
 * A step label says where the run is; this says what that means for the person
 * watching — whether waiting longer will help, and whether a slow queue or a
 * slow model is the thing in front of them.
 */
export const SUMMARY_STEP_HINTS: Readonly<Record<string, string>> = {
    preparing: t("boardMeetings.run.steps.hints.preparing"),
    prompting: t("boardMeetings.run.steps.hints.prompting"),
    calling_model: t("boardMeetings.run.steps.hints.callingModel"),
    parsing: t("boardMeetings.run.steps.hints.parsing"),
    storing: t("boardMeetings.run.steps.hints.storing"),
};

export function summaryStepHint(step: string): string | null {
    return SUMMARY_STEP_HINTS[step] ?? null;
}