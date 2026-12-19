import { useState } from "react";
import { useForm, useStore } from "@tanstack/react-form";
import { z } from "zod";
import { toast } from "sonner";
import IconChecks from "@tabler/icons-react/icons/IconChecks";
import IconLoader2 from "@tabler/icons-react/icons/IconLoader2";
import IconPhoto from "@tabler/icons-react/icons/IconPhoto";
import IconRefresh from "@tabler/icons-react/icons/IconRefresh";
import IconShare from "@tabler/icons-react/icons/IconShare";
import IconWorld from "@tabler/icons-react/icons/IconWorld";

import { Button } from "@/components/ui/button";
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from "@/components/ui/card";
import { UnsavedChangesDialog } from "@/components/layout/unsaved-changes-dialog";
import { FormColorField, FormSelectField, FormTextField } from "@/components/forms/form-fields";
import { ImageUpload } from "@/components/shared/image-upload";
import { Logo, LogoType } from "@/components/navigation/logo";

import type { BrandingImageKind } from "@/features/settings/api";
import type { BrandingSettings } from "@/features/settings/types";
import {
    useBranding,
    useBrandingImage,
    useUpdateBranding,
} from "@/features/settings/hooks/use-branding";
import { getApiError } from "@/lib/error-utils";
import { zodFieldValidators } from "@/lib/validation-helpers";
import { COMPANY_NAME } from "@/lib/brand";
import { t } from "@/lib/i18n";

const brandingSchema = z.object({
    name: z
        .string()
        .trim()
        .min(1, t("settings.branding.validation.nameRequired"))
        .max(100, t("settings.branding.validation.maxChars")),
    sub_name: z
        .string()
        .trim()
        .max(100, t("settings.branding.validation.maxChars")),
    primary_color: z
        .string()
        .trim()
        .regex(
            /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/,
            t("settings.branding.validation.invalidColor"),
        ),
    secondary_color: z
        .string()
        .trim()
        .regex(
            /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/,
            t("settings.branding.validation.invalidColor"),
        ),
    radius: z
        .string()
        .trim()
        .regex(
            /^[0-9]*\.?[0-9]+(rem|px)$/,
            t("settings.branding.validation.radiusFormat"),
        )
        .refine((value) => {
            const amount = Number.parseFloat(value);
            const limit = value.endsWith("rem") ? 2 : 32;

            return amount >= 0 && amount <= limit;
        }, t("settings.branding.validation.radiusRange")),
    density: z
        .string()
        .regex(
            /^(1[2-9]|20)px$/,
            t("settings.branding.validation.densityFormat"),
        ),
    font: z.enum(["arad", "vazirmatn", "doran"]),
});

type BrandingFormValues = z.infer<typeof brandingSchema>;

const FONT_OPTIONS = [
    { value: "arad", label: t("settings.branding.fonts.arad") },
    { value: "vazirmatn", label: t("settings.branding.fonts.vazirmatn") },
    { value: "doran", label: t("settings.branding.fonts.doran") },
];

const DENSITY_OPTIONS = [
    { value: "14px", label: t("settings.branding.densities.compact") },
    { value: "16px", label: t("settings.branding.densities.standard") },
    { value: "18px", label: t("settings.branding.densities.comfortable") },
];

const IMAGE_SLOTS: {
    kind: BrandingImageKind;
    label: string;
    description: string;
    url: (branding: BrandingSettings) => string | null;
    placeholder: React.ReactNode;
    containerClassName: string;
}[] = [
    {
        kind: "logo",
        label: t("settings.branding.images.logoLabel"),
        description: t("settings.branding.images.logoDescription"),
        url: (branding) => branding.logo_url,
        placeholder: <Logo className="size-16" />,
        containerClassName: "size-44 rounded-2xl",
    },
    {
        kind: "logotype",
        label: t("settings.branding.images.logotypeLabel"),
        description: t("settings.branding.images.logotypeDescription"),
        url: (branding) => branding.logotype_url,
        placeholder: <LogoType className="w-32" />,
        containerClassName: "size-44 rounded-2xl",
    },
    {
        kind: "favicon",
        label: t("settings.branding.images.faviconLabel"),
        description: t("settings.branding.images.faviconDescription"),
        url: (branding) => branding.favicon_url,
        placeholder: <IconWorld className="size-12 text-brand" />,
        containerClassName: "size-20 rounded-xl",
    },
    {
        kind: "og_image",
        label: t("settings.branding.images.ogLabel"),
        description: t("settings.branding.images.ogDescription"),
        url: (branding) => branding.og_image_url,
        placeholder: <IconShare className="size-12 text-brand" />,
        containerClassName: "size-44 rounded-2xl md:w-full",
    },
];

