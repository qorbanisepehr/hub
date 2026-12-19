import { Button } from "@/components/ui/button";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
    EXPORT_MIME_TYPES,
    exportDateStamp,
    saveBlobResponse,
} from "@/lib/download";
import { getApiError } from "@/lib/error-utils";
import IconDownload from "@tabler/icons-react/icons/IconDownload";
import IconFileTypeDocx from "@tabler/icons-react/icons/IconFileTypeDocx";
import IconFileTypePdf from "@tabler/icons-react/icons/IconFileTypePdf";
import IconLoader2 from "@tabler/icons-react/icons/IconLoader2";
import { useState } from "react";
import { toast } from "sonner";
import { t } from "@/lib/i18n";

type DocumentPrintMenuProps = {
    /**
     * Fetch the printable document for one record in the given format
     * (the domain api's `/document?format=` call, responseType blob).
     */
    fetchDocument: (format: "pdf" | "docx") => Promise<{
        data: unknown;
        headers?: Record<string, unknown>;
    }>;
    /** Filename fallback when the server withholds Content-Disposition. */
    filenamePrefix: string;
    ariaLabel?: string;
};

/**
 * Print/download menu for the single-record document endpoints
 * (employee profile, CV, questionnaire): renders the record server-side
 * as one PDF or Word document, field-access rules already applied.
 */
export function DocumentPrintMenu({
    fetchDocument,
    filenamePrefix,
    ariaLabel = t("export.printMenu.title"),
}: DocumentPrintMenuProps) {
    const [pendingFormat, setPendingFormat] = useState<"pdf" | "docx" | null>(
        null,
    );

    const download = async (format: "pdf" | "docx") => {
        setPendingFormat(format);

        try {
            const response = await fetchDocument(format);

            saveBlobResponse(
                response,
                `${filenamePrefix}-${exportDateStamp()}.${format}`,
                EXPORT_MIME_TYPES[format],
            );
        } catch (err) {
            toast.error(getApiError(err) ?? t("export.printMenu.error"));
        } finally {
            setPendingFormat(null);
        }
    };

    return (
        <DropdownMenu>
            <DropdownMenuTrigger
                render={
                    <Button
                        variant="outline"
                        aria-label={ariaLabel}
                        disabled={pendingFormat !== null}
                    />
                }
            >
                {pendingFormat ? (
                    <IconLoader2 className="size-4 animate-spin" />
                ) : (
                    <IconDownload className="size-4" />
                )}
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" side="bottom">
                <DropdownMenuItem
                    onClick={() => download("pdf")}
                    disabled={pendingFormat !== null}
                >
                    <IconFileTypePdf className="size-4" />
                    {t("export.printMenu.downloadPdf")}
                </DropdownMenuItem>
                <DropdownMenuItem
                    onClick={() => download("docx")}
                    disabled={pendingFormat !== null}
                >
                    <IconFileTypeDocx className="size-4" />
                    {t("export.printMenu.downloadWord")}
                </DropdownMenuItem>
            </DropdownMenuContent>
        </DropdownMenu>
    );
}
