import { t } from "@/lib/i18n";

export const MATRIX_MANAGER_TYPES = {
    project: t("rbac.enums.matrixManager.project"),
    functional: t("rbac.enums.matrixManager.functional"),
    technical: t("rbac.enums.matrixManager.technical"),
} as const;

export type MatrixManagerType = keyof typeof MATRIX_MANAGER_TYPES;


export const MATRIX_MANAGER_TYPES_KEYS = [
    "project",
    "functional",
    "technical",
] as const;
export const ROLE_TYPES = {
    system: t("rbac.enums.roleType.system"),
    organization: t("rbac.enums.roleType.organization"),
} as const;

export type RoleType = keyof typeof ROLE_TYPES;

export const EDUCATION_LEVELS = {
    diploma: t("rbac.enums.education.diploma"),
    associate: t("rbac.enums.education.associate"),
    bachelor: t("rbac.enums.education.bachelor"),
    master: t("rbac.enums.education.master"),
    doctorate: t("rbac.enums.education.doctorate"),
} as const;

export type EducationLevel = keyof typeof EDUCATION_LEVELS;

export const EDUCATION_LEVELS_KEYS = [
    "diploma",
    "associate",
    "bachelor",
    "master",
    "doctorate",
] as const;