type BrandingImageSlotProps = {
    kind: BrandingImageKind;
    label: string;
    description: string;
    url: string | null;
    placeholder: React.ReactNode;
    containerClassName: string;
};

function BrandingImageSlot({
    kind,
    label,
    description,
    url,
    placeholder,
    containerClassName,
}: BrandingImageSlotProps) {
    const { onUpload, onDelete, isPending } = useBrandingImage(kind);

    return (
        <div className="space-y-2">
            <div>
                <p className="text-sm font-medium">{label}</p>
                <p className="text-xs text-muted-foreground">{description}</p>
            </div>
            <ImageUpload
                url={url}
                alt={label}
                isPending={isPending}
                onUpload={onUpload}
                onDelete={onDelete}
                containerClassName={containerClassName}
                fit="contain"
                accept="image/jpeg,image/png,image/webp,image/svg+xml,image/x-icon,.jpg,.jpeg,.png,.webp,.svg,.ico"
                acceptedTypes={[
                    "image/jpeg",
                    "image/png",
                    "image/webp",
                    "image/svg+xml",
                    "image/x-icon",
                    "image/vnd.microsoft.icon",
                ]}
                typeErrorMessage={t("settings.branding.images.typeError")}
                sizeErrorMessage={t("settings.branding.images.sizeError")}
                deleteLabel={t("settings.branding.images.deleteLabel")}
                deleteConfirmLabel={t("settings.branding.images.deleteConfirmLabel")}
                hoverOverlay={
                    <>
                        <IconPhoto className="size-5 text-white" />
                        <IconRefresh className="size-4 text-white" />
                    </>
                }
                fallback={
                    <>
                        {placeholder}
                        <span className="text-xs">
                            {t("settings.branding.images.uploadFallback")}
                        </span>
                    </>
                }
            />
        </div>
    );
}

