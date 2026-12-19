import { useCallback, useState } from "react";
import { Link } from "@tanstack/react-router";
import { useForm, useStore } from "@tanstack/react-form";
import { useQueryClient } from "@tanstack/react-query";
import { z } from "zod";
import { toast } from "sonner";
import IconChecks from "@tabler/icons-react/icons/IconChecks";
import IconLoader2 from "@tabler/icons-react/icons/IconLoader2";
import IconLock from "@tabler/icons-react/icons/IconLock";

import { Button } from "@/components/ui/button";
import { getApiError } from "@/lib/error-utils";
import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
    CardDescription,
} from "@/components/ui/card";
import { useAuth } from "@/features/auth/hooks/use-auth";
import { authKeys } from "@/lib/query-keys";
import {
    updateProfile,
    uploadAvatar,
    deleteAvatar,
    changePassword,
} from "@/features/auth/api";
import { AvatarUpload } from "@/components/shared/avatar-upload";
import { FormTextField } from "@/components/forms/form-fields";
import { PasswordField } from "@/features/auth/components/password-field";
import { ErrorBanner } from "@/components/layout/error-banner";
import { UnsavedChangesDialog } from "@/components/layout/unsaved-changes-dialog";
import { PageLayout } from "@/components/layout/page-layout";
import { PageHeader } from "@/components/layout/page-header";
import { PageSkeleton } from "@/components/layout/page-skeleton";
import { ErrorPage } from "@/components/layout/error-page";
import { t } from "@/lib/i18n";

const profileSchema = z.object({
    name: z
        .string()
        .trim()
        .min(1, t("auth.profileEdit.validation.nameRequired"))
        .max(255, t("auth.profileEdit.validation.nameMax")),
    email: z
        .string()
        .trim()
        .min(1, t("auth.profileEdit.validation.emailRequired"))
        .email(t("auth.profileEdit.validation.emailInvalid")),
    phone: z
        .string()
        .trim()
        .max(20, t("auth.profileEdit.validation.usernameMax"))
        .or(z.literal("")),
});

const passwordSchema = z
    .object({
        current_password: z.string().min(
            1,
            t("auth.profileEdit.validation.currentPasswordRequired"),
        ),
        password: z.string().min(8, t("auth.profileEdit.validation.passwordMin")),
        password_confirmation: z.string(),
    })
    .refine((data) => data.password === data.password_confirmation, {
        message: t("auth.profileEdit.validation.passwordMismatch"),
        path: ["password_confirmation"],
    });

type ProfileFormValues = z.infer<typeof profileSchema>;
type PasswordFormValues = z.infer<typeof passwordSchema>;

