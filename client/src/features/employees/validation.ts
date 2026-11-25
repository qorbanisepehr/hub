import { z } from "zod";

import {
    buildPersonalInfoSchemas,
    type PersonalInfoOptions,
} from "@/components/person-forms/schemas/personal-info.schema";
import { contactInfoFieldSchema } from "@/components/person-forms/schemas/contact-info.schema";
import { employmentFieldSchema } from "@/components/person-forms/schemas/employment.schema";
import { educationFieldSchema } from "@/components/person-forms/schemas/education.schema";
import { workExperienceFieldSchema } from "@/components/person-forms/schemas/work-experience.schema";
import { skillsFieldSchema } from "@/components/person-forms/schemas/skills.schema";
import { trainingFieldSchema } from "@/components/person-forms/schemas/training.schema";
import { additionalInfoFieldSchema } from "@/components/person-forms/schemas/additional-info.schema";
import { email, mobile } from "@/lib/field-rules";
import {
    buildValidateSubmitData,
    type SubmitValidationResult,
} from "@/lib/submit-validation";
import { requiredText } from "@/lib/zod-primitives";
import { t } from "@/lib/i18n";
import { socialInsuranceSubmitSchema } from "./schemas/social-insurance.schema";
import { dependentsSubmitSchema } from "./schemas/dependents.schema";
import { documentInquiriesSubmitSchema } from "./schemas/document-inquiries.schema";
import { contractsSubmitSchema } from "./schemas/contracts.schema";
import { financialSubmitSchema } from "./schemas/financial.schema";
import { supplementaryInsuranceSubmitSchema } from "./schemas/supplementary-insurance.schema";

export type SubmitOptions = {
    personal_info: PersonalInfoOptions;
};

// The shared questionnaire schema keeps employment fields draft-optional. The
// personnel code is the one employment field that must survive a completed
// profile (NOT NULL, unique column), so it is required here at submit time.
const employeeEmploymentSchema = employmentFieldSchema.extend({
    personnel_code: requiredText(t("employees.validation.personnelCodeRequiredOnSubmit"), 50),
});

export function buildSubmitSchema(options: SubmitOptions) {
    const { personalInfoFieldSchema } = buildPersonalInfoSchemas(
        options.personal_info,
    );

    return z.object({
        first_name: requiredText(t("employees.validation.firstNameRequiredOnSubmit"), 100),
        last_name: requiredText(t("employees.validation.lastNameRequiredOnSubmit"), 100),
        // Unlike the CV, the employee's contact info is not OTP-gated, so the
        // email is a plain required field at submit time (structural saves are
        // draft-safe and allow leaving it empty).
        email: email(),
        mobile: mobile(),
        personal_info: personalInfoFieldSchema,
        contact_info: contactInfoFieldSchema,
        employment: employeeEmploymentSchema,
        education: educationFieldSchema,
        work_experience: workExperienceFieldSchema,
        social_insurance: socialInsuranceSubmitSchema,
        contracts: contractsSubmitSchema,
        financial: financialSubmitSchema,
        supplementary_insurance: supplementaryInsuranceSubmitSchema,
        skills: skillsFieldSchema,
        training: trainingFieldSchema,
        additional_info: additionalInfoFieldSchema,
        dependents: dependentsSubmitSchema,
        document_inquiries: documentInquiriesSubmitSchema,
    });
}

export type SubmitFormData = z.infer<ReturnType<typeof buildSubmitSchema>>;

/**
 * Build a submit validator from fetched options. Pass `undefined` while the
 * options are still loading: the validator then reports no errors (so the
 * profile doesn't flash spurious errors) and callers gate submission on
 * `optionsReady` instead.
 */
export function buildSubmitValidator(
    options: SubmitOptions | undefined,
): (data: unknown) => SubmitValidationResult {
    return buildValidateSubmitData(
        options ? buildSubmitSchema(options) : undefined,
    );
}
