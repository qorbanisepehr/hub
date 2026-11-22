import { useState } from "react";
import { useParams } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import {
    IconPencil,
    IconMasksTheater,
    IconShieldCheck,
} from "@tabler/icons-react";
import { isAxiosError } from "axios";

import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
    CardDescription,
} from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { t } from "@/lib/i18n";
import { fetchUser } from "@/features/rbac/api";
import { getApiError } from "@/lib/error-utils";
import { RoleBadge } from "@/features/rbac/components/role-badge";
import { UserRoleManager } from "@/features/rbac/components/user-role-manager";
import { EffectivePermissionsView } from "@/features/rbac/components/effective-permissions-view";
import { getUserDisplayName } from "@/lib/user-display";
import { PERMISSIONS } from "@/lib/permissions";
import { ResponsiveDialog } from "@/components/ui/responsive-dialog";
import { EmptyState, ViewSkeleton } from "@/components/layout";
import { ActiveBadge } from "@/components/shared/active-badge";
import { SectionRow } from "@/components/shared/section-row";
import { PageLayout } from "@/components/layout";
import { ErrorPage } from "@/components/layout";
import { PageHeader } from "@/components/layout";
import { userKeys } from "@/lib/query-keys";

export function UserViewPage() {
    const { userId } = useParams({ from: "/protected/users/$userId" });
    const [rolesOpen, setRolesOpen] = useState(false);

    const {
        data: user,
        isLoading,
        isError,
        error,
        refetch,
    } = useQuery({
        queryKey: userKeys.detail(Number(userId)),
        queryFn: async () => {
            const { data } = await fetchUser(Number(userId));
            return data.data;
        },
    });

    if (isLoading) {
        return <ViewSkeleton leftRows={4} rightRows={2} />;
    }

    if (isError) {
        const status = isAxiosError(error) ? error.response?.status : undefined;

        return (
            <ErrorPage
                status={status}
                title={getApiError(error) ?? undefined}
                homeTo="/users"
                homeLabel={t("rbac.shared.backToList")}
            />
        );
    }

    if (!user) {
        return (
            <ErrorPage
                status={404}
                title={t("rbac.users.notFound")}
                homeTo="/users"
                homeLabel={t("rbac.shared.backToList")}
            />
        );
    }

    const displayName = getUserDisplayName(user);

    return (
        <PageLayout>
            <PageHeader
                title={displayName}
                description={user.email}
                backTo="/users"
                actions={[
                    {
                        label: t("common.edit"),
                        icon: <IconPencil className="size-4" />,
                        href: `/users/${user.id}/edit`,
                        permission: [PERMISSIONS.USER_UPDATE],
                    },
                    {
                        label: t("rbac.users.manageRoles"),
                        icon: <IconMasksTheater className="size-4" />,
                        onClick: () => setRolesOpen(true),
                        permission: PERMISSIONS.USER_ASSIGN_ROLES,
                    },
                ]}
            />

            <div className="grid gap-6 md:grid-cols-2">
                <Card>
                    <CardHeader>
                        <div className="flex items-center gap-3">
                            <Avatar size="lg">
                                <AvatarImage src={user.avatar_url ?? undefined} alt={displayName} />
                                <AvatarFallback>
                                    {displayName.split(" ").map((w) => w[0]).slice(0, 2).join("").toUpperCase()}
                                </AvatarFallback>
                            </Avatar>
                            <div className="space-y-0.5">
                                <CardTitle>{displayName}</CardTitle>
                                <div className="flex items-center gap-2">
                                    {user.employee && (
                                        <Badge variant="outline">{t("rbac.users.employeeBadge")}</Badge>
                                    )}
                                    <ActiveBadge isActive={user.is_active} />
                                </div>
                            </div>
                        </div>
                        <CardDescription>{t("rbac.users.identityDescription")}</CardDescription>
                    </CardHeader>
                    <CardContent className="divide-y">
                        <SectionRow label={t("rbac.fields.name")} value={displayName} />
                        {user.employee?.personnel_code && (
                            <SectionRow
                                label={t("rbac.fields.personnelCode")}
                                value={<span dir="ltr">{user.employee.personnel_code}</span>}
                            />
                        )}
                        <SectionRow
                            label={t("rbac.fields.email")}
                            value={<span dir="ltr">{user.email}</span>}
                        />
                        <SectionRow label={t("rbac.fields.phone")} value={user.phone ?? "—"} />
                        <SectionRow label={t("rbac.fields.username")} value={user.username ?? "—"} />
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                            <IconMasksTheater className="size-5" />
                            {t("rbac.fields.roles")}
                        </CardTitle>
                        <CardDescription>{t("rbac.users.rolesCardDescription")}</CardDescription>
                    </CardHeader>
                    <CardContent>
                        {user.roles?.length ? (
                            <div className="flex flex-wrap gap-2">
                                {user.roles.map((role) => (
                                    <RoleBadge
                                        key={role.id}
                                        role={role}
                                        active={user.active_role?.id === role.id}
                                        showActiveLabel
                                    />
                                ))}
                            </div>
                        ) : (
                            <EmptyState
                                icon={IconMasksTheater}
                                message={t("rbac.shared.noRoleAssigned")}
                                variant="compact"
                            />
                        )}
                    </CardContent>
                </Card>
            </div>

            <Card>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                        <IconShieldCheck className="size-5" />
                        {t("rbac.effectivePermissions.title")}
                    </CardTitle>
                    <CardDescription>
                        {t("rbac.effectivePermissions.description")}
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    <EffectivePermissionsView userId={user.id} />
                </CardContent>
            </Card>

            <ResponsiveDialog
                open={rolesOpen}
                onOpenChange={setRolesOpen}
                title={t("rbac.users.manageRolesTitle")}
                description={t("rbac.users.manageRolesDialogDescription", { name: displayName })}
            >
                <UserRoleManager
                    userId={user.id}
                    onRolesChanged={() => refetch()}
                />
            </ResponsiveDialog>
        </PageLayout>
    );
}
