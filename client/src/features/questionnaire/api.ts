import { api } from "@/lib/api";
import { publicApi } from "@/lib/public-api";
import type { PaginatedResponse, PaginatedListParams } from "@/lib/types";
import type {
    Questionnaire,
    InitQuestionnaireResponse,
    SaveQuestionnaireResponse,
} from "./types";

// The grant/OTP access trio shared with the CV bank lives in the shared
// person-forms module; re-exported here so questionnaire pages keep one api
// entry point.
export {
    requestAccess,
    checkAccess,
    verifyAccessOtp,
} from "@/components/person-forms/access-api";
export type {
    RequestAccessResponse,
    VerifyAccessResponse,
} from "@/components/person-forms/access-api";

const QUESTIONNAIRE_ENTITY = "questionnaire";

export function initQuestionnaire(data: {
    first_name: string;
    last_name: string;
    email: string;
    mobile: string;
}) {
    return api.post<InitQuestionnaireResponse>("/questionnaire/init", data);
}

export function verifyInitOtp(uuid: string, otp: string) {
    return api.post<{
        data: Questionnaire;
        message: string;
        access_token?: string;
        expires_in?: number;
    }>(
        "/questionnaire/verify-init-otp",
        { uuid, otp },
    );
}

export function resendInitOtp(uuid: string) {
    return api.post<{ message: string; expires_in: number; code_sent?: boolean }>(
        `/questionnaire/pending/${uuid}/send-otp`,
    );
}

export function getQuestionnaire(uuid: string) {
    return publicApi.get<{ data: Questionnaire }>(`/questionnaire/${uuid}`, {
        grant: { entity: QUESTIONNAIRE_ENTITY, uuid, purpose: "view" },
    });
}

export function saveQuestionnaireSection(
    uuid: string,
    section: string,
    data: Record<string, unknown>,
) {
    return publicApi.put<SaveQuestionnaireResponse>(
        `/questionnaire/${uuid}/sections/${section}`,
        data,
        {
            grant: { entity: QUESTIONNAIRE_ENTITY, uuid, purpose: "edit" },
        },
    );
}

export function sendMobileOtp(uuid: string, mobile: string) {
    // The grant header authorizes contact changes; plain re-verification
    // of the stored mobile works without it.
    return publicApi.post<{ message: string; expires_in: number; code_sent?: boolean }>(
        `/questionnaire/${uuid}/send-mobile-otp`,
        { mobile },
        { grant: { entity: QUESTIONNAIRE_ENTITY, uuid, purpose: "edit" } },
    );
}

export function sendEmailOtp(uuid: string, email: string) {
    return publicApi.post<{ message: string; expires_in: number; code_sent?: boolean }>(
        `/questionnaire/${uuid}/send-email-otp`,
        { email },
        { grant: { entity: QUESTIONNAIRE_ENTITY, uuid, purpose: "edit" } },
    );
}

export function verifyMobileOtp(uuid: string, otp: string) {
    return api.post<{ data: Questionnaire; message: string }>(
        `/questionnaire/${uuid}/verify-mobile-otp`,
        { otp }
    );
}

export function verifyEmailOtp(uuid: string, otp: string) {
    return api.post<{ data: Questionnaire; message: string }>(
        `/questionnaire/${uuid}/verify-email-otp`,
        { otp }
    );
}

export function submitQuestionnaire(uuid: string) {
    return publicApi.post<{ data: Questionnaire; message: string }>(
        `/questionnaire/${uuid}/submit`,
        undefined,
        {
            grant: { entity: QUESTIONNAIRE_ENTITY, uuid, purpose: "edit" },
        },
    );
}

export function fetchQuestionnaires(
    params?: PaginatedListParams & {
        filter?: string;
        status?: string;
        status_not?: string;
        gender?: string;
        marital_status?: string;
        employment_type?: string;
        currently_employed?: boolean;
        mobile_verified?: boolean;
        email_verified?: boolean;
        date_from?: string;
        date_to?: string;
    },
) {
    return api.get<PaginatedResponse<Questionnaire>>("/questionnaires", { params });
}

export function getQuestionnaireDetail(id: number) {
    return api.get<{ data: Questionnaire }>(
        `/questionnaires/${id}`
    );
}

/**
 * The printable questionnaire document (PDF/Word) for one submitted
 * record; the endpoint resolves the uuid or the numeric id and is gated
 * like the management detail view.
 */
export function fetchQuestionnaireDocument(
    questionnaire: number | string,
    format: "pdf" | "docx" = "pdf",
) {
    return api.get(`/questionnaires/${questionnaire}/document`, {
        params: { format },
        responseType: "blob",
    });
}
