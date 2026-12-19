import { useState } from "react";
import IconFileUpload from "@tabler/icons-react/icons/IconFileUpload";
import IconFiles from "@tabler/icons-react/icons/IconFiles";
import IconPaperclip from "@tabler/icons-react/icons/IconPaperclip";

import { Badge } from "@/components/ui/badge";
import { t } from "@/lib/i18n";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/layout/empty-state";
import { useMeetingDocuments, useUploadMeetingDocument } from "../hooks";
import { MeetingBulkUploadDialog } from "./meeting-bulk-upload-dialog";
import { MeetingUploadDialog } from "./meeting-upload-dialog";
import { MeetingResolutionEditDialog } from "./meeting-resolution-edit-dialog";
import { MeetingResolutionRow } from "./meeting-resolution-row";
import type { MeetingDocumentDto } from "../types";

/**
 * The meeting's resolutions (review table 7.3) — the one place its registry
 * numbers live. A مصوبه's number no longer sits on the meeting row (vault
 * idea 567, ADR-011 decision 9): it is written onto the scan's usage
 * `metadata` when the document is uploaded, so each row below is the
 * number, the title and the file all at once — read off the same usage the
 * upload wrote, with no second list to hold against it.
 *
 * Adding stays the two upload paths (single and bulk — the only ways a new
 * مصوبه enters the hub); the structured rows add the quick edit the review
 * asked for: the pencil re-states the filing's number and title in place,
 * without re-uploading the file. Preview and deletion remain the shared
 * document flows.
 */
export function MeetingDocumentsTab({ meetingId }: { meetingId: string }) {
    const { data, isLoading } = useMeetingDocuments(meetingId);
    const upload = useUploadMeetingDocument(meetingId);

    const documents = data?.data ?? [];
    const capabilities = data?.capabilities;

    const [uploadOpen, setUploadOpen] = useState(false);
    const [bulkUploadOpen, setBulkUploadOpen] = useState(false);
    const [editOpen, setEditOpen] = useState(false);
    const [editing, setEditing] = useState<MeetingDocumentDto | null>(null);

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
                            <li key={doc.usage_id}>
                                <MeetingResolutionRow
                                    meetingId={meetingId}
                                    doc={doc}
                                    canEdit={capabilities?.upload ?? false}
                                    canDelete={capabilities?.delete ?? false}
                                    onEdit={(target) => {
                                        setEditing(target);
                                        setEditOpen(true);
                                    }}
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

            <MeetingResolutionEditDialog
                meetingId={meetingId}
                doc={editing}
                open={editOpen}
                onOpenChange={setEditOpen}
            />
        </Card>
    );
}
