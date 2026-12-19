import { useCallback, useState } from "react";
import { Link } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import IconPencil from "@tabler/icons-react/icons/IconPencil";

import { Button } from "@/components/ui/button";
import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
    CardDescription,
} from "@/components/ui/card";
import { ActiveBadge } from "@/components/shared/active-badge";
import { useAuth } from "@/features/auth/hooks/use-auth";
import { authKeys } from "@/lib/query-keys";
import { uploadAvatar, deleteAvatar } from "@/features/auth/api";
import { getApiError } from "@/lib/error-utils";
import { AvatarUpload } from "@/components/shared/avatar-upload";
import { RoleSwitcher } from "@/features/auth/components/role-switcher";
import { SectionRow } from "@/components/shared/section-row";
import { PageLayout } from "@/components/layout/page-layout";
import { ErrorPage } from "@/components/layout/error-page";
import { PageHeader } from "@/components/layout/page-header";
import { PageSkeleton } from "@/components/layout/page-skeleton";
import { t } from "@/lib/i18n";

export function ProfilePage() {
    const { user, isLoading } = useAuth();
    const queryClient = useQueryClient();
    const [isAvatarPending, setIsAvatarPending] = useState(false);

    const handleAvatarUpload = useCallback(
        async (file: File) => {
            setIsAvatarPending(true);
            try {
                await uploadAvatar(file);
                await queryClient.invalidateQueries({ queryKey: authKeys.me() });
                toast.success(t("auth.profile.avatarUploaded"));
            } catch (err) {
                toast.error(getApiError(err));
            } finally {
                setIsAvatarPending(false);
            }
        },
        [queryClient],
    );

    const handleAvatarDelete = useCallback(async () => {
        setIsAvatarPending(true);
        try {
            await deleteAvatar();
            await queryClient.invalidateQueries({ queryKey: authKeys.me() });
            toast.success(t("auth.profile.avatarDeleted"));
        } catch (err) {
            toast.error(getApiError(err));
        } finally {
            setIsAvatarPending(false);
        }
    }, [queryClient]);

    if (isLoading) {
        return <PageSkeleton />;
    }

    if (!user) {
        return (
            <ErrorPage
                title={t("auth.profile.loadError")}
                homeTo="/dashboard"
                homeLabel={t("auth.profile.backToDashboard")}
            />
        );
    }

    return (
        <PageLayout>
            <PageHeader
                title={t("auth.profile.title")}
                description={t("auth.profile.description")}
            >
                <Button
                    variant="outline"
                    nativeButton={false}
                    render={<Link to="/profile/edit" />}
                >
                    <IconPencil className="size-4" />
                    {t("auth.profile.editButton")}
                </Button>
            </PageHeader>

            <div className="grid gap-6 md:grid-cols-[280px_1fr]">
                <div className="space-y-6">
                    <Card>
                        <CardContent className="pt-6">
                            <AvatarUpload
                                avatarUrl={user.avatar_url}
                                name={user.name}
                                isPending={isAvatarPending}
                                onUpload={handleAvatarUpload}
                                onDelete={handleAvatarDelete}
                            />
                        </CardContent>
                    </Card>

                    <RoleSwitcher />
                </div>

                <Card>
                    <CardHeader>
                        <CardTitle>{t("auth.profile.personalInfo")}</CardTitle>
                        <CardDescription>
                            {t("auth.profile.personalInfoDescription")}
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="divide-y">
                        <SectionRow
                            label={t("auth.profile.name")}
                            value={user.name}
                        />
                        <SectionRow
                            label={t("auth.profile.email")}
                            value={<span dir="ltr">{user.email}</span>}
                        />
                        <SectionRow
                            label={t("auth.profile.phone")}
                            value={user.phone ? <span dir="ltr">{user.phone}</span> : "—"}
                        />
                        <SectionRow
                            label={t("auth.profile.username")}
                            value={user.username ?? "—"}
                        />
                        <SectionRow
                            label={t("auth.profile.status")}
                            value={<ActiveBadge isActive={user.is_active} />}
                        />
                    </CardContent>
                </Card>
            </div>
        </PageLayout>
    );
}
