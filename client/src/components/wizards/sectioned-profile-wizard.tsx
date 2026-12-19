import type { ReactNode } from "react";
import IconLoader2 from "@tabler/icons-react/icons/IconLoader2";
import IconChecks from "@tabler/icons-react/icons/IconChecks";
import IconArrowRight from "@tabler/icons-react/icons/IconArrowRight";
import IconArrowLeft from "@tabler/icons-react/icons/IconArrowLeft";
import IconSend from "@tabler/icons-react/icons/IconSend";
import IconClipboardCheck from "@tabler/icons-react/icons/IconClipboardCheck";

import { Button } from "@/components/ui/button";
import { ErrorBanner } from "@/components/layout/error-banner";
import { UnsavedChangesDialog } from "@/components/layout/unsaved-changes-dialog";
import {
    Stepper,
    StepperNav,
    StepperItem,
    StepperTrigger,
    StepperIndicator,
    StepperTitle,
    StepperDescription,
    StepperPanel,
} from "@/components/reui/stepper";
import { t } from "@/lib/i18n";
import { getApiError } from "@/lib/error-utils";

import { SubmitErrors } from "./submit-errors";
import { StepperNavResponsive } from "./stepper-nav-responsive";
import type { WizardStep } from "./use-wizard-state";

type SectionedProfileWizardLabels = {
    prevStep: string;
    nextStep: string;
    finalSubmit: string;
};

type SectionedProfileWizardProps = {
    /** Ordered step definitions; the last step hosts the final submit. */
    steps: readonly WizardStep[];
    currentStep: number;
    /**
     * Navigate to a step. Features wrap this to flush the dirty current
     * section before moving (the shell only renders the rail/buttons).
     */
    onStepChange: (step: number) => void;
    /** The `StepperContent` list for each step index. */
    children: ReactNode;
    isDirty: boolean;
    savePending: boolean;
    saveError: unknown;
    submitPending: boolean;
    submitErrors: string[];
    onPersist: () => void;
    onValidate: () => void;
    onSubmit: () => void;
    canSubmit: boolean;
    /** Feature-owned step labels (i18n keys live in the feature dictionary). */
    labels: SectionedProfileWizardLabels;
    /** Rendered under the final submit when `canSubmit` is false. */
    submitNote?: ReactNode;
    /** Fallback for the save-error banner; defaults to the shared unknown error. */
    errorFallback?: string;
};

/**
 * The shared stepper shell for the sectioned profile wizards (CV,
 * questionnaire). It owns everything the two features used to duplicate
 * line-for-line: the unsaved-changes guard, the responsive stepper rail
 * (desktop rail + mobile dropdown), the panel slot for the section content,
 * the save/validate/prev/next navigation bar, the final-submit block, the
 * save-error banner and the submit-error list.
 *
 * Features keep their domain wiring — `useSectionForm`, `useWizardSubmit`,
 * the section components and the canSubmit guards — and pass the translated
 * labels plus the optional "why can't I submit" note.
 */
export function SectionedProfileWizard({
    steps,
    currentStep,
    onStepChange,
    children,
    isDirty,
    savePending,
    saveError,
    submitPending,
    submitErrors,
    onPersist,
    onValidate,
    onSubmit,
    canSubmit,
    labels,
    submitNote,
    errorFallback,
}: SectionedProfileWizardProps) {
    const isLastStep = currentStep === steps.length - 1;
    const busy = savePending || submitPending;

    return (
        <div className="space-y-6" dir="rtl">
            <UnsavedChangesDialog isDirty={isDirty} isSubmitting={busy} />

            <Stepper value={currentStep} onValueChange={onStepChange}>
                <StepperNavResponsive
                    steps={steps}
                    value={currentStep}
                    onValueChange={onStepChange}
                >
                    <StepperNav className="mb-4 gap-5">
                        {steps.map((step, index) => (
                            <StepperItem
                                key={step.id}
                                index={index}
                                className="relative flex-1 items-start"
                            >
                                <StepperTrigger className="flex w-full grow flex-col items-start justify-center gap-3.5 cursor-pointer">
                                    <StepperIndicator className="bg-border data-[state=active]:bg-primary data-[state=completed]:bg-primary h-1 w-full rounded-full" />
                                    <div className="flex flex-col items-start text-start">
                                        <StepperTitle className="group-data-[state=inactive]/step:text-muted-foreground text-start font-semibold">
                                            {step.label}
                                        </StepperTitle>
                                        <StepperDescription className="text-start">
                                            {step.description}
                                        </StepperDescription>
                                    </div>
                                </StepperTrigger>
                            </StepperItem>
                        ))}
                    </StepperNav>
                </StepperNavResponsive>

                <StepperPanel>{children}</StepperPanel>
            </Stepper>

            {saveError ? (
                <ErrorBanner
                    message={
                        getApiError(saveError) ??
                        (errorFallback ?? t("errors.unknownTitle"))
                    }
                />
            ) : null}
            <SubmitErrors errors={submitErrors} />

            {/* Navigation */}
            <div className="flex items-center justify-between">
                <div>
                    {currentStep > 0 && (
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => onStepChange(currentStep - 1)}
                            disabled={busy}
                        >
                            <IconArrowRight className="size-4 ms-1 ltr:-scale-x-100" />
                            {labels.prevStep}
                        </Button>
                    )}
                </div>

                <div className="flex gap-2">
                    {!isLastStep && (
                        <Button
                            type="button"
                            variant="outline"
                            onClick={onPersist}
                            disabled={busy || !isDirty}
                        >
                            {savePending ? (
                                <IconLoader2 className="size-4 animate-spin" />
                            ) : (
                                <IconChecks className="size-4" />
                            )}
                            {t("common.save")}
                        </Button>
                    )}

                    {!isLastStep && (
                        <Button
                            type="button"
                            variant="outline"
                            onClick={onValidate}
                        >
                            <IconClipboardCheck className="size-4" />
                            {t("forms.validationTitle")}
                        </Button>
                    )}

                    {!isLastStep && (
                        <Button
                            type="button"
                            onClick={() => onStepChange(currentStep + 1)}
                            disabled={busy}
                        >
                            {labels.nextStep}
                            <IconArrowLeft className="size-4 me-1 ltr:-scale-x-100" />
                        </Button>
                    )}

                    {isLastStep && (
                        <div className="flex flex-col items-end gap-1">
                            <WizardSubmitButton
                                pending={submitPending}
                                disabled={!canSubmit}
                                onClick={onSubmit}
                                label={labels.finalSubmit}
                            />
                            {!canSubmit && submitNote}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}

type WizardSubmitButtonProps = {
    pending: boolean;
    disabled: boolean;
    onClick: () => void;
    label: string;
};

/**
 * The final-submit button shared by every sectioned profile shell — the two
 * stepper wizards and the employee tab shell. Owns the send icon, the
 * pending spinner and the pending/disabled gating.
 */
export function WizardSubmitButton({
    pending,
    disabled,
    onClick,
    label,
}: WizardSubmitButtonProps) {
    return (
        <Button
            type="button"
            onClick={onClick}
            disabled={pending || disabled}
        >
            {pending ? (
                <IconLoader2 className="size-4 animate-spin" />
            ) : (
                <IconSend className="size-4" />
            )}
            {label}
        </Button>
    );
}
