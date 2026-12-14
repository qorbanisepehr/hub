import type { ReactNode } from "react";

import { SectionRow } from "@/components/shared/section-row";
import { SectionCard } from "./section-card";
import { asRecord } from "./shared";
import { useOptionLabel } from "./use-option-label";
import { t } from "@/lib/i18n";

type ContactInfoViewProps = {
    data: Record<string, unknown>;
    title?: string;
    action?: ReactNode;
    extra?: ReactNode;
};

export function ContactInfoView({
    data,
    title = t("employees.sections.contact"),
    action,
    extra,
}: ContactInfoViewProps) {
    const address = asRecord(data.address);
    const provinceLabel = useOptionLabel("province", address.province as string);
    const cityLabel = useOptionLabel("city", address.city as string);

    return (
        <SectionCard title={title} action={action}>
            <div className="divide-y">
                <SectionRow hideEmpty label={t("employees.fields.email")} value={data.email} />
                <SectionRow
                    hideEmpty
                    label={t("employees.profileViews.contact.mobile")}
                    value={data.mobile}
                />
                <SectionRow hideEmpty label={t("employees.profileViews.contact.landline")} value={data.phone} />
                <SectionRow
                    hideEmpty
                    label={t("employees.profileViews.contact.emergency")}
                    value={data.emergency_phone}
                />
                <SectionRow
                    hideEmpty
                    label={t("employees.profileViews.contact.postalCode")}
                    value={address.postal_code}
                />
                <SectionRow
                    hideEmpty
                    label={t("employees.profileViews.contact.province")}
                    value={provinceLabel}
                />
                <SectionRow hideEmpty label={t("employees.profileViews.contact.city")} value={cityLabel} />
                <SectionRow
                    hideEmpty
                    label={t("employees.profileViews.contact.neighborhood")}
                    value={address.neighborhood}
                />
                <SectionRow hideEmpty label={t("employees.profileViews.contact.address")} value={address.address} />
                <SectionRow hideEmpty label={t("employees.profileViews.contact.plaque")} value={address.plaque} />
                <SectionRow hideEmpty label={t("employees.profileViews.contact.floor")} value={address.floor} />
                <SectionRow hideEmpty label={t("employees.profileViews.contact.unit")} value={address.unit} />
            </div>
            {extra}
        </SectionCard>
    );
}