export function ProfileEditPage() {
    const { user, isLoading } = useAuth();
    const queryClient = useQueryClient();
    const [error, setError] = useState<string | null>(null);
    const [isAvatarPending, setIsAvatarPending] = useState(false);

    const profileForm = useForm({
        defaultValues: {
            name: user?.name ?? "",
            email: user?.email ?? "",
            phone: user?.phone ?? "",
        } as ProfileFormValues,
        validators: {
            onSubmit: profileSchema,
        },
        onSubmit: async ({ value }) => {
            setError(null);
            try {
                await updateProfile(value);
                await queryClient.invalidateQueries({ queryKey: authKeys.me() });
                toast.success(t("auth.profile.updated"));
            } catch (err: unknown) {
                setError(getApiError(err));
            }
        },
    });

    const passwordForm = useForm({
        defaultValues: {
            current_password: "",
            password: "",
            password_confirmation: "",
        } as PasswordFormValues,
        validators: {
            onSubmit: passwordSchema,
        },
        onSubmit: async ({ value, formApi }) => {
            try {
                await changePassword(value);
                formApi.reset();
                toast.success(t("auth.profile.passwordChanged"));
            } catch (err: unknown) {
                toast.error(getApiError(err));
            }
        },
    });

    const isProfileDirty = useStore(profileForm.store, (state) => state.isDirty);
    const isProfileSubmitting = useStore(profileForm.store, (state) => state.isSubmitting);
    const isPasswordDirty = useStore(passwordForm.store, (state) => state.isDirty);
    const isPasswordSubmitting = useStore(passwordForm.store, (state) => state.isSubmitting);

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

    const isDirty = isProfileDirty || isPasswordDirty;

    return (
        <PageLayout>
            <UnsavedChangesDialog isDirty={isDirty} isSubmitting={isProfileSubmitting || isPasswordSubmitting} />
            <PageHeader title={t("auth.profileEdit.title")} backTo="/profile">
                <Button
                    variant="outline"
                    nativeButton={false}
                    render={<Link to="/profile" />}
                >
                    {t("auth.profileEdit.backToProfile")}
                </Button>
            </PageHeader>

            <div className="grid gap-6 md:grid-cols-[280px_1fr]">
                <Card>
                    <CardHeader>
                        <CardTitle>{t("auth.profileEdit.avatarTitle")}</CardTitle>
                        <CardDescription>
                            {t("auth.profileEdit.avatarDescription")}
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <AvatarUpload
                            avatarUrl={user.avatar_url}
                            name={user.name}
                            isPending={isAvatarPending}
                            onUpload={handleAvatarUpload}
                            onDelete={handleAvatarDelete}
                        />
                    </CardContent>
                </Card>

                <div className="space-y-6">
                    <Card>
                        <CardHeader>
                            <CardTitle>{t("auth.profileEdit.personalInfoTitle")}</CardTitle>
                            <CardDescription>
                                {t("auth.profileEdit.personalInfoDescription")}
                            </CardDescription>
                        </CardHeader>
                        <CardContent>
                            <form
                                onSubmit={(e) => {
                                    e.preventDefault();
                                    e.stopPropagation();
                                    profileForm.handleSubmit();
                                }}
                            >
                                    {error && <ErrorBanner message={error} />}

                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                        <profileForm.Field
                                            name="name"
                                            validators={{
                                                onBlur: z
                                                    .string()
                                                    .min(
                                                        1,
                                                        t("auth.profileEdit.validation.nameRequired"),
                                                    )
                                                    .max(
                                                        255,
                                                        t("auth.profileEdit.validation.nameMax"),
                                                    ),
                                            }}
                                        >
                                            {(field) => (
                                                <FormTextField
                                                    field={field}
                                                    label={t("auth.profile.name")}
                                                    placeholder={t(
                                                        "auth.profileEdit.namePlaceholder",
                                                    )}
                                                    required
                                                />
                                            )}
                                        </profileForm.Field>

                                        <profileForm.Field
                                            name="email"
                                            validators={{
                                                onBlur: z
                                                    .string()
                                                    .min(
                                                        1,
                                                        t("auth.profileEdit.validation.emailRequired"),
                                                    )
                                                    .email(
                                                        t("auth.profileEdit.validation.emailInvalid"),
                                                    ),
                                            }}
                                        >
                                            {(field) => (
                                                <FormTextField
                                                    field={field}
                                                    label={t("auth.profile.email")}
                                                    placeholder={t(
                                                        "auth.profileEdit.emailPlaceholder",
                                                    )}
                                                    dir="ltr"
                                                    required
                                                />
                                            )}
                                        </profileForm.Field>

                                        <profileForm.Field
                                            name="phone"
                                            validators={{
                                                onBlur: z
                                                    .string()
                                                    .max(
                                                        20,
                                                        t("auth.profileEdit.validation.usernameMax"),
                                                    ),
                                            }}
                                        >
                                            {(field) => (
                                                <FormTextField
                                                    field={field}
                                                    label={t("auth.profile.phone")}
                                                    placeholder={t(
                                                        "auth.profileEdit.phonePlaceholder",
                                                    )}
                                                    dir="ltr"
                                                />
                                            )}
                                        </profileForm.Field>
                                    </div>

                                    <div className="mt-8 flex items-center gap-3">
                                        <Button type="submit" disabled={isProfileSubmitting || !isProfileDirty}>
                                            {isProfileSubmitting ? (
                                                <>
                                                    <IconLoader2 className="size-4 animate-spin" />
                                                    {t("auth.profileEdit.saving")}
                                                </>
                                            ) : (
                                                <>
                                                    <IconChecks className="size-4" />
                                                    {t("auth.profileEdit.saveChanges")}
                                                </>
                                            )}
                                        </Button>
                                    </div>
                                </form>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2">
                                <IconLock className="size-5" />
                                {t("auth.profileEdit.changePassword")}
                            </CardTitle>
                            <CardDescription>
                                {t("auth.profileEdit.changePasswordDescription")}
                            </CardDescription>
                        </CardHeader>
                        <CardContent>
                                <form
                                    onSubmit={(e) => {
                                        e.preventDefault();
                                        e.stopPropagation();
                                        passwordForm.handleSubmit();
                                    }}
                                >
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                        <passwordForm.Field name="current_password">
                                            {(field) => (
                                                <PasswordField
                                                    field={field}
                                                    label={t("auth.profileEdit.currentPassword")}
                                                    placeholder={t(
                                                        "auth.profileEdit.currentPassword",
                                                    )}
                                                    autoComplete="current-password"
                                                />
                                            )}
                                        </passwordForm.Field>

                                        <div />

                                        <passwordForm.Field name="password">
                                            {(field) => (
                                                <PasswordField
                                                    field={field}
                                                    label={t("auth.profileEdit.newPassword")}
                                                    placeholder={t(
                                                        "auth.profileEdit.newPasswordPlaceholder",
                                                    )}
                                                    showStrength
                                                />
                                            )}
                                        </passwordForm.Field>

                                        <passwordForm.Field name="password_confirmation">
                                            {(field) => (
                                                <PasswordField
                                                    field={field}
                                                    label={t("auth.profileEdit.confirmNewPassword")}
                                                    placeholder={t(
                                                        "auth.profileEdit.confirmPlaceholder",
                                                    )}
                                                />
                                            )}
                                        </passwordForm.Field>
                                    </div>

                                    <div className="mt-8 flex items-center gap-3">
                                        <Button type="submit" disabled={isPasswordSubmitting || !isPasswordDirty}>
                                            {isPasswordSubmitting ? (
                                                <>
                                                    <IconLoader2 className="size-4 animate-spin" />
                                                    {t("auth.profileEdit.saving")}
                                                </>
                                            ) : (
                                                <>
                                                    <IconChecks className="size-4" />
                                                    {t("auth.profileEdit.changePassword")}
                                                </>
                                            )}
                                        </Button>
                                    </div>
                                </form>
                        </CardContent>
                    </Card>
                </div>
            </div>
        </PageLayout>
    );
}
