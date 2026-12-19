import { useState } from "react";
import IconStar from "@tabler/icons-react/icons/IconStar";

import { Badge } from "@/components/ui/badge";
import { Spinner } from "@/components/ui/spinner";
import { ExportDialog } from "@/components/shared/export-dialog";
import { t } from "@/lib/i18n";
import {
    EXPORT_MIME_TYPES,
    exportDateStamp,
    saveBlobResponse,
} from "@/lib/download";
import {
    exportBoardMeetingSheet,
    type BoardMeetingSheetFormat,
} from "../api";
import {
    useTemplateFields,
    useTemplates,
} from "../hooks/use-templates";

const FORMATS: { value: BoardMeetingSheetFormat; label: string }[] = [
    { value: "docx", label: "Word" },
    { value: "pdf", label: "PDF" },
    { value: "md", label: "Markdown" },
    { value: "json", label: "JSON" },
];

/**
 * What this one export should be: which format, which template, which sections.
 *
 * Assembled from the shared ExportDialog, because the three choices are
 * halves of one decision that used to cost two dialogs: one asked for a Word
 * template and nothing else, the other asked for a section list and nothing
 * else. A template that lays the sheet out and a list of sections saying what
 * goes in it are the same question asked twice, and letting a dialog set one
 * without the other produces the state nobody meant: a letterhead with a
 * section list that does not match it.
 *
 * THE FORMAT IS CONTROLLED BY THIS WRAPPER, not owned by the shell, because
 * the template library is fetched per format — the server scopes templates by
 * format, so a client that fetched once and filtered locally would see only
 * Word templates, which is exactly how the Markdown and JSON libraries stayed
 * invisible. Changing the format asks again, and the template choice resets
 * with it rather than carrying a slug the server cannot use for the new route.
 *
 * SECTIONS RIDE THE SHELL'S PICKER with the "all" convention: everything
 * starts checked in the domain's order, and removing the last check means
 * "print none of them" — the server takes the whole list per request, so
 * "no template" and "no sections" are real answers, not absences.
 *
 * NOTHING IS SAVED. The shell resets its choices on open, this wrapper resets
 * the template with it, and the request carries the whole decision each time
 * — the difference between "print this one differently" and "from now on".
 */
