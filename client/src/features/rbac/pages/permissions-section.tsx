import IconPalette from "@tabler/icons-react/icons/IconPalette";

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { t } from "@/lib/i18n";
import { usePermissions } from "@/features/rbac/hooks/use-permissions";
import { EmptyState } from "@/components/layout/empty-state";
import { ErrorSection } from "@/components/layout/error-section";

export function PermissionsSection() {
    const { data, isLoading, isError } = usePermissions();

    return (
        <Card>
            <CardHeader>
                <CardTitle className="flex items-center gap-2">
                    <IconPalette className="size-5" />
                    {t("rbac.permissionGroups.title")}
                </CardTitle>
                {data && (
                    <CardDescription>
                        {t("rbac.permissionGroups.total", { n: data.length })}
                    </CardDescription>
                )}
            </CardHeader>
            <CardContent>
                {isLoading ? (
                    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                        {Array.from({ length: 6 }).map((_, i) => (
                            // oxlint-disable-next-line react/no-array-index-key -- static skeleton placeholders
                            <Skeleton key={i} className="h-40 w-full rounded-lg" />
                        ))}
                    </div>
                ) : isError ? (
                    <ErrorSection icon={IconPalette} />
                ) : !data?.length ? (
                    <EmptyState icon={IconPalette} message={t("rbac.permissionGroups.empty")} />
                ) : (
                    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                        {data.map((group) => (
                            <Card key={group.id}>
                                <CardHeader className="pb-3">
                                    <CardTitle className="text-base">
                                        {group.name}
                                    </CardTitle>
                                    <CardDescription dir="ltr">
                                        {group.slug}
                                    </CardDescription>
                                </CardHeader>
                                <CardContent>
                                    <div className="flex flex-wrap gap-1">
                                        {group.permissions?.map((perm) => (
                                            <Badge key={perm.id} variant="secondary" className="text-xs">
                                                {perm.display_name}
                                            </Badge>
                                        ))}
                                    </div>
                                </CardContent>
                            </Card>
                        ))}
                    </div>
                )}
            </CardContent>
        </Card>
    );
}