export function BrandingSettingsSection() {
    const { data: branding } = useBranding();
    const updateMutation = useUpdateBranding();

    // Frozen defaults baseline: TanStack Form v1 overwrites untouched field
    // values whenever incoming defaultValues differ from the runtime ones
    // (TanStack/form#1681), so the baseline must be stable and server sync
    // must go through reset(..., { keepDefaultValues: true }).
    const [defaultValues, setDefaultValues] = useState<BrandingFormValues>(
        () => ({
            name: branding?.name ?? COMPANY_NAME,
            sub_name: branding?.sub_name ?? "",
            primary_color: branding?.primary_color ?? "#db7868",
            secondary_color: branding?.secondary_color ?? "#1c2538",
            radius: branding?.radius ?? "0.2rem",
            density: branding?.density ?? "16px",
            font: (branding?.font as BrandingFormValues["font"]) ?? "arad",
        }),
    );

    const form = useForm({
        defaultValues,
        validators: {
            onSubmit: brandingSchema,
        },
        onSubmit: async ({ value }) => {
            try {
                await updateMutation.mutateAsync(value);
                toast.success(t("settings.branding.savedToast"));
                form.reset(value, { keepDefaultValues: true });
                setDefaultValues(value);
            } catch (err) {
                toast.error(getApiError(err));
            }
        },
    });

    const isDirty = useStore(form.store, (state) => state.isDirty);

    return (
        <div className="space-y-6">
            <form
                onSubmit={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    form.handleSubmit();
                }}
                className="space-y-6"
            >
                <UnsavedChangesDialog
                    isDirty={isDirty}
                    isSubmitting={updateMutation.isPending}
                />

                <Card>
                    <CardHeader>
                        <CardTitle className="text-base">
                            {t("settings.branding.identityTitle")}
                        </CardTitle>
                        <CardDescription>
                            {t("settings.branding.identityDescription")}
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <form.Field
                            name="name"
                            validators={zodFieldValidators(
                                brandingSchema.shape.name,
                            )}
                        >
                            {(field) => (
                                <FormTextField
                                    field={field}
                                    label={t("settings.branding.nameLabel")}
                                    placeholder={t(
                                        "settings.branding.namePlaceholder",
                                    )}
                                />
                            )}
                        </form.Field>

                        <form.Field
                            name="sub_name"
                            validators={zodFieldValidators(
                                brandingSchema.shape.sub_name,
                            )}
                        >
                            {(field) => (
                                <FormTextField
                                    field={field}
                                    label={t("settings.branding.subNameLabel")}
                                    placeholder={t(
                                        "settings.branding.subNamePlaceholder",
                                    )}
                                />
                            )}
                        </form.Field>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle className="text-base">
                            {t("settings.branding.colorsTitle")}
                        </CardTitle>
                        <CardDescription>
                            {t("settings.branding.colorsDescription")}
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <form.Field
                                name="primary_color"
                                validators={zodFieldValidators(
                                    brandingSchema.shape.primary_color,
                                )}
                            >
                                {(field) => (
                                    <FormColorField
                                        field={field}
                                        label={t(
                                            "settings.branding.primaryColorLabel",
                                        )}
                                        hint={t(
                                            "settings.branding.primaryColorHint",
                                        )}
                                    />
                                )}
                            </form.Field>

                            <form.Field
                                name="secondary_color"
                                validators={zodFieldValidators(
                                    brandingSchema.shape.secondary_color,
                                )}
                            >
                                {(field) => (
                                    <FormColorField
                                        field={field}
                                        label={t(
                                            "settings.branding.secondaryColorLabel",
                                        )}
                                        hint={t(
                                            "settings.branding.secondaryColorHint",
                                        )}
                                    />
                                )}
                            </form.Field>
                        </div>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle className="text-base">
                            {t("settings.branding.themeTitle")}
                        </CardTitle>
                        <CardDescription>
                            {t("settings.branding.themeDescription")}
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                            <form.Field
                                name="radius"
                                validators={zodFieldValidators(
                                    brandingSchema.shape.radius,
                                )}
                            >
                                {(field) => (
                                    <FormTextField
                                        field={field}
                                        label={t(
                                            "settings.branding.radiusLabel",
                                        )}
                                        placeholder="0.2rem"
                                        hint={t(
                                            "settings.branding.radiusHint",
                                        )}
                                    />
                                )}
                            </form.Field>

                            <form.Field
                                name="density"
                                validators={zodFieldValidators(
                                    brandingSchema.shape.density,
                                )}
                            >
                                {(field) => (
                                    <FormSelectField
                                        field={field}
                                        label={t(
                                            "settings.branding.densityLabel",
                                        )}
                                        options={DENSITY_OPTIONS}
                                    />
                                )}
                            </form.Field>

                            <form.Field
                                name="font"
                                validators={zodFieldValidators(
                                    brandingSchema.shape.font,
                                )}
                            >
                                {(field) => (
                                    <FormSelectField
                                        field={field}
                                        label={t(
                                            "settings.branding.fontLabel",
                                        )}
                                        options={FONT_OPTIONS}
                                    />
                                )}
                            </form.Field>
                        </div>
                    </CardContent>
                </Card>

                <div className="flex items-center gap-2">
                    <Button
                        type="submit"
                        disabled={updateMutation.isPending || !isDirty}
                    >
                        {updateMutation.isPending ? (
                            <IconLoader2 className="size-4 animate-spin ms-1" />
                        ) : (
                            <IconChecks className="size-4 ms-1" />
                        )}
                        {t("settings.branding.saveChanges")}
                    </Button>
                </div>
            </form>

            <Card>
                <CardHeader>
                    <CardTitle className="text-base">
                        {t("settings.branding.imagesTitle")}
                    </CardTitle>
                    <CardDescription>
                        {t("settings.branding.imagesDescription")}
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                        {IMAGE_SLOTS.slice(0, 3).map((slot) => (
                            <BrandingImageSlot
                                key={slot.kind}
                                kind={slot.kind}
                                label={slot.label}
                                description={slot.description}
                                url={branding ? slot.url(branding) : null}
                                placeholder={slot.placeholder}
                                containerClassName={slot.containerClassName}
                            />
                        ))}
                    </div>
                    <div className="mt-6">
                        <BrandingImageSlot
                            kind={IMAGE_SLOTS[3].kind}
                            label={IMAGE_SLOTS[3].label}
                            description={IMAGE_SLOTS[3].description}
                            url={branding ? IMAGE_SLOTS[3].url(branding) : null}
                            placeholder={IMAGE_SLOTS[3].placeholder}
                            containerClassName={IMAGE_SLOTS[3].containerClassName}
                        />
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}
