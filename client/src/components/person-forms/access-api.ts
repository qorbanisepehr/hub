import { publicApi } from "@/lib/public-api";
import type { GrantPurpose } from "@/lib/grant";

/**
 * The grant/OTP access API shared by the public person banks
 * (questionnaire, CV). Both features' entities expose the same
 * `/{entity}/{uuid}/request-access|exists|verify-access-otp` endpoints; the
 * shared AccessGate component and both features' api modules funnel through
 * these functions.
 */

export interface RequestAccessResponse {
    message: string;
    expires_in: number;
    code_sent?: boolean;
}

export interface VerifyAccessResponse {
    access_token: string;
    expires_in: number;
    message: string;
}

export function requestAccess(entity: string, uuid: string) {
    return publicApi.post<RequestAccessResponse>(
        `/${entity}/${uuid}/request-access`,
    );
}

export function checkAccess(entity: string, uuid: string) {
    return publicApi.get(`/${entity}/${uuid}/exists`);
}

export function verifyAccessOtp(
    entity: string,
    uuid: string,
    otp: string,
    purpose: GrantPurpose = "view",
) {
    return publicApi.post<VerifyAccessResponse>(
        `/${entity}/${uuid}/verify-access-otp`,
        { otp, purpose },
    );
}
