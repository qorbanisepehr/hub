import { useCallback, useMemo, useState } from "react";

import { StepperContent } from "@/components/reui/stepper";
import {
    useWizardState,
    useWizardSubmit,
    SectionedProfileWizard,
    SubmitValidationWatcher,
} from "@/components/wizards";
import type { SubmitValidationStatus } from "@/components/wizards";
import {
    saveQuestionnaireSection,
    submitQuestionnaire,
} from "@/features/questionnaire/api";
import { cleanServerSection } from "@/lib/form-utils";
import { questionnaireKeys } from "@/lib/query-keys";
import {
    WIZARD_STEPS,
    QUESTIONNAIRE_VALIDATION_SECTIONS,
    QUESTIONNAIRE_DOC_REQUIREMENTS,
} from "@/features/questionnaire/constants";
import { useQuestionnaireDocuments } from "@/features/questionnaire/hooks/use-questionnaire-documents";
import { useQuestionnaireSubmitOptions } from "@/features/questionnaire/hooks/use-questionnaire-submit-options";
import { buildSubmitValidator } from "@/features/questionnaire/validation";
import { useSectionForm } from "@/hooks/use-section-form";
import { validateDocumentRequirements } from "@/lib/validation-helpers";
import type {
    Questionnaire,
    QuestionnaireFormApi,
} from "@/features/questionnaire/types";
import { t } from "@/lib/i18n";
import {
    defaultPersonalInfo,
    toPersonalInfoPayload,
} from "@/components/person-forms/schemas/personal-info.schema";
import {
    defaultContactInfo,
    toContactInfoPayload,
} from "@/components/person-forms/schemas/contact-info.schema";
import { defaultEducation } from "@/components/person-forms/schemas/education.schema";
import { defaultWorkExperience } from "@/components/person-forms/schemas/work-experience.schema";
import { defaultSkills } from "@/components/person-forms/schemas/skills.schema";
import { defaultTraining } from "@/components/person-forms/schemas/training.schema";
import { defaultAdditionalInfo } from "@/components/person-forms/schemas/additional-info.schema";
import { defaultJobRequest } from "@/features/questionnaire/schemas/job-request.schema";

import { PersonalInfoSection } from "@/components/person-forms/sections/personal-info-section";
import { ContactInfoSection } from "./sections/contact-info-section";
import { EducationSection } from "@/components/person-forms/sections/education-section";
import { WorkExperienceSection } from "@/components/person-forms/sections/work-experience-section";
import { SkillsSection } from "@/components/person-forms/sections/skills-section";
import { TrainingSection } from "@/components/person-forms/sections/training-section";
import { AdditionalInfoSection } from "@/components/person-forms/sections/additional-info-section";
import { JobRequestSection } from "./sections/job-request-section";
import { DocumentsSection } from "./sections/documents-section";
import { ReviewSection } from "./sections/review-section";

type QuestionnaireWizardProps = {
    questionnaire: Questionnaire;
};

type WizardFormValues = {
    first_name?: string;
    last_name?: string;
    email?: string;
    mobile?: string;
    personal_info?: unknown;
    contact_info?: unknown;
    [key: string]: unknown;
};

/**
 * Build the wizard's default values from a questionnaire. The server is the
 * source of truth after every section save, so this is also used to reset the
 * form from the save response instead of re-reading possibly stale local state.
 */
function buildDefaultValues(questionnaire: Questionnaire): WizardFormValues {
    return {
        first_name: questionnaire.first_name ?? "",
        last_name: questionnaire.last_name ?? "",
        email: questionnaire.email ?? "",
        mobile: questionnaire.mobile ?? "",
        personal_info: { ...defaultPersonalInfo(), ...cleanServerSection(questionnaire.personal_info) },
        contact_info: { ...defaultContactInfo(), ...cleanServerSection(questionnaire.contact_info) },
        education: { ...defaultEducation(), ...cleanServerSection(questionnaire.education) },
        work_experience:
            { ...defaultWorkExperience(), ...cleanServerSection(questionnaire.work_experience) },
        skills: { ...defaultSkills(), ...cleanServerSection(questionnaire.skills) },
        training: { ...defaultTraining(), ...cleanServerSection(questionnaire.training) },
        additional_info:
            { ...defaultAdditionalInfo(), ...cleanServerSection(questionnaire.additional_info) },
        job_request: { ...defaultJobRequest(), ...cleanServerSection(questionnaire.job_request) },
    };
}

