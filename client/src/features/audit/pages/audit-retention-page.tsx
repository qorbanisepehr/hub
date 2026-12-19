import { t } from "@/lib/i18n";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import IconDatabase from "@tabler/icons-react/icons/IconDatabase";
import { useRetentionPolicies } from "@/features/audit/hooks";
import { AUDIT_CATEGORY_LABELS } from "@/features/audit/constants";
import { PageLayout } from "@/components/layout/page-layout";
import { PageHeader } from "@/components/layout/page-header";
import { ErrorSection } from "@/components/layout/error-section";
import { EmptyState } from "@/components/layout/empty-state";
import { PageSkeleton } from "@/components/layout/page-skeleton";

export function AuditRetentionPage() {
    const { data: policies = [], isLoading, isError } = useRetentionPolicies();

    if (isLoading) {
        return <PageSkeleton />;
    }

    if (isError) {
        return (
            <PageLayout>
                <PageHeader
                    title={t("audit.retention.title")}
                    description={t("audit.retention.description")}
                />
                <ErrorSection />
            </PageLayout>
        );
    }

    return (
        <PageLayout>
            <PageHeader
                title={t("audit.retention.title")}
                description={t("audit.retention.description")}
            />

            <div className="grid gap-4">
                {policies.map((policy) => (
                    <Card key={policy.id}>
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                            <CardTitle className="text-base font-medium">
                                {policy.name}
                            </CardTitle>
                            <div className="flex items-center gap-2">
                                {policy.category && (
                                    <Badge variant="outline">
                                        {AUDIT_CATEGORY_LABELS[policy.category] ?? policy.category}
                                    </Badge>
                                )}
                                <Switch
                                    checked={policy.is_active}
                                    disabled
                                />
                            </div>
                        </CardHeader>
                        <CardContent>
                            <div className="grid gap-2 text-sm text-muted-foreground sm:grid-cols-3">
                                <div>
                                    <span className="font-medium text-foreground">
                                        {t("audit.retention.retention")}:{" "}
                                    </span>
                                    {t("audit.retention.days", {
                                        count: policy.retention_days,
                                    })}
                                </div>
                                {policy.archive_after_days && (
                                    <div>
                                        <span className="font-medium text-foreground">
                                            {t("audit.retention.archive")}:{" "}
                                        </span>
                                        {t("audit.retention.days", {
                                            count: policy.archive_after_days,
                                        })}
                                    </div>
                                )}
                                {policy.event && (
                                    <div>
                                        <span className="font-medium text-foreground">
                                            {t("audit.retention.event")}:{" "}
                                        </span>
                                        {policy.event}
                                    </div>
                                )}
                            </div>
                        </CardContent>
                    </Card>
                ))}

                {policies.length === 0 && (
                    <Card>
                        <CardContent>
                            <EmptyState
                                icon={IconDatabase}
                                message={t("audit.retention.empty")}
                                variant="compact"
                            />
                        </CardContent>
                    </Card>
                )}
            </div>
        </PageLayout>
    );
}
