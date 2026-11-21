import type { ReactNode } from "react";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { SectionRow } from "@/components/shared/section-row";
import { toPersianDate } from "@/lib/date-format";
import { t } from "@/lib/i18n";
import { LinkedUserRolesView } from "./linked-user-roles-view";
import {
    employmentLabels,
    statusLabels,
    statusVariants,
} from "@/features/employees/constants";
import type { Employee } from "@/features/employees/types";

type EmploymentInfoViewProps = {
    data: Record<string, unknown>;
    user?: Employee["user"] | null;
    title?: string;
    action?: ReactNode;
    extra?: ReactNode;
};

export function EmploymentInfoView({
    data,
    user,
    title = t("employees.sections.employment"),
    action,
    extra,
}: EmploymentInfoViewProps) {
    const employmentType = data.employment_type as string | undefined;
    const employmentStatus = data.employment_status as string | undefined;

    return (
        <div className="grid gap-6 md:grid-cols-2">
            <Card>
                <CardHeader className="flex flex-row items-center justify-between">
                    <CardTitle>{title}</CardTitle>
                    {action}
                </CardHeader>
                <CardContent className="divide-y">
                    <SectionRow label={t("employees.fields.personnelCode")} value={data.personnel_code} />
                    <SectionRow
                        label={t("employees.fields.employmentType")}
                        value={
                            employmentType
                                ? (employmentLabels[employmentType] ??
                                  employmentType)
                                : "—"
                        }
                    />
                    <SectionRow
                        label={t("employees.fields.hireDate")}
                        value={toPersianDate(
                            data.hire_date as string | null | undefined,
                        )}
                    />
                    <SectionRow
                        label={t("employees.fields.employmentStatus")}
                        value={
                            <Badge
                                variant={
                                    statusVariants[employmentStatus ?? ""] ??
                                    "secondary"
                                }
                            >
                                {statusLabels[employmentStatus ?? ""] ??
                                    employmentStatus}
                            </Badge>
                        }
                    />
                </CardContent>
                {extra}
            </Card>
            {user ? (
                <LinkedUserRolesView user={user} />
            ) : (
                <Card>
                    <CardHeader>
                        <CardTitle>{t("employees.linkedUser.rolesTitle")}</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <p className="text-sm text-muted-foreground">
                            {t("employees.linkedUser.notConnectedView")}
                        </p>
                    </CardContent>
                </Card>
            )}
        </div>
    );
}
