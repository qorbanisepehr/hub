import { useEffect, useState } from "react";
import IconChevronDown from "@tabler/icons-react/icons/IconChevronDown";
import IconPencil from "@tabler/icons-react/icons/IconPencil";
import IconPlus from "@tabler/icons-react/icons/IconPlus";
import IconPower from "@tabler/icons-react/icons/IconPower";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { ResponsiveDialog } from "@/components/ui/responsive-dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { RowActions } from "@/components/shared/row-actions";
import { t } from "@/lib/i18n";
import {
    useCreateAiModel,
    useDeleteAiModel,
    useUpdateAiModel,
} from "@/features/ai/hooks";
import {
    AI_CAPABILITIES,
    type AiCapability,
    type AiModelDto,
    type AiProviderDto,
} from "@/features/ai/types";

/**
 * Manage one provider's models.
 *
 * A separate dialog rather than a section on the tab because a model has no
 * life outside its provider: the API addresses it under the provider that
 * owns it, and an administrator thinking about a model is always thinking
 * about which gateway serves it.
 *
 * The list is a plain list, not a table. There is no pagination (a provider has
 * a handful of models, and the registry is small by design), and a table here
 * would be a table with one column of interest.
 */

/** A capability's Persian label, falling back to its key for an unknown one. */
function capabilityLabel(capability: string): string {
    return (
        AI_CAPABILITIES.find((c) => c.value === capability)?.label ?? capability
    );
}

interface AiProviderModelsDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    provider: AiProviderDto;
}

