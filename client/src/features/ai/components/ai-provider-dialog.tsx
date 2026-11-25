import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import { ResponsiveDialog } from "@/components/ui/responsive-dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { useCreateAiProvider, useUpdateAiProvider } from "@/features/ai/hooks";
import {
    AI_DRIVERS,
    type AiDriver,
    type AiProviderDto,
} from "@/features/ai/types";
import { getApiError } from "@/lib/error-utils";
import { t } from "@/lib/i18n";
import { toast } from "sonner";

/**
 * Create or edit one provider row.
 *
 * Two things drive the shape of this form:
 *
 * 1. The credential is write-only. The server never sends the key back, so
 *    editing starts from an empty box labelled with the fact that one is
 *    stored. That is why the key is *not* pre-filled: a form that showed a
 *    masked key and resubmitted it on every save would quietly overwrite a
 *    real credential with whatever the mask decoded to.
 * 2. `name` is frozen after creation, so the field is disabled rather than
 *    hidden on edit — hiding it would look like the provider has no name, and
 *    disabling it says what is true: this is its identity and it is fixed.
 */

interface AiProviderDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    /** Null means "create". */
    provider: AiProviderDto | null;
}

const NAME_PATTERN = /^[a-z0-9][a-z0-9_-]*$/;

/**
 * Driver value → label, for the select's closed state.
 *
 * Base UI's `Select.Value` renders the selected item's *value* unless the root
 * is given `items`, and the popup that would register the labels is not mounted
 * until the menu opens — so the trigger showed `openai-compatible` instead of
 * «سازگار با OpenAI».
 */
const DRIVER_LABELS: Record<string, string> = Object.fromEntries(
    AI_DRIVERS.map((entry) => [entry.value, entry.label]),
);

