import type { SectionFormApi } from "@/types/form-types";

import type { GrantPurpose } from "@/lib/grant";
import type {
    PersonalInfo,
    ContactInfo,
    Education,
    WorkExperience,
    Skills,
    Training,
    AdditionalInfo,
} from "@/components/person-forms/types";

export type { GrantPurpose };

export interface Questionnaire {
    id: number;
    uuid: string;
    status: "draft" | "submitted" | "reviewed";
    version: number;
    first_name: string;
    last_name: string;
    email: string;
    mobile: string;
    personal_info: PersonalInfo | null;
    contact_info: ContactInfo | null;
    education: Education | null;
    work_experience: WorkExperience | null;
    skills: Skills | null;
    training: Training | null;
    additional_info: AdditionalInfo | null;
    job_request: JobRequestData | null;
    mobile_verified: boolean;
    email_verified: boolean;
    created_at: string;
    updated_at: string;
}

export interface JobRequestData {
    employment_type: string;
    expected_monthly_salary: number | null;
    minimum_hours_per_month: number | null;
    expected_hourly_salary: number | null;
    submitted_resume_before: boolean;
    interviewed_before: boolean;
    other_information: string;
    accept_information: boolean;
    preferred_workplace: string[];
    job_priority_1: string;
    job_priority_2: string;
    currently_employed: boolean;
    available_start_date: string;
}

export interface ReviewData {
    review_department: string;
    reviewer_name: string;
    reviewer_title: string;
    review_date: string;
    initial_review_result: string;
}

export interface InitQuestionnaireResponse {
    data: {
        uuid: string;
    };
    message: string;
    requires_otp: true;
    code_sent: boolean;
    expires_in: number;
}

export interface SaveQuestionnaireResponse {
    data: Questionnaire;
    message: string;
}

export interface VerifyQuestionnaireResponse {
    data: Questionnaire;
    message: string;
}

export type QuestionnaireFormApi = SectionFormApi;