export function AiProviderModelsDialog({
    open,
    onOpenChange,
    provider,
}: AiProviderModelsDialogProps) {
    const [editing, setEditing] = useState<AiModelDto | null>(null);
    const [formOpen, setFormOpen] = useState(false);
    // Which rows are open. Closed by default: a list of models is scanned by
    // name, and capabilities are what you open a row to check.
    const [expanded, setExpanded] = useState<ReadonlySet<string>>(new Set());

    const remove = useDeleteAiModel();
    const toggle = useUpdateAiModel();

    const toggleExpanded = (modelName: string) =>
        setExpanded((current) => {
            const next = new Set(current);

            if (next.has(modelName)) {
                next.delete(modelName);
            } else {
                next.add(modelName);
            }

            return next;
        });

    const openCreate = () => {
        setEditing(null);
        setFormOpen(true);
    };

    const openEdit = (model: AiModelDto) => {
        setEditing(model);
        setFormOpen(true);
    };

    return (
        <ResponsiveDialog
            open={open} onOpenChange={onOpenChange}
            size="2xl"
            title={<>{t("ai.modelsDialog.title", { name: provider.name })}</>}
            description={<>{t("ai.modelsDialog.description")}</>}
            footer={
                <>
                    <Button
                        type="button"
                        variant="outline"
                        onClick={() => onOpenChange(false)}
                    >
                        {t("common.close")}
                    </Button>
                    <Button type="button" onClick={openCreate}>
                        <IconPlus className="size-4" />
                        {t("ai.addModel")}
                    </Button>
                </>
            }
        >
            <div className="grid gap-2 py-2">
                {provider.models.length === 0 ? (
                    <p className="text-muted-foreground rounded-md border border-dashed px-3 py-6 text-center text-sm">
                        {t("ai.modelsDialog.empty")}
                    </p>
                ) : (
                    provider.models.map((model) => {
                        const detailsOpen = expanded.has(model.model_name);

                        return (
                            <div
                                key={model.model_name}
                                className="rounded-md border"
                            >
                                <div className="flex items-start justify-between gap-2 px-3 py-2">
                                    <button
                                        type="button"
                                        className="flex min-w-0 flex-1 items-start gap-2 text-start"
                                        aria-expanded={detailsOpen}
                                        onClick={() =>
                                            toggleExpanded(model.model_name)
                                        }
                                    >
                                        <IconChevronDown
                                            className={`text-muted-foreground mt-0.5 size-4 shrink-0 transition-transform ${
                                                detailsOpen ? "rotate-180" : ""
                                            }`}
                                        />
                                        <span className="min-w-0">
                                            <span className="flex flex-wrap items-center gap-2">
                                                <span
                                                    dir="ltr"
                                                    className="font-medium text-sm"
                                                >
                                                    {model.model_name}
                                                </span>
                                                {model.label &&
                                                    model.label !==
                                                        model.model_name && (
                                                        <span className="text-muted-foreground text-sm">
                                                            {model.label}
                                                        </span>
                                                    )}
                                                {!model.is_active && (
                                                    <Badge variant="outline">
                                                        {t("common.inactive")}
                                                    </Badge>
                                                )}
                                            </span>
                                            {/* Collapsed rows still say what
                                                the model can do: it is the one
                                                fact a person scans for. */}
                                            {!detailsOpen &&
                                                model.capabilities.length >
                                                    0 && (
                                                    <span className="text-muted-foreground mt-0.5 block text-xs">
                                                        {model.capabilities
                                                            .map(capabilityLabel)
                                                            .join(" · ")}
                                                    </span>
                                                )}
                                        </span>
                                    </button>

                                    <RowActions
                                        variant="menu"
                                        actions={[
                                            {
                                                icon: (
                                                    <IconPencil className="size-4" />
                                                ),
                                                label: t("common.edit"),
                                                onClick: () => openEdit(model),
                                            },
                                            {
                                                icon: (
                                                    <IconPower className="size-4" />
                                                ),
                                                label: model.is_active
                                                    ? t("common.disable")
                                                    : t("common.enable"),
                                                onClick: () =>
                                                    toggle.mutate({
                                                        providerName:
                                                            provider.name,
                                                        modelName:
                                                            model.model_name,
                                                        payload: {
                                                            model_name:
                                                                model.model_name,
                                                            label: model.label,
                                                            capabilities:
                                                                model.capabilities,
                                                            is_active:
                                                                !model.is_active,
                                                        },
                                                    }),
                                                disabled: toggle.isPending,
                                            },
                                            {
                                                type: "confirm-delete",
                                                label: t("ai.deleteModel"),
                                                message: t(
                                                    "ai.modelsDialog.deleteModelMessage",
                                                    { name: model.model_name },
                                                ),
                                                onConfirm: () =>
                                                    remove.mutate({
                                                        providerName:
                                                            provider.name,
                                                        modelName:
                                                            model.model_name,
                                                    }),
                                                isPending: remove.isPending,
                                            },
                                        ]}
                                    />
                                </div>

                                {detailsOpen && (
                                    <div className="text-muted-foreground grid gap-2 border-t px-3 py-2 text-xs">
                                        <div className="flex flex-wrap items-center gap-1.5">
                                            <span>
                                                {t("ai.modelsDialog.capabilitiesLabel")}
                                            </span>
                                            {model.capabilities.length === 0 ? (
                                                <span>
                                                    {t("ai.modelsDialog.capabilitiesNone")}
                                                </span>
                                            ) : (
                                                model.capabilities.map(
                                                    (capability) => (
                                                        <Badge
                                                            key={capability}
                                                            variant="secondary"
                                                        >
                                                            {capabilityLabel(
                                                                capability,
                                                            )}
                                                        </Badge>
                                                    ),
                                                )
                                            )}
                                        </div>
                                        <div>
                                            {t("ai.modelsDialog.status", {
                                                state: model.is_active
                                                    ? t("ai.modelsDialog.statusActive")
                                                    : t("ai.modelsDialog.statusInactive"),
                                            })}
                                        </div>
                                    </div>
                                )}
                            </div>
                        );
                    })
                )}
            </div>

            {formOpen && (
                <AiModelFormDialog
                    provider={provider}
                    model={editing}
                    onOpenChange={setFormOpen}
                />
            )}
        </ResponsiveDialog>
    );
}

interface AiModelFormDialogProps {
    provider: AiProviderDto;
    model: AiModelDto | null;
    onOpenChange: (open: boolean) => void;
}

/**
 * Nested inside the models dialog, so it is a separate component with its own
 * state rather than more state in the list above — two forms' worth of fields
 * sharing one component is how an edit ends up writing into a create.
 */
