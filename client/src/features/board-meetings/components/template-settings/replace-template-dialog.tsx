import { useState } from "react";
import IconDownload from "@tabler/icons-react/icons/IconDownload";
import IconReplace from "@tabler/icons-react/icons/IconReplace";

import { Button } from "@/components/ui/button";
import { FileUpload } from "@/components/ui/file-upload";
import { ResponsiveDialog } from "@/components/ui/responsive-dialog";
import { Spinner } from "@/components/ui/spinner";
import { t } from "@/lib/i18n";
import { useReplaceTemplate } from "@/features/board-meetings/hooks/use-templates";
import type { TemplateDto } from "@/features/board-meetings/templates-api";
import { JsonTemplateHint } from "./json-template-hint";
import { formatMeta } from "./formats";

/**
 * Replace the bytes of an existing template.
 *
 * A dialog of its own rather than a mode on the upload one: the upload asks for
 * a name and a default flag because it is creating a template, while this only
 * changes the file behind one that already has both. The warning matters — the
 * old bytes are overwritten and there is no version to go back to.
 */
export function ReplaceTemplateDialog({
    template,
    onDownload,
    onOpenChange,
}: {
    template: TemplateDto | null;
    onDownload?: () => void;
    onOpenChange: (open: boolean) => void;
}) {
    const activeFormat = template?.format ?? "docx";
    const replace = useReplaceTemplate(activeFormat);
    const current = formatMeta(activeFormat);

    const [file, setFile] = useState<File | null>(null);

    const close = (next: boolean) => {
        if (!next) {
            setFile(null);
        }

        onOpenChange(next);
    };

    const submit = () => {
        if (!template || !file) return;

        replace.mutate(
            { slug: template.slug, file },
            { onSuccess: () => close(false) },
        );
    };

    return (
        <ResponsiveDialog
            open={template !== null}
            onOpenChange={close}
            title={t("boardMeetings.templates.replaceTitle")}
            description={
                template
                    ? t("boardMeetings.templates.replaceDescription", {
                          name: template.name,
                      })
                    : undefined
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
                        disabled={!file || replace.isPending}
                        onClick={submit}
                    >
                        {replace.isPending ? (
                            <Spinner className="size-4" />
                        ) : (
                            <IconReplace className="size-4" />
                        )}
                        {t("boardMeetings.templates.replaceAction")}
                    </Button>
                </>
            }
        >
            <div className="grid gap-4">
                <FileUpload
                    // Remount per template so a file picked for one row never
                    // reappears when the dialog is opened for another.
                    key={template?.slug ?? "closed"}
                    accept={current.accept}
                    acceptedFileTypes={[
                        { label: current.label, icon: current.icon },
                    ]}
                    multiple={false}
                    title={t("boardMeetings.templates.replaceDropTitle", {
                        format: current.label,
                    })}
                    description={t("boardMeetings.templates.replaceDropDescription", {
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

                {activeFormat === "json" && <JsonTemplateHint />}

                {onDownload && (
                    // The safe half of the loop, offered where the risky half
                    // happens: the person about to overwrite the file is the
                    // one who most wants the current bytes first.
                    <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="justify-self-start"
                        onClick={onDownload}
                    >
                        <IconDownload className="size-4" />
                        {t("boardMeetings.templates.downloadCurrent")}
                    </Button>
                )}

                <p className="text-xs text-muted-foreground">
                    {t("boardMeetings.templates.replaceWarning")}
                </p>
            </div>
        </ResponsiveDialog>
    );
}
