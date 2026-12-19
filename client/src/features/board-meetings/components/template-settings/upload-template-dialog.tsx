import { useState } from "react";
import IconUpload from "@tabler/icons-react/icons/IconUpload";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { FileUpload } from "@/components/ui/file-upload";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ResponsiveDialog } from "@/components/ui/responsive-dialog";
import { Spinner } from "@/components/ui/spinner";
import { t } from "@/lib/i18n";
import { useUploadTemplate } from "@/features/board-meetings/hooks/use-templates";
import { JsonTemplateHint } from "./json-template-hint";
import { formatMeta, type TemplateFormat } from "./formats";

/**
 * Upload a new template file. The upload's format comes from the file, not
 * from the tab the dialog was opened on, so the caller is told which library
 * the template landed in and can follow it — an upload never ends up in a
 * library the person is not looking at.
 */
export function UploadTemplateDialog({
    open,
    onOpenChange,
    format,
    onUploaded,
}: {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    format: TemplateFormat;
    onUploaded: (format: string) => void;
}) {
    const upload = useUploadTemplate();
    const current = formatMeta(format);

    const [name, setName] = useState("");
    // The chosen file is state, not a read of the input during render: the input's
    // `files` list does not re-render the dialog, so the upload button used to stay
    // disabled until some unrelated keystroke happened to refresh it.
    const [file, setFile] = useState<File | null>(null);
    const [isDefault, setIsDefault] = useState(false);

    const close = (next: boolean) => {
        if (!next) {
            setFile(null);
            setName("");
            setIsDefault(false);
        }

        onOpenChange(next);
    };

    const submit = () => {
        if (!file) return;

        upload.mutate(
            {
                file,
                name: name.trim() || file.name,
                is_default: isDefault,
            },
            {
                onSuccess: (response) => {
                    onUploaded(response.data.data.format);
                    close(false);
                },
            },
        );
    };

    return (
        <ResponsiveDialog
            open={open}
            onOpenChange={close}
            title={t("boardMeetings.templates.uploadTitle")}
            description={
                format === "json"
                    ? t("boardMeetings.templates.uploadJsonDescription")
                    : t("boardMeetings.templates.uploadFileDescription", {
                          format: current.label,
                      })
            }
            footer={
                <>
                    <Button
                        type="button"
                        variant="outline"
                        onClick={() => close(false)}
                    >
                        {t("common.cancel")}
                    </Button>
                    <Button
                        type="button"
                        disabled={!file || upload.isPending}
                        onClick={submit}
                    >
                        {upload.isPending ? (
                            <Spinner className="size-4" />
                        ) : (
                            <IconUpload className="size-4" />
                        )}
                        {t("boardMeetings.templates.upload")}
                    </Button>
                </>
            }
        >
            <div className="grid gap-4">
                <FileUpload
                    // Remount on open so a cancelled file never reappears.
                    key={open ? "open" : "closed"}
                    accept={current.accept}
                    acceptedFileTypes={[
                        { label: current.label, icon: current.icon },
                    ]}
                    multiple={false}
                    title={t("boardMeetings.templates.dropTitle", {
                        format: current.label,
                    })}
                    description={t("boardMeetings.templates.dropDescription", {
                        accept: current.accept,
                    })}
                    browseLabel={t("boardMeetings.templates.browse")}
                    onFilesAccepted={(files) =>
                        setFile(files[0] ?? null)
                    }
                    onFilesChange={(items) => {
                        if (items.length === 0) {
                            setFile(null);
                        }
                    }}
                />

                {format === "json" && <JsonTemplateHint />}

                <div className="grid gap-2">
                    <Label htmlFor="template-name">{t("boardMeetings.templates.nameLabel")}</Label>
                    <Input
                        id="template-name"
                        value={name}
                        onChange={(event) => setName(event.target.value)}
                        placeholder={
                            file
                                ? file.name
                                : t("boardMeetings.templates.namePlaceholder")
                        }
                    />
                </div>

                <div className="flex items-center gap-2">
                    <Checkbox
                        id="template-default"
                        checked={isDefault}
                        onCheckedChange={(checked) =>
                            setIsDefault(checked === true)
                        }
                    />
                    <Label htmlFor="template-default">
                        {t("boardMeetings.templates.defaultForFormat", {
                            format: current.label,
                        })}
                    </Label>
                </div>

                <p className="text-xs text-muted-foreground">
                    {t("boardMeetings.templates.nameHint")}
                </p>
            </div>
        </ResponsiveDialog>
    );
}
