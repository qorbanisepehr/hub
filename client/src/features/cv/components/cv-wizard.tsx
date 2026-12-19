import { useCallback, useMemo, useState } from "react";
import { useStore } from "@tanstack/react-form";

import { StepperContent } from "@/components/reui/stepper";
import {
    useWizardState,
    useWizardSubmit,
    SectionedProfileWizard,
    SubmitValidationWatcher,
} from "@/components/wizards";
import type { SubmitValidationStatus } from "@/components/wizards";
import { saveCvSection, submitCv } from "@/features/cv/api";
import { t } from "@/lib/i18n";
import { cleanServerSection } from "@/lib/form-utils";
import {
    CV_WIZARD_STEPS,
    CV_VALIDATION_SECTIONS,
    CV_DOC_REQUIREMENTS,
} from "@/features/cv/constants";
import { useCvDocuments } from "@/features/cv/hooks/use-cv-documents";
import { useCvSubmitOptions } from "@/features/cv/hooks/use-cv-submit-options";
import { buildSubmitValidator } from "@/features/cv/validation";
import { useSectionForm } from "@/hooks/use-section-form";
import { validateDocumentRequirements } from "@/lib/validation-helpers";
import { cvKeys } from "@/lib/query-keys";
import type { Cv, CvFormApi } from "@/features/cv/types";

import { PersonalInfoSection } from "./sections/personal-info-section";
import { ContactInfoSection } from "./sections/contact-info-section";
import { EducationSection } from "./sections/education-section";
import { WorkExperienceSection } from "./sections/work-experience-section";
import { SkillsSection } from "./sections/skills-section";
import { TrainingSection } from "./sections/training-section";
import { AdditionalInfoSection } from "./sections/additional-info-section";
import { DocumentsSection } from "./sections/documents-section";
import { ReviewSection } from "./sections/review-section";