const SECTION_PAYLOAD_BUILDERS: Record<
    string,
    (values: WizardFormValues) => Record<string, unknown>
> = {
    personal_info: toPersonalInfoPayload,
    contact_info: toContactInfoPayload,
};

/**
 * Extract the data payload for a given wizard step key from the full form values.
 */
function extractSectionData(
    values: WizardFormValues,
    sectionKey: string,
): Record<string, unknown> {
    const builder = SECTION_PAYLOAD_BUILDERS[sectionKey];
    if (builder) {
        return builder(values);
    }
    if (sectionKey in values) {
        return (
            (values[sectionKey] as Record<string, unknown> | undefined) ?? {}
        );
    }
    return {};
}

export function QuestionnaireWizard({
    questionnaire,
}: QuestionnaireWizardProps) {
    const { currentStep, goToStep: setStep } = useWizardState(WIZARD_STEPS);

    const { form, saveMutation, persistSection, isDirty, isSectionDirty, syncDefaults } = useSectionForm<
        Questionnaire,
        WizardFormValues
    >({
        entity: questionnaire,
        buildDefaultValues,
        extractSectionData,
        saveSection: (section, data) =>
            saveQuestionnaireSection(questionnaire.uuid, section, data),
        detailQueryKey: () => questionnaireKeys.detail(questionnaire.uuid),
        sectionTopLevelKeys: {
            personal_info: ["first_name", "last_name"],
            contact_info: ["email", "mobile"],
        },
    });

    const { submitOptions, optionsReady } = useQuestionnaireSubmitOptions();

    const validateSubmit = useMemo(
        () => buildSubmitValidator(submitOptions),
        [submitOptions],
    );

    const handlePersist = useCallback(() => {
        const sectionKey = WIZARD_STEPS[currentStep]?.key;
        if (!sectionKey || sectionKey === "summary" || sectionKey === "documents") {
            return;
        }
        persistSection(sectionKey);
    }, [currentStep, persistSection]);

    const [validationStatus, setValidationStatus] =
        useState<SubmitValidationStatus>(() => ({
            isValid: validateSubmit(form.state.values).success,
            isPending: false,
        }));
    const isValidationPending = validationStatus.isPending;
    const validationSuccess = validationStatus.isValid && !isValidationPending;

    const { documents, isLoading: documentsLoading } = useQuestionnaireDocuments(
        questionnaire.uuid,
    );

    const { submitErrors, submitMutation, handleSubmit, handleValidateClick } =
        useWizardSubmit({
            form,
            isDirty,
            optionsReady,
            validateSubmit,
            getCurrentSectionKey: () => WIZARD_STEPS[currentStep]?.key ?? "",
            validationSections: QUESTIONNAIRE_VALIDATION_SECTIONS,
            guards: [
                {
                    errors: () =>
                        questionnaire.email_verified
                            ? []
                            : [t("questionnaire.wizard.emailUnverified")],
                },
                {
                    errors: () =>
                        questionnaire.mobile_verified
                            ? []
                            : [t("questionnaire.wizard.mobileUnverified")],
                },
            ],
            getDocumentErrors: () =>
                documentsLoading
                    ? []
                    : validateDocumentRequirements(
                          documents,
                          QUESTIONNAIRE_DOC_REQUIREMENTS,
                      ),
            reviewStepLabel: t("questionnaire.steps.summary"),
            submit: {
                submitFn: () => submitQuestionnaire(questionnaire.uuid),
                detailQueryKey: () => questionnaireKeys.detail(questionnaire.uuid),
                successMessage: t("questionnaire.wizard.submitSuccess"),
                errorFallback: t("questionnaire.wizard.submitError"),
            },
        });

    const canSubmit =
        optionsReady &&
        validationSuccess &&
        questionnaire.email_verified &&
        questionnaire.mobile_verified &&
        questionnaire.status === "draft";

    const goToStep = async (step: number) => {
        const sectionKey = WIZARD_STEPS[currentStep]?.key;
        if (
            sectionKey &&
            sectionKey !== "summary" &&
            sectionKey !== "documents" &&
            isSectionDirty(sectionKey)
        ) {
            const data = extractSectionData(form.state.values, sectionKey);
            await saveMutation.mutateAsync({ section: sectionKey, data });
        }
        setStep(step);
    };

    return (
        <SectionedProfileWizard
            steps={WIZARD_STEPS}
            currentStep={currentStep}
            onStepChange={goToStep}
            isDirty={isDirty}
            savePending={saveMutation.isPending}
            saveError={saveMutation.error}
            submitPending={submitMutation.isPending}
            submitErrors={submitErrors}
            onPersist={handlePersist}
            onValidate={handleValidateClick}
            onSubmit={handleSubmit}
            canSubmit={canSubmit}
            labels={{
                prevStep: t("questionnaire.wizard.prevStep"),
                nextStep: t("questionnaire.wizard.nextStep"),
                finalSubmit: t("questionnaire.wizard.finalSubmit"),
            }}
            submitNote={
                <p className="text-xs text-muted-foreground">
                    {!questionnaire.mobile_verified &&
                        t("questionnaire.wizard.mobileUnverifiedNote")}
                    {!questionnaire.email_verified &&
                        t("questionnaire.wizard.emailUnverifiedNote")}
                    {!isValidationPending &&
                        !validationSuccess &&
                        t("questionnaire.wizard.requiredIncomplete")}
                </p>
            }
        >
            <SubmitValidationWatcher
                form={form}
                validateSubmit={validateSubmit}
                onStatusChange={setValidationStatus}
            />
            <StepperContent index={0}>
                <PersonalInfoSection
                    form={form as unknown as QuestionnaireFormApi}
                    uuid={questionnaire.uuid}
                    onDefaultsSynced={syncDefaults}
                />
            </StepperContent>

            <StepperContent index={1}>
                <ContactInfoSection form={form as unknown as QuestionnaireFormApi} questionnaire={questionnaire} />
            </StepperContent>

            <StepperContent index={2}>
                <EducationSection form={form as unknown as QuestionnaireFormApi} uuid={questionnaire.uuid} onPersist={handlePersist} />
            </StepperContent>

            <StepperContent index={3}>
                <WorkExperienceSection form={form as unknown as QuestionnaireFormApi} uuid={questionnaire.uuid} onPersist={handlePersist} />
            </StepperContent>

            <StepperContent index={4}>
                <SkillsSection form={form as unknown as QuestionnaireFormApi} uuid={questionnaire.uuid} onPersist={handlePersist} />
            </StepperContent>

            <StepperContent index={5}>
                <TrainingSection form={form as unknown as QuestionnaireFormApi} uuid={questionnaire.uuid} onPersist={handlePersist} />
            </StepperContent>

            <StepperContent index={6}>
                <AdditionalInfoSection form={form as unknown as QuestionnaireFormApi} onPersist={handlePersist} />
            </StepperContent>

            <StepperContent index={7}>
                <JobRequestSection form={form as unknown as QuestionnaireFormApi} />
            </StepperContent>

            <StepperContent index={8}>
                <DocumentsSection uuid={questionnaire.uuid} />
            </StepperContent>

            <StepperContent index={9}>
                <ReviewSection
                    form={form as unknown as QuestionnaireFormApi}
                    questionnaire={questionnaire}
                    onNavigateToStep={goToStep}
                />
            </StepperContent>
        </SectionedProfileWizard>
    );
}