export function MeetingExportDialog({
    open,
    onOpenChange,
    meetingId,
}: {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    meetingId: number | string;
}) {
    const [format, setFormat] = useState<BoardMeetingSheetFormat>("docx");
    // undefined follows the format's default; null is the explicit "no template";
    // a string is the template the person picked. Keeping the three apart is what
    // lets "just this once, without the letterhead" be expressible.
    const [template, setTemplate] = useState<string | null | undefined>(
        undefined,
    );

    const { data: fields, isLoading: fieldsLoading } = useTemplateFields();
    const { data: templates, isLoading: templatesLoading } = useTemplates(
        format,
        "boardmeeting",
        format !== "pdf",
    );

    const sections = fields?.sections ?? [];

    const defaultTemplate =
        templates?.find((option) => option.is_default) ?? null;
    const selected =
        template === undefined ? (defaultTemplate?.slug ?? null) : template;

    // The template list and the section list are the dialog's two inputs; exporting
    // before either arrives would send "no template" and "no sections" by accident.
    const isPreparing =
        fieldsLoading || (format !== "pdf" && templatesLoading);

    const chooseFormat = (next: BoardMeetingSheetFormat) => {
        setFormat(next);
        setTemplate(undefined);
    };

    const handleOpenChange = (next: boolean) => {
        // Section choices are for one export, so reopening starts from the
        // domain's list again — the shell resets its own state, and the
        // template resets with it so it cannot outlive the format it belonged to.
        if (!next) {
            setFormat("docx");
            setTemplate(undefined);
        }

        onOpenChange(next);
    };

    const handleExport = async ({
        fields: chosenSections,
        format: chosenFormat,
    }: {
        fields: string[];
        format: BoardMeetingSheetFormat;
    }) => {
        const response = await exportBoardMeetingSheet(meetingId, {
            format: chosenFormat,
            ...(selected === null
                ? { withoutTemplate: true }
                : { template: selected }),
            sections: chosenSections,
        });

        saveBlobResponse(
            response,
            `board-meeting-${exportDateStamp()}.${chosenFormat}`,
            EXPORT_MIME_TYPES[chosenFormat],
        );
    };

    return (
        <ExportDialog
            open={open}
            onOpenChange={handleOpenChange}
            title={t("boardMeetings.exportDialog.title")}
            description={t("boardMeetings.exportDialog.description")}
            formats={FORMATS}
            format={format}
            onFormatChange={chooseFormat}
            fields={sections}
            fieldsLoading={fieldsLoading}
            fieldsLabel={t("boardMeetings.exportDialog.sectionsLegend")}
            fieldsNote={t("boardMeetings.exportDialog.sectionsNote")}
            initialSelection="all"
            emptySelectionWarning={t("boardMeetings.exportDialog.noneSelected")}
            disabled={isPreparing}
            onExport={handleExport}
            successMessage={null}
            submitLabel={t("boardMeetings.exportDialog.download")}
            extensions={
                <fieldset className="grid gap-2">
                    <legend className="text-sm font-medium">
                        {t("boardMeetings.exportDialog.templateLegend")}
                    </legend>

                    {format === "pdf" ? (
                        <p className="text-xs text-muted-foreground">
                            {t("boardMeetings.exportDialog.pdfNote")}
                        </p>
                    ) : templatesLoading ? (
                        <div className="flex justify-center py-3">
                            <Spinner className="size-4" />
                        </div>
                    ) : templates && templates.length > 0 ? (
                        <>
                            <p className="text-xs text-muted-foreground">
                                {defaultTemplate
                                    ? t("boardMeetings.exportDialog.defaultTemplateNote", {
                                          name: defaultTemplate.name,
                                      })
                                    : t("boardMeetings.exportDialog.noDefaultNote")}
                            </p>

                            <ul className="grid gap-1.5">
                                <li>
                                    <label
                                        className={`flex cursor-pointer items-center justify-between gap-2 rounded-lg border px-3 py-2 text-xs ${
                                            selected === null
                                                ? "border-primary bg-primary/10"
                                                : "border-border"
                                        }`}
                                    >
                                        <input
                                            type="radio"
                                            name="export-template"
                                            className="sr-only"
                                            checked={selected === null}
                                            onChange={() => setTemplate(null)}
                                        />

                                        <span>
                                            {t("boardMeetings.exportDialog.noTemplate")}
                                        </span>
                                    </label>
                                </li>

                                {templates.map((option) => (
                                    <li key={option.slug}>
                                        <label
                                            className={`flex cursor-pointer items-center justify-between gap-2 rounded-lg border px-3 py-2 text-xs ${
                                                selected === option.slug
                                                    ? "border-primary bg-primary/10"
                                                    : "border-border"
                                            }`}
                                        >
                                            <input
                                                type="radio"
                                                name="export-template"
                                                className="sr-only"
                                                checked={
                                                    selected === option.slug
                                                }
                                                onChange={() =>
                                                    setTemplate(option.slug)
                                                }
                                            />

                                            <span className="truncate">
                                                {option.name}
                                            </span>

                                            {option.is_default && (
                                                <Badge variant="info">
                                                    <IconStar className="size-3" />
                                                    {t("boardMeetings.exportDialog.defaultBadge")}
                                                </Badge>
                                            )}
                                        </label>
                                    </li>
                                ))}
                            </ul>
                        </>
                    ) : (
                        <p className="text-xs text-muted-foreground">
                            {t("boardMeetings.exportDialog.noTemplatesNote")}
                        </p>
                    )}
                </fieldset>
            }
        />
    );
}
