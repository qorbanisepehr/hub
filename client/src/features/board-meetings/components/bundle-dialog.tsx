import { useEffect, useState } from "react";
import { IconFileZip } from "@tabler/icons-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { t } from "@/lib/i18n";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { ResponsiveDialog } from "@/components/ui/responsive-dialog";
import { Spinner } from "@/components/ui/spinner";
import {
    EXPORT_MIME_TYPES,
    exportDateStamp,
    saveBlobResponse,
} from "@/lib/download";

import { fetchBundleFormats, exportMeetingBundle } from "../api";
import type { BundleFormat } from "../types";

/**
 * What goes into a bundle: which renderings of the meeting, and whether its own
 * files travel with them.
 *
 * The formats are fetched rather than listed, because a list written here would
 * go stale silently — the dialog would stop offering a format the server is
 * perfectly happy to produce, and the only symptom would be a user asking why
 * there is no such button.
 *
 * Defaults are the common case rather than everything: a PDF to print and the
 * files that came with the meeting. Word and Markdown are a deliberate choice,
 * because each costs an extra copy of the same minutes and a reader who did not
 * ask for one would find four files instead of two.
 *
 * The documents checkbox is the other half of a two-part permission, which is
 * why it is a choice at all: leaving it off is how a user with
 * `board-meeting.export` but not `board-meeting.documents.download` gets a
 * bundle at all. Ticking it asks for bytes behind another permission, and the
 * server refuses the whole request rather than answering with a thinner archive.
 */
export function BundleDialog({
    open,
    onOpenChange,
    /**
     * Restricts the bundle to these meetings; omitted means the current filter.
     * Named to match the summary dialog's equivalent prop, because the two are
     * opened from the same page for the same distinction and a page that spells
     * one concept two ways is a page nobody can read quickly.
     */
    presetMeetingIds,
    canDownloadDocuments,
    /** Called after a bundle was built or queued, so the caller can clear its selection. */
    onComplete,
}: {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    presetMeetingIds?: number[];
    canDownloadDocuments: boolean;
    onComplete?: () => void;
}) {
    const [formats, setFormats] = useState<BundleFormat[]>([]);
    const [chosen, setChosen] = useState<string[]>(["pdf"]);
    const [withDocuments, setWithDocuments] = useState(true);
    const [isExporting, setIsExporting] = useState(false);

    useEffect(() => {
        if (!open) return;

        void fetchBundleFormats()
            .then((response) => {
                setFormats(response.data.data);

                // Only keep a default the server actually offers: defaulting to
                // "pdf" on a registry with no PDF would submit a format the
                // server refuses, and the dialog would look broken.
                setChosen((previous) =>
                    previous.filter((key) =>
                        response.data.data.some((one) => one.key === key),
                    ),
                );
            })
            .catch(() => toast.error(t("boardMeetings.bundle.formatsFailed")));
    }, [open]);

    const toggle = (key: string, checked: boolean) =>
        setChosen((previous) =>
            checked
                ? [...previous, key]
                : previous.filter((one) => one !== key),
        );

    // Derived, never passed in. A separate count prop would be a second
    // statement about the same selection that could disagree with the first,
    // and the way it shows is a sentence promising a number of files.
    const meetingCount = presetMeetingIds?.length;

    const canSubmit = chosen.length > 0 && !isExporting;

    const submit = async () => {
        setIsExporting(true);

        try {
            const result = await exportMeetingBundle({
                formats: chosen,
                documents: withDocuments,
                ...(presetMeetingIds ? { ids: presetMeetingIds } : {}),
            });

            if (result.kind === "queued") {
                // Nothing to wait for here, so the dialog closes rather than
                // holding a spinner the user cannot act on. The notification is
                // what tells them it finished — which is why the message says
                // where to look instead of implying it has already arrived.
                toast.success(t("boardMeetings.bundle.queued"), {
                    description: t("boardMeetings.bundle.queuedDescription", {
                        count: result.meetingCount.toLocaleString("fa-IR"),
                    }),
                });

                onOpenChange(false);
                onComplete?.();

                return;
            }

            // The shared helper, so the server's own Content-Disposition name
            // wins and every export button in the app behaves the same way.
            saveBlobResponse(
                result.response,
                `board-meetings-${exportDateStamp()}.zip`,
                EXPORT_MIME_TYPES.zip,
            );

            onOpenChange(false);
            onComplete?.();
        } catch {
            toast.error(t("boardMeetings.bundle.failed"), {
                description: t("boardMeetings.bundle.failedDescription"),
            });
        } finally {
            setIsExporting(false);
        }
    };

    return (
        <ResponsiveDialog
            open={open}
            onOpenChange={onOpenChange}
            title={t("boardMeetings.bundle.title")}
            description={
                meetingCount === undefined
                    ? t("boardMeetings.bundle.descriptionAll")
                    : t("boardMeetings.bundle.descriptionSelected", {
                          count: meetingCount.toLocaleString("fa-IR"),
                      })
            }
            footer={
                <>
                    <Button
                        variant="outline"
                        onClick={() => onOpenChange(false)}
                    >
                        {t("common.cancel")}
                    </Button>
                    <Button disabled={!canSubmit} onClick={submit}>
                        {isExporting ? (
                            <Spinner className="size-4" />
                        ) : (
                            <IconFileZip />
                        )}
                        {t("boardMeetings.bundle.build")}
                    </Button>
                </>
            }
        >
            <div className="flex flex-col gap-4">
                <fieldset className="flex flex-col gap-3">
                    <legend className="text-sm font-medium">
                        {t("boardMeetings.bundle.formatsLegend")}
                    </legend>

                    {formats.map((format) => (
                        <div
                            key={format.key}
                            className="flex items-center gap-2"
                        >
                            <Checkbox
                                id={`bundle-format-${format.key}`}
                                checked={chosen.includes(format.key)}
                                onCheckedChange={(checked) =>
                                    toggle(format.key, checked === true)
                                }
                            />
                            <Label
                                htmlFor={`bundle-format-${format.key}`}
                                className="font-normal"
                            >
                                {format.label}
                            </Label>
                        </div>
                    ))}
                </fieldset>

                <div className="flex items-center gap-2">
                    <Checkbox
                        id="bundle-documents"
                        checked={withDocuments}
                        disabled={!canDownloadDocuments}
                        onCheckedChange={(checked) =>
                            setWithDocuments(checked === true)
                        }
                    />
                    <Label
                        htmlFor="bundle-documents"
                        className="font-normal"
                    >
                        {t("boardMeetings.bundle.includeDocuments")}
                    </Label>
                </div>

                {!canDownloadDocuments && (
                    <p className="text-xs text-muted-foreground">
                        {t("boardMeetings.bundle.includeDocumentsHint")}
                    </p>
                )}
            </div>
        </ResponsiveDialog>
    );
}