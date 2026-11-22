import { t } from "@/lib/i18n";

/**
 * The presentation half of the server's group keys: the dictionary owns the
 * words, this map owns which snake_case key reads which entry — the value
 * stays the wire contract (an unknown group still falls through to the
 * server's own label or the raw key).
 */
const FORM_OPTION_GROUP_LABELS: Record<string, string> = {
    gender: t("formOptions.groups.gender"),
    blood_group: t("formOptions.groups.bloodGroup"),
    marital_status: t("formOptions.groups.maritalStatus"),
    spouse_employment_status: t("formOptions.groups.spouseEmploymentStatus"),
    military_status: t("formOptions.groups.militaryStatus"),
    employment_type: t("formOptions.groups.employmentType"),
    preferred_workplace: t("formOptions.groups.preferredWorkplace"),
    religion: t("formOptions.groups.religion"),
    religion_sect: t("formOptions.groups.religionSect"),
    cooperation_type: t("formOptions.groups.cooperationType"),
    insurance_type: t("formOptions.groups.insuranceType"),
    physical_condition: t("formOptions.groups.physicalCondition"),
    property_status: t("formOptions.groups.propertyStatus"),
    seniority_level: t("formOptions.groups.seniorityLevel"),
    contract_type: t("formOptions.groups.contractType"),
    termination_reason: t("formOptions.groups.terminationReason"),
    language: t("formOptions.groups.language"),
    country: t("formOptions.groups.country"),
    introduction_method: t("formOptions.groups.introductionMethod"),
    degree: t("formOptions.groups.degree"),
    disability_type: t("formOptions.groups.disabilityType"),
    organizational_rank: t("formOptions.groups.organizationalRank"),
    province: t("formOptions.groups.province"),
    county: t("formOptions.groups.county"),
    district: t("formOptions.groups.district"),
    city: t("formOptions.groups.city"),
    rural_district: t("formOptions.groups.ruralDistrict"),
    village: t("formOptions.groups.village"),
};

export function groupDisplayName(
    group: string,
    groupLabel?: string | null,
): string {
    return FORM_OPTION_GROUP_LABELS[group] ?? groupLabel ?? group;
}