type CvWizardProps = {
    cv: Cv;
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
 * Build the wizard's default values from a CV. The server is the source of
 * truth after every section save, so this is also used to reset the form
 * from the save response instead of re-reading possibly stale local state.
 */
function buildDefaultValues(cv: Cv): WizardFormValues {
    return {
        first_name: cv.first_name ?? "",
        last_name: cv.last_name ?? "",
        email: cv.email ?? "",
        mobile: cv.mobile ?? "",
        personal_info: {
            gender: "",
            birth_date: "",
            marital_status: "",
            military_status: {
                status: "",
                organization: "",
                from: "",
                to: "",
                reason: "",
            },
            id_number: "",
            birth_place: "",
            birth_certificate_number: "",
            ...cleanServerSection(cv.personal_info),
        },
        contact_info: {
            phone: "",
            emergency_phone: "",
            address: {
                postal_code: "",
                province: "",
                city: "",
                address: "",
                plaque: "",
                floor: "",
                unit: "",
                neighborhood: "",
            },
            ...cleanServerSection(cv.contact_info),
        },
        education: {
            education_records: [],
            is_student: false,
            student_degree: "",
            student_field: "",
            student_university: "",
            student_country: "",
            student_city: "",
            student_semester: null,
            passed_units: null,
            remaining_units: null,
            student_gpa: "",
            study_start: "",
            expected_graduation: "",
            thesis_submitted: false,
            student_thesis_title: "",
            free_days_per_week: null,
            education_description: "",
            ...cleanServerSection(cv.education),
        },
        work_experience: {
            work_experiences: [],
            achievements: "",
            allow_contact_previous_managers: false,
            contact_restriction_description: "",
            ...cleanServerSection(cv.work_experience),
        },
        skills: {
            languages: [],
            certificates: [],
            special_skills: [],
            software_skills: { specialized: [], general: [] },
            ...cleanServerSection(cv.skills),
        },
        training: {
            training_courses: [],
            professional_memberships: "",
            researches: [],
            ...cleanServerSection(cv.training),
        },
        additional_info: {
            hobbies: "",
            references: [],
            strengths_and_improvements: "",
            ...cleanServerSection(cv.additional_info),
        },
    };
}

/**
 * Extract the data payload for a given wizard step key from the full form values.
 */
function extractSectionData(
    values: WizardFormValues,
    sectionKey: string,
): Record<string, unknown> {
    switch (sectionKey) {
        case "personal_info": {
            // Spread the JSONB section first so the top-level identity fields
            // win: the JSONB copy of first_name/last_name is stale and must
            // never overwrite what the user just typed.
            const personalInfo =
                (values.personal_info as Record<string, unknown> | undefined) ?? {};
            return {
                ...personalInfo,
                first_name: values.first_name,
                last_name: values.last_name,
            };
        }
        case "contact_info": {
            // Same rule as personal_info: email/mobile live on the real
            // columns, so the JSONB copy must not override the typed values.
            const contactInfo =
                (values.contact_info as Record<string, unknown> | undefined) ?? {};
            return {
                ...contactInfo,
                email: values.email,
                mobile: values.mobile,
            };
        }
        default:
            if (sectionKey in values) {
                return (values[sectionKey] as Record<string, unknown> | undefined) ?? {};
            }
            return {};
    }
}

export function CvWizard({ cv }: CvWizardProps) {
    const { currentStep, goToStep: setStep } = useWizardState(CV_WIZARD_STEPS);

    const { form, saveMutation, persistSection, isDirty, isSectionDirty, syncDefaults } = useSectionForm<
        Cv,
        WizardFormValues
    >({
        entity: cv,
        buildDefaultValues,
        extractSectionData,
        saveSection: (section, data) => saveCvSection(cv.uuid, section, data),
        detailQueryKey: () => cvKeys.detail(cv.uuid),
        sectionTopLevelKeys: {
            personal_info: ["first_name", "last_name"],
            contact_info: ["email", "mobile"],
        },
    });

    const handlePersist = useCallback(() => {
        const sectionKey = CV_WIZARD_STEPS[currentStep]?.key;
        if (
            !sectionKey ||
            sectionKey === "summary" ||
            sectionKey === "documents"
        ) {
            return;
        }
        persistSection(sectionKey);
    }, [currentStep, persistSection]);

    const { submitOptions, optionsReady } = useCvSubmitOptions();

    const validateSubmit = useMemo(
        () => buildSubmitValidator(submitOptions),
        [submitOptions],
    );

    const [validationStatus, setValidationStatus] =
        useState<SubmitValidationStatus>(() => ({
            isValid: validateSubmit(form.state.values).success,
            isPending: false,
        }));
    const isValidationPending = validationStatus.isPending;
    const validationSuccess = validationStatus.isValid && !isValidationPending;

    const email = useStore(form.store, (state) => state.values.email);
    const { documents, isLoading: documentsLoading } = useCvDocuments(cv.uuid);

    // Email stays optional on a CV; when filled it must be OTP-verified.
    const emailIsSettled = !cv.email || cv.email_verified || email === "";

    const { submitErrors, submitMutation, handleSubmit, handleValidateClick } =
        useWizardSubmit({
            form,
            isDirty,
            optionsReady,
            validateSubmit,
            getCurrentSectionKey: () => CV_WIZARD_STEPS[currentStep]?.key ?? "",
            validationSections: CV_VALIDATION_SECTIONS,
            guards: [
                {
                    errors: () =>
                        cv.mobile_verified
                            ? []
                            : [t("cv.wizard.mobileUnverified")],
                },
                {
                    errors: () =>
                        cv.email &&
                        !cv.email_verified &&
                        form.state.values.email !== ""
                            ? [t("cv.wizard.emailUnverified")]
                            : [],
                },
            ],
            getDocumentErrors: () =>
                documentsLoading
                    ? []
                    : validateDocumentRequirements(
                          documents,
                          CV_DOC_REQUIREMENTS,
                      ),
            reviewStepLabel: t("cv.wizard.reviewStepLabel"),
            submit: {
                submitFn: () => submitCv(cv.uuid),
                detailQueryKey: () => cvKeys.detail(cv.uuid),
                successMessage: t("cv.wizard.submitSuccess"),
                errorFallback: t("cv.wizard.submitError"),
            },
        });

    const canSubmit =
        optionsReady &&
        validationSuccess &&
        cv.mobile_verified &&
        emailIsSettled &&
        (cv.status === "draft" || cv.status === "rejected");

    const goToStep = async (step: number) => {
        const sectionKey = CV_WIZARD_STEPS[currentStep]?.key;
        if (
            sectionKey &&
            sectionKey !== "summary" &&
            sectionKey !== "documents" &&
            isSectionDirty(sectionKey)
        ) {
            const data = extractSectionData(form.state.values, sectionKey);
            await saveMutation.mutateAsync({
                section: sectionKey,
                data,
            });
        }
        setStep(step);
    };

    return (
        <SectionedProfileWizard
            steps={CV_WIZARD_STEPS}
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
                prevStep: t("cv.wizard.prevStep"),
                nextStep: t("cv.wizard.nextStep"),
                finalSubmit: t("cv.wizard.finalSubmit"),
            }}
            submitNote={
                <p className="text-xs text-muted-foreground">
                    {!cv.mobile_verified &&
                        t("cv.wizard.mobileUnverifiedNote")}
                    {cv.email &&
                        !cv.email_verified &&
                        email !== "" &&
                        t("cv.wizard.emailUnverifiedNote")}
                    {!isValidationPending &&
                        !validationSuccess &&
                        t("cv.wizard.requiredIncomplete")}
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
                    form={form as unknown as CvFormApi}
                    cv={cv}
                    uuid={cv.uuid}
                    onDefaultsSynced={syncDefaults}
                />
            </StepperContent>

            <StepperContent index={1}>
                <ContactInfoSection form={form as unknown as CvFormApi} cv={cv} />
            </StepperContent>

            <StepperContent index={2}>
                <EducationSection
                    form={form as unknown as CvFormApi}
                    uuid={cv.uuid}
                    onPersist={handlePersist}
                />
            </StepperContent>

            <StepperContent index={3}>
                <WorkExperienceSection
                    form={form as unknown as CvFormApi}
                    uuid={cv.uuid}
                    onPersist={handlePersist}
                />
            </StepperContent>

            <StepperContent index={4}>
                <SkillsSection
                    form={form as unknown as CvFormApi}
                    uuid={cv.uuid}
                    onPersist={handlePersist}
                />
            </StepperContent>

            <StepperContent index={5}>
                <TrainingSection
                    form={form as unknown as CvFormApi}
                    uuid={cv.uuid}
                    onPersist={handlePersist}
                />
            </StepperContent>

            <StepperContent index={6}>
                <AdditionalInfoSection
                    form={form as unknown as CvFormApi}
                    onPersist={handlePersist}
                />
            </StepperContent>

            <StepperContent index={7}>
                <DocumentsSection uuid={cv.uuid} />
            </StepperContent>

            <StepperContent index={8}>
                <ReviewSection
                    form={form as unknown as CvFormApi}
                    cv={cv}
                    onNavigateToStep={goToStep}
                />
            </StepperContent>
        </SectionedProfileWizard>
    );
}
