import { useState } from "react";
import { IconFileUpload, IconFiles, IconPaperclip } from "@tabler/icons-react";

import { Badge } from "@/components/ui/badge";
import { t } from "@/lib/i18n";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/layout";
import { DocumentFileItem } from "@/components/documents/document-file-item";
import { useMeetingDocuments, useUploadMeetingDocument } from "../hooks";
import { formatBytes } from "@/lib/file-utils";
import { MeetingBulkUploadDialog } from "./meeting-bulk-upload-dialog";
import { MeetingUploadDialog } from "./meeting-upload-dialog";

/**
 * The meeting's documents — the one place its registry numbers live now.
 *
 * A مصوبه's number no longer sits on the meeting row (vault idea 567): it is
 * written onto the scan's usage `metadata` when the document is uploaded, so
 * the row below is the number, the category and the file all at once, and
 * there is no second list to hold against it.
 *
 * The rows and the delete action come from the shared document components, so
 * this tab gets the same thumbnail, the same click-to-preview overlay and the
 * same deletion as an employee's documents for free — the registry is one more
 * place documents live, not a second implementation of them. Upload stays
 * local: that endpoint takes no document category, because a board meeting's
 * attachment is a meeting record rather than a section placement, so it does
 * not fit the shared uploader's contract and forcing it to would invent a
 * category the server never asked for.
 */
export function MeetingDocumentsTab({ meetingId }: { meetingId: string }) {
    const { data, isLoading } = useMeetingDocuments(meetingId);
    const upload = useUploadMeetingDocument(meetingId);

    const documents = data?.data ?? [];
    const capabilities = data?.capabilities;

    const [uploadOpen, setUploadOpen] = useState(false);
    const [bulkUploadOpen, setBulkUploadOpen] = useState(false);

    return (
        <Card>
            <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle className="flex items-center gap-2 text-lg">
                    <IconPaperclip />
                    {t("boardMeetings.sections.documents")}
                    {documents.length > 0 && (
                        <Badge variant="outline">
                            {documents.length.toLocaleString("fa-IR")}
                        </Badge>
                    )}
                </CardTitle>
                {capabilities?.upload && (
                    <div className="flex items-center gap-2">
                        <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() => setBulkUploadOpen(true)}
                        >
                            <IconFiles data-icon="inline-start" />
                            {t("boardMeetings.documents.bulkUpload")}
                        </Button>
                        <Button
                            type="button"
                            size="sm"
                            onClick={() => setUploadOpen(true)}
                        >
                            <IconFileUpload data-icon="inline-start" />
                            {t("boardMeetings.documents.upload")}
                        </Button>
                    </div>
                )}
            </CardHeader>

            <CardContent className="flex flex-col gap-4">
                {isLoading ? (
                    <div className="flex flex-col gap-3">
                        <Skeleton className="h-10 w-full" />
                        <Skeleton className="h-10 w-5/6" />
                    </div>
                ) : documents.length === 0 ? (
                    <EmptyState
                        icon={IconPaperclip}
                        message={t("boardMeetings.documents.empty")}
                    />
                ) : (
                    <ul className="divide-y">
                        {documents.map((doc) => (
                            <li key={doc.usage_id} className="py-2.5">
                                <DocumentFileItem
                                    uuid={meetingId}
                                    entity="board-meetings"
                                    doc={doc}
                                    subtitle={[
                                        typeof doc.metadata?.registry_number ===
                                        "string"
                                            ? doc.metadata.registry_number
                                            : null,
                                        doc.category?.name,
                                        doc.size > 0
                                            ? formatBytes(doc.size)
                                            : null,
                                    ]
                                        .filter(Boolean)
                                        .join(" — ")}
                                    // The backend advertises what may be
                                    // done; the component only renders
                                    // the delete affordance when it may.
                                    actionsEnabled={
                                        capabilities?.delete ?? false
                                    }
                                />
                            </li>
                        ))}
                    </ul>
                )}
            </CardContent>

            <MeetingUploadDialog
                meetingId={meetingId}
                open={uploadOpen}
                onOpenChange={setUploadOpen}
                isPending={upload.isPending}
            />

            <MeetingBulkUploadDialog
                meetingId={meetingId}
                open={bulkUploadOpen}
                onOpenChange={setBulkUploadOpen}
            />
        </Card>
    );
}
