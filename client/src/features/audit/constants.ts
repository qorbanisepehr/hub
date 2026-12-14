import { t } from "@/lib/i18n";
import {
    Icon,
    IconClipboardList,
    IconDownload,
    IconFingerprintScan,
    IconFolders,
    IconForms,
    IconGavel,
    IconUserKey,
    IconUsers,
    IconSparkles,
} from "@tabler/icons-react";
import {
    badgeVariants,
    type VariantProps,
} from "@/components/ui/badge";
import type { AuditCategory } from "./types";

export const AUDIT_CATEGORY_LABELS: Record<AuditCategory, string> = {
    auth: t("audit.categories.auth"),
    authorization: t("audit.categories.authorization"),
    employee: t("audit.categories.employee"),
    document: t("audit.categories.document"),
    questionnaire: t("audit.categories.questionnaire"),
    workflow: t("audit.categories.workflow"),
    boardmeeting: t("audit.categories.boardmeeting"),
    ai: t("audit.categories.ai"),
    audit: t("audit.categories.audit"),
};

/**
 * Badge variant per audit category, typed from the component itself so a
 * variant rename or removal breaks the build here instead of silently drifting.
 */
export const AUDIT_CATEGORY_VARIANTS: Record<
    AuditCategory,
    VariantProps<typeof badgeVariants>["variant"]
> = {
    auth: "success",
    authorization: "secondary",
    employee: "secondary",
    document: "secondary",
    questionnaire: "secondary",
    workflow: "secondary",
    boardmeeting: "secondary",
    ai: "secondary",
    audit: "secondary",
};
export const AUDIT_CATEGORY_ICONS: Record<AuditCategory, Icon> = {
    auth: IconUserKey,
    authorization: IconFingerprintScan,
    employee: IconUsers,
    document: IconFolders,
    questionnaire: IconForms,
    workflow: IconDownload,
    boardmeeting: IconGavel,
    ai: IconSparkles,
    audit: IconClipboardList,
};

export const AUDIT_EVENT_LABELS: Record<string, string> = {
    // Auth
    "auth.login.success": t("audit.events.loginSuccess"),
    "auth.login.failed": t("audit.events.loginFailed"),
    "auth.logout": t("audit.events.logout"),
    // Authorization
    "authorization.role.assigned": t("audit.events.roleAssigned"),
    "authorization.role.removed": t("audit.events.roleRemoved"),
    "authorization.role.switched": t("audit.events.roleSwitched"),
    // Employee
    "employee.created": t("audit.events.employeeCreated"),
    "employee.updated": t("audit.events.employeeUpdated"),
    "employee.deleted": t("audit.events.employeeDeleted"),
    // Document
    "document.uploaded": t("audit.events.documentUploaded"),
    "document.deleted": t("audit.events.documentDeleted"),
    "document.restored": t("audit.events.documentRestored"),
    "document.downloaded": t("audit.events.documentDownloaded"),
    // Questionnaire
    "questionnaire.submitted": t("audit.events.questionnaireSubmitted"),
    // AI registry
    "ai.provider.changed": t("audit.events.aiProviderChanged"),
    "ai.model.changed": t("audit.events.aiModelChanged"),
    "ai.agent.bound": t("audit.events.aiAgentBound"),
};

export const AUDIT_ACTOR_TYPE_LABELS: Record<string, string> = {
    user: t("audit.actorTypes.user"),
    system: t("audit.actorTypes.system"),
};

export const AUDIT_PER_PAGE_OPTIONS = [15, 25, 50, 100];