function AiModelFormDialog({
    provider,
    model,
    onOpenChange,
}: AiModelFormDialogProps) {
    const create = useCreateAiModel();
    const update = useUpdateAiModel();

    const [modelName, setModelName] = useState(model?.model_name ?? "");
    const [label, setLabel] = useState(model?.label ?? "");
    const [capabilities, setCapabilities] = useState<AiCapability[]>(
        model?.capabilities ?? [],
    );
    const [isActive, setIsActive] = useState(model?.is_active ?? true);

    // Re-seed when the target changes so a cancelled edit does not bleed into
    // the next row.
    useEffect(() => {
        setModelName(model?.model_name ?? "");
        setLabel(model?.label ?? "");
        setCapabilities(model?.capabilities ?? []);
        setIsActive(model?.is_active ?? true);
    }, [model]);

    const toggleCapability = (capability: AiCapability, checked: boolean) => {
        setCapabilities((current) =>
            checked
                ? [...current, capability]
                : current.filter((c) => c !== capability),
        );
    };

    const handleSave = () => {
        const payload = {
            model_name: modelName.trim(),
            label: label.trim() === "" ? null : label.trim(),
            capabilities,
            is_active: isActive,
        };

        if (model) {
            // Addressed by its *old* name: the name is the key the entry is
            // stored under inside the provider's document, so renaming a model
            // is a move rather than an edit and the row has to say which entry
            // it is moving.
            update.mutate(
                {
                    providerName: provider.name,
                    modelName: model.model_name,
                    payload,
                },
                { onSuccess: () => onOpenChange(false) },
            );

            return;
        }

        create.mutate(
            { providerName: provider.name, payload },
            { onSuccess: () => onOpenChange(false) },
        );
    };

    return (
        <ResponsiveDialog
            open onOpenChange={onOpenChange}
            size="md"
            title={model ? t("ai.editModel") : t("ai.addModel")}
            description={<>{t("ai.modelsDialog.formDescription")}</>}
            footer={
                <>
                    <Button
                        type="button"
                        variant="outline"
                        onClick={() => onOpenChange(false)}
                    >
                        {t("common.cancel")}
                    </Button>
                    <Button
                        type="button"
                        onClick={handleSave}
                        disabled={
                            modelName.trim() === "" ||
                            create.isPending ||
                            update.isPending
                        }
                    >
                        {t("common.save")}
                    </Button>
                </>
            }
        >
            <div className="grid gap-4 py-2">
                <div className="grid gap-2">
                    <Label htmlFor="ai-model-name">{t("ai.fields.modelName")}</Label>
                    <Input
                        id="ai-model-name"
                        dir="ltr"
                        value={modelName}
                        onChange={(e) => setModelName(e.target.value)}
                        placeholder="gpt-oss:20b"
                    />
                </div>

                <div className="grid gap-2">
                    <Label htmlFor="ai-model-label">{t("ai.fields.displayName")}</Label>
                    <Input
                        id="ai-model-label"
                        value={label}
                        onChange={(e) => setLabel(e.target.value)}
                        placeholder={t("ai.modelsDialog.optionalPlaceholder")}
                    />
                </div>

                <fieldset className="grid gap-2">
                    <legend className="text-sm font-medium">
                        {t("ai.fields.capabilities")}
                    </legend>
                    <div className="grid gap-2">
                        {AI_CAPABILITIES.map((capability) => (
                            <div
                                key={capability.value}
                                className="flex items-center gap-2"
                            >
                                <Checkbox
                                    id={`ai-cap-${capability.value}`}
                                    checked={capabilities.includes(
                                        capability.value,
                                    )}
                                    onCheckedChange={(checked) =>
                                        toggleCapability(
                                            capability.value,
                                            checked === true,
                                        )
                                    }
                                />
                                <Label
                                    htmlFor={`ai-cap-${capability.value}`}
                                    className="font-normal"
                                >
                                    {capability.label}
                                </Label>
                            </div>
                        ))}
                    </div>
                </fieldset>

                <div className="flex items-center justify-between gap-2 rounded-md border px-3 py-2">
                    <Label
                        htmlFor="ai-model-active"
                        className="font-normal"
                    >
                        {t("common.active")}
                    </Label>
                    <Switch
                        id="ai-model-active"
                        checked={isActive}
                        onCheckedChange={setIsActive}
                    />
                </div>
            </div>
        </ResponsiveDialog>
    );
}