export function AiProviderDialog({
    open,
    onOpenChange,
    provider,
}: AiProviderDialogProps) {
    const isEdit = provider !== null;

    const create = useCreateAiProvider();
    const update = useUpdateAiProvider();

    const [name, setName] = useState("");
    const [driver, setDriver] = useState<AiDriver>("ollama");
    const [baseUrl, setBaseUrl] = useState("");
    const [apiKey, setApiKey] = useState("");
    const [clearApiKey, setClearApiKey] = useState(false);
    const [isActive, setIsActive] = useState(true);

    // Re-seed from the row each time the dialog opens, so a cancelled edit
    // never leaks its half-typed values into the next one.
    useEffect(() => {
        if (!open) {
            return;
        }

        setName(provider?.name ?? "");
        setDriver(provider?.driver ?? "ollama");
        setBaseUrl(provider?.base_url ?? "");
        setApiKey("");
        setClearApiKey(false);
        setIsActive(provider?.is_active ?? true);
    }, [open, provider]);

    const driverMeta = AI_DRIVERS.find((d) => d.value === driver);

    const nameValid = isEdit || NAME_PATTERN.test(name);
    // A key is mandatory for every driver except the local one. Ollama is the
    // zero-credential path (D24), and requiring a key there would make the
    // screen that offers it the one screen that cannot reach it.
    const keySatisfied = driverMeta?.keyless
        ? true
        : apiKey !== "" ||
          (isEdit && provider?.has_api_key === true && !clearApiKey);
    const baseUrlValid = baseUrl === "" || /^https?:\/\/\S+$/i.test(baseUrl);
    const pending = create.isPending || update.isPending;

    const handleSave = () => {
        if (isEdit && provider) {
            update.mutate(
                {
                    name: provider.name,
                    // `driver` is deliberately not sent. It is frozen after
                    // creation, and the server ignores it rather than refusing
                    // the request — so a stale copy left in this form could
                    // never change anything, but sending it would still be
                    // claiming a change that does not happen.
                    payload: {
                        base_url: baseUrl === "" ? null : baseUrl.trim(),
                        ...(apiKey === "" ? {} : { api_key: apiKey.trim() }),
                        ...(clearApiKey ? { clear_api_key: true } : {}),
                        is_active: isActive,
                    },
                },
                {
                    onSuccess: () => onOpenChange(false),
                    onError: (error) => toast.error(getApiError(error)),
                },
            );

            return;
        }

        create.mutate(
            {
                name: name.trim(),
                driver,
                base_url: baseUrl === "" ? null : baseUrl.trim(),
                ...(apiKey === "" ? {} : { api_key: apiKey.trim() }),
                is_active: isActive,
            },
            {
                onSuccess: () => onOpenChange(false),
                onError: (error) => toast.error(getApiError(error)),
            },
        );
    };

    return (
        <ResponsiveDialog
            open={open} onOpenChange={onOpenChange}
            size="lg"
            title={
                isEdit ? t("ai.providerDialog.editTitle") : t("ai.addProvider")
            }
            description={
                isEdit
                ? t("ai.providerDialog.editDescription")
                : t("ai.providerDialog.createDescription")
            }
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
                            pending ||
                            (isEdit
                                ? false
                                : name.trim() === "" || !nameValid) ||
                            !keySatisfied ||
                            !baseUrlValid
                        }
                    >
                        {t("common.save")}
                    </Button>
                </>
            }
        >
            <div className="grid gap-4 py-2">
                <div className="grid gap-2">
                    <Label htmlFor="ai-provider-name">{t("ai.fields.name")}</Label>
                    <Input
                        id="ai-provider-name"
                        dir="ltr"
                        value={isEdit ? (provider?.name ?? "") : name}
                        onChange={(e) => setName(e.target.value)}
                        disabled={isEdit}
                        placeholder="local"
                    />
                    {!isEdit && name !== "" && !nameValid && (
                        <p className="text-destructive text-xs">
                            {t("ai.providerDialog.nameInvalid")}
                        </p>
                    )}
                </div>

                <div className="grid gap-2">
                    <Label htmlFor="ai-provider-driver">{t("ai.fields.gatewayType")}</Label>
                    <Select
                        value={driver}
                        items={DRIVER_LABELS}
                        onValueChange={(value) =>
                            setDriver(value as AiDriver)
                        }
                    >
                        <SelectTrigger id="ai-provider-driver">
                            <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                            {AI_DRIVERS.map((d) => (
                                <SelectItem key={d.value} value={d.value}>
                                    {d.label}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                </div>

                {/* Only where a URL means something. Anthropic and Gemini
                    have one endpoint, so a box there invites somebody to
                    "fix" a working provider by pointing it elsewhere. */}
                {(isEdit || driverMeta?.hasBaseUrl) && (
                    <div className="grid gap-2">
                        <Label htmlFor="ai-provider-url">{t("ai.fields.gatewayUrl")}</Label>
                        <Input
                            id="ai-provider-url"
                            dir="ltr"
                            value={baseUrl}
                            onChange={(e) => setBaseUrl(e.target.value)}
                            placeholder={
                                driver === "ollama"
                                    ? "http://localhost:11434"
                                    : "https://api.example.com/v1"
                            }
                        />
                        <p className="text-muted-foreground text-xs">
                            {driver === "ollama" && !baseUrl
                                ? t("ai.providerDialog.urlOllamaHint")
                                : t("ai.providerDialog.urlHostedHint")}
                        </p>
                        {baseUrl !== "" && !baseUrlValid && (
                            <p className="text-destructive text-xs">
                                {t("ai.providerDialog.urlInvalid")}
                            </p>
                        )}
                    </div>
                )}

                <div className="grid gap-2">
                    <Label htmlFor="ai-provider-key">{t("ai.fields.accessKey")}</Label>
                    <Input
                        id="ai-provider-key"
                        dir="ltr"
                        type="password"
                        autoComplete="off"
                        value={apiKey}
                        onChange={(e) => {
                            setApiKey(e.target.value);
                            // Typing a new key and asking to clear the old
                            // one at the same time is a contradiction; the
                            // typed value wins because it is the newer
                            // intent.
                            if (e.target.value !== "") {
                                setClearApiKey(false);
                            }
                        }}
                        disabled={clearApiKey}
                        placeholder={
                            isEdit && provider?.has_api_key
                                ? t("ai.providerDialog.keyStoredPlaceholder")
                                : driverMeta?.keyless
                                  ? t("ai.providerDialog.keyOllamaPlaceholder")
                                  : "sk-…"
                        }
                    />
                    {isEdit && provider?.has_api_key && !clearApiKey && (
                        <p className="text-muted-foreground text-xs">
                            {t("ai.providerDialog.keyKeepHint")}
                        </p>
                    )}
                    {isEdit && provider?.has_api_key && (
                        <div className="flex items-center justify-between gap-2 rounded-md border px-3 py-2">
                            <Label
                                htmlFor="ai-provider-clear-key"
                                className="text-xs font-normal"
                            >
                                {t("ai.providerDialog.clearKeyLabel")}
                            </Label>
                            <Switch
                                id="ai-provider-clear-key"
                                checked={clearApiKey}
                                onCheckedChange={setClearApiKey}
                            />
                        </div>
                    )}
                </div>

                <div className="grid gap-3 rounded-md border px-3 py-3">
                    <div className="flex items-center justify-between gap-2">
                        <Label
                            htmlFor="ai-provider-active"
                            className="font-normal"
                        >
                            {t("common.active")}
                        </Label>
                        <Switch
                            id="ai-provider-active"
                            checked={isActive}
                            onCheckedChange={setIsActive}
                        />
                    </div>
                    <p className="text-muted-foreground -mt-1 text-xs">
                        {t("ai.providerDialog.inactiveHint")}
                    </p>

                    {!isEdit && (
                        <p className="text-muted-foreground -mt-1 text-xs">
                            {t("ai.providerDialog.makeDefaultHint")}
                        </p>
                    )}
                </div>
            </div>
        </ResponsiveDialog>
    );
}
