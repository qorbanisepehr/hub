import { useEffect, useState } from "react";
import IconFileZip from "@tabler/icons-react/icons/IconFileZip";
import { toast } from "sonner";

import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { ExportDialog, ExportRejected } from "@/components/shared/export-dialog";
import { t } from "@/lib/i18n";
import {
    EXPORT_MIME_TYPES,
    exportDateStamp,
    saveBlobResponse,
} from "@/lib/download";

import { exportMeetingBundle } from "../api";
import { useBundleFormats } from "../hooks";

/** The bundle's formats ride the shell's picker, so the single-format choice is hidden. */
const NO_FORMATS: { value: string; label: string }[] = [];

/**
 * What goes into a bundle: which renderings of the meeting, and whether its own
 * files travel with them.
 *
 * Assembled from the shared ExportDialog, with the format list riding the
 * shell's picker — a bundle is several renderings at once, which is a
 * multi-select in picker's clothing, and the shell's "nothing picked is said
 * out loud" warning replaces the old silently disabled button.
 *
 * The formats are fetched rather than listed, because a list written here would
 * go stale silently — the dialog would stop offering a format the server is
 * perfectly happy to produce, and the only symptom would be a user asking why
 * there is no such button. They are cached under the query-keys factory like
 * every other cache entry, with no staleTime: the old dialog refetched on every
 * open and a registry that grows a writer deserves to be re-read.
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
    const [withDocuments, setWithDocuments] = useState(true);

    const {
        data: formats,
        isLoading: formatsLoading,
        isError: formatsFailed,
    } = useBundleFormats(open);

    // The registry's refusal is said out loud rather than swallowed into an
    // empty picker: a silent failure here looks like "the server has no
    // formats", which nobody would believe and nobody could act on.
    useEffect(() => {
        if (formatsFailed) {
            toast.error(t("boardMeetings.bundle.formatsFailed"));
        }
    }, [formatsFailed]);

    // Derived, never passed in. A separate count prop would be a second
    // statement about the same selection that could disagree with the first,
    // and the way it shows is a sentence promising a number of files.
    const meetingCount = presetMeetingIds?.length;

    const handleExport = async ({ fields: chosen }: { fields: string[] }) => {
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

            onComplete?.();
        } catch {
            // The bundle's own two-part sentence, with the practical advice the
            // generic failure cannot know: a refused bundle is usually a
            // selection asked to carry too many meetings.
            toast.error(t("boardMeetings.bundle.failed"), {
                description: t("boardMeetings.bundle.failedDescription"),
            });

            // Said already, so the shell's toast is asked to stay quiet.
            throw new ExportRejected("");
        }
    };

    return (
        <ExportDialog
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
            formats={NO_FORMATS}
            fields={formats ?? []}
            fieldsLoading={formatsLoading}
            fieldsLabel={t("boardMeetings.bundle.formatsLegend")}
            initialSelection={["pdf"]}
            emptySelectionWarning={t("boardMeetings.bundle.noneSelected")}
            onExport={handleExport}
            successMessage={null}
            submitLabel={t("boardMeetings.bundle.build")}
            submitIcon={IconFileZip}
            extensions={
                <div className="space-y-2">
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
            }
        />
    );
}
