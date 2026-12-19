import { useState } from "react";
import { useParams } from "@tanstack/react-router";
import { getRouteApi } from "@tanstack/react-router";
import IconFileDescription from "@tabler/icons-react/icons/IconFileDescription";
import IconFileText from "@tabler/icons-react/icons/IconFileText";
import IconAdjustments from "@tabler/icons-react/icons/IconAdjustments";
import IconDownload from "@tabler/icons-react/icons/IconDownload";
import IconFileZip from "@tabler/icons-react/icons/IconFileZip";
import IconPencil from "@tabler/icons-react/icons/IconPencil";
import IconRobot from "@tabler/icons-react/icons/IconRobot";
import IconTag from "@tabler/icons-react/icons/IconTag";
import IconUsers from "@tabler/icons-react/icons/IconUsers";

import { Badge } from "@/components/ui/badge";
import { t } from "@/lib/i18n";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
    Collapsible,
    CollapsibleContent,
    CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "sonner";
import { ErrorPage } from "@/components/layout/error-page";
import { PageHeader } from "@/components/layout/page-header";
import { PageLayout } from "@/components/layout/page-layout";
import { toPersianDate } from "@/lib/date-format";
import {
    EXPORT_MIME_TYPES,
    exportDateStamp,
    saveBlobResponse,
} from "@/lib/download";
import { PERMISSIONS } from "@/lib/permissions";
import type { RichTextImageMap } from "@/components/rich-text/rich-text-model";
import { MeetingDocumentsTab } from "../components/meeting-documents-tab";
import { MeetingEditDialog } from "../components/meeting-edit-dialog";
import { MeetingExportDialog } from "../components/meeting-export-dialog";
import { MeetingMinutesPreview } from "../components/meeting-minutes-preview";
import { MeetingStats } from "../components/meeting-stats";
import {
    useRunProgressChannel,
    useRunStates,
} from "@/lib/realtime/use-run-progress-channel";

import { MeetingSummarySection } from "../components/meeting-summary-section";
import { MeetingTagChips } from "../components/meeting-tag-chips";
import { exportBoardMeetingBundle } from "../api";
import { hasContent, isRunInFlight } from "../summary-read";
import {
    useAcceptMeetingSummary,
    useBoardMeeting,
    useCancelMeetingSummary,
    useDismissMeetingSummary,
    useGenerateMeetingSummary,
    useMeetingDocuments,
} from "../hooks";
import type {
    BoardMeetingDetailResponse,
    MeetingDocumentDto,
    MeetingSummaryFieldName,
} from "../types";
import { toPersianDigits } from "@/lib/jalali";

const route = getRouteApi("/protected/board-meetings/$meetingId");

/**
 * The tab names, mirrored by the route's zod enum. Kept as a closed set here
 * too so the page can narrow `?tab=` to a value it knows how to render — the
 * route drops an unknown value, and a tab list that grew a name the enum forgot
 * would render an empty panel rather than fall back.
 */
const TABS = [
    "preview",
    "analysis",
    "agenda",
    "attendees",
    "documents",
] as const;

type Tab = (typeof TABS)[number];

function isTab(value: unknown): value is Tab {
    return TABS.includes(value as Tab);
}

/**
 * Board meeting detail.
 *
 * Reading order, top to bottom: who this meeting is, what is in it, then the
 * content. The identity bar and the stat row answer the first two without a
 * click, and only the content lives behind tabs — because tabs are for choosing
 * between *kinds* of content, and a reader who has to open each one to find out
 * whether it holds anything is doing the work the stat row should have done.
 *
 * Content-driven tabs, with the analysis tab as the deliberate exception: it is
 * the only one whose empty state is an invitation rather than an absence,
 * because asking is how its content arrives.
 *
 * Approvals and documents are one tab, not two, and it is always rendered:
 * a مصوبه's number is written onto its scan's usage metadata, so the
 * documents tab is where the meeting's registry numbers are read — and it is
 * the only place an upload can start (vault idea 567).
 *
 * Tags have no tab. A tag is a facet of the meeting rather than a section of
 * it — it answers "what is this about", which is the same question the title
 * answers — so the tags sit in the header as links into the filtered list, and
 * editing them happens in the edit dialog. A section of the page devoted to
 * one facet made a reader hunt for a control.
 *
 * The active tab rides the URL rather than component state, so a tab is
 * linkable, survives a refresh, and is what the back button steps through.
 */
export function BoardMeetingDetailPage() {
    const { meetingId } = useParams({
        from: "/protected/board-meetings/$meetingId",
    });
    const search = route.useSearch();
    const navigate = route.useNavigate();

    const [isEditing, setIsEditing] = useState(false);
    const [exportingFormat, setExportingFormat] = useState<
        "pdf" | "docx" | "md" | "zip" | null
    >(null);

    const { data: meeting, isLoading, isError } = useBoardMeeting(meetingId);

    // The document count is the meeting's scanned مصوبات — their numbers sit
    // on each usage's `metadata`, not on the row — so the stats tile and the
    // tab badge read the documents query, the same cache upload/delete
    // invalidate.
    const { data: documentsData } = useMeetingDocuments(String(meetingId));
    const documentCount = documentsData?.data.length ?? 0;

    // An image block in the minutes points at one of these documents by id;
    // its serving URL is the usage's own, so the Document route authorizes it.
    // Only image attachments are offered — a PDF in an <img> can only break.
    const images: RichTextImageMap = Object.fromEntries(
        (documentsData?.data ?? [])
            .filter((usage) => usage.mime_type.startsWith("image/"))
            .map((usage) => [
                usage.document_id,
                { url: usage.url, name: meetingImageLabel(usage) },
            ]),
    );

    const generate = useGenerateMeetingSummary(meetingId);
    const accept = useAcceptMeetingSummary(meetingId);
    const dismiss = useDismissMeetingSummary(meetingId);
    const cancel = useCancelMeetingSummary(meetingId);

    // The sheet is rendered by the server, so there is nothing to hold in the
    // cache and nothing to refetch afterwards: a button's whole job is to ask
    // for the file and hand it to the browser. A failed request is the one case
    // worth saying out loud, because a download that silently does not happen
    // looks to a user like the button is broken.
    //
    // THE SHEET EXPORT IS ONE DIALOG NOW, so this page exports exactly two things and
    // both are single clicks: the bundle, and opening the dialog.
    //
    // It used to be three format buttons plus a fourth for the section list, with
    // two of them dialogs that could answer only half the question — so picking a
    // Word template AND dropping the agenda took two round trips, and neither could
    // do both. Format, template and sections are halves of one decision and the
    // dialog now asks it once.
    const [exportDialogOpen, setExportDialogOpen] = useState(false);

    // The bundle is NOT a sheet export. It carries the attachments' actual bytes and
    // needs a second permission, so it stays its own button rather than becoming a
    // fifth format in the dialog — a choice inside that dialog would have to be
    // refused for a user who may not download some of what it would have contained.
    const handleBundle = async () => {
        setExportingFormat("zip");

        try {
            const response = await exportBoardMeetingBundle(meetingId);

            saveBlobResponse(
                response,
                `board-meeting-${exportDateStamp()}.zip`,
                EXPORT_MIME_TYPES.zip,
            );
        } catch {
            toast.error(t("boardMeetings.toasts.buildFailed"), {
                description: t("boardMeetings.toasts.buildFailedDescription"),
            });
        } finally {
            setExportingFormat(null);
        }
    };

    // The live run states for every meeting this user has in flight, so the
    // summary tab can be told which run is *this* one. Tracked per subject
    // rather than kept as a single "something is running" flag: the same user
    // may have a bulk going and come back to one meeting, and the two must not
    // be confused for each other.
    const {
        states: runStates,
        trails: runTrails,
        track: trackRun,
        forget: forgetRun,
    } = useRunStates();

    // Compared as a string because the route hands the id over as text while
    // the event carries whatever type the server serialised - the two are the
    // same meeting, and a strict `===` would silently never match.
    const runKey = `board-meeting:${meetingId}`;
    const run = runStates.get(runKey) ?? null;
    const runSteps = runTrails.get(runKey)?.steps;

    // Live progress for the runs this user started. The channel hook only
    // invalidates the queries an event names; the states hook files them by
    // subject so this page can pick out its own meeting. `track` is stable
    // across renders, so passing it straight through does not tear the
    // subscription down and rebuild it on every render. Mounted here rather
    // than inside the summary section because this is the page that owns the
    // meeting's cache key, and the section receives the meeting as a prop and
    // has no business knowing it came from a query.
    useRunProgressChannel(trackRun);

    if (isLoading) {
        return (
            <PageLayout>
                <div className="flex flex-col gap-4">
                    <Skeleton className="h-10 w-64" />
                    <Skeleton className="h-16 w-full" />
                    <Skeleton className="h-40 w-full" />
                </div>
            </PageLayout>
        );
    }

    if (isError || !meeting) {
        return (
            <ErrorPage
                title={t("boardMeetings.detail.notFound")}
                homeTo="/board-meetings"
                homeLabel={t("boardMeetings.detail.back")}
            />
        );
    }

    const activeTab: Tab = isTab(search.tab) ? search.tab : "preview";

    function selectTab(tab: string) {
        if (!isTab(tab) || tab === activeTab) {
            return;
        }

        void navigate({ search: (prev) => ({ ...prev, tab }) });
    }

    return (
        <PageLayout>
            <PageHeader
                title={t("boardMeetings.detail.title", {
                    date: toPersianDate(meeting.held_on),
                })}
                description={meeting.title ?? toPersianDigits(meeting.registry_label)}
                backTo="/board-meetings"
                actions={[
                    {
                        icon: <IconDownload />,
                        label: t("boardMeetings.detail.actions.export"),
                        // The permission the trigger carries is the one most of
                        // its choices share, so the button disappears exactly
                        // when nothing inside it can run — and stays visible,
                        // with the bundle hidden, for an export-only reader.
                        permission: PERMISSIONS.BOARD_MEETING_EXPORT,
                        items: [
                            {
                                icon: <IconAdjustments />,
                                label: t("boardMeetings.detail.actions.custom"),
                                // ONE ENTRY FOR THE WHOLE SHEET. It was four: three
                                // formats each exporting on their own, and a
                                // "بخش‌های چاپی" that changed what all three would
                                // contain. So picking a Word template AND dropping
                                // the agenda took two dialogs, and neither could do
                                // both at once.
                                onClick: () => setExportDialogOpen(true),
                                disabled: exportingFormat !== null,
                                // The section list used to be gated behind its own
                                // permission because it SAVED. This does not save —
                                // it changes one request — so the export permission
                                // the trigger already carries is the whole gate, and
                                // a second one would hide the dialog from people who
                                // may perfectly well export.
                            },
                            {
                                icon: <IconFileZip />,
                                label: t("boardMeetings.detail.actions.bundleFull"),
                                onClick: () => void handleBundle(),
                                disabled: exportingFormat !== null,
                                // Two permissions, not one: this archive
                                // carries the attachments' actual bytes, so
                                // the server demands document download too.
                                // "all" because "either" would offer a
                                // download whose only outcome is a 403.
                                permission: [
                                    PERMISSIONS.BOARD_MEETING_EXPORT,
                                    PERMISSIONS.BOARD_MEETING_DOCUMENTS_DOWNLOAD,
                                ],
                                permissionMode: "all",
                            },
                        ],
                    },
                    {
                        icon: <IconPencil />,
                        label: t("boardMeetings.detail.actions.edit"),
                        onClick: () => setIsEditing(true),
                        // The dialog itself also checks this, but the button
                        // must not offer an action the page will refuse.
                        permission: PERMISSIONS.BOARD_MEETING_UPDATE,
                    },
                ]}
            />

            <MeetingIdentity meeting={meeting} />

            <MeetingStats
                meeting={meeting}
                documentCount={documentCount}
                isLoading={false}
            />

            <Tabs value={activeTab} onValueChange={selectTab} className="gap-4">
                <TabsList
                    variant="line"
                    className="w-full justify-start overflow-x-auto overflow-y-clip"
                >
                    <TabsTrigger value="preview">
                        <IconFileText />
                        {t("boardMeetings.detail.tabs.overview")}
                    </TabsTrigger>
                    <TabsTrigger value="analysis">
                        <IconRobot />
                        {t("boardMeetings.detail.tabs.ai")}
                        {isRunInFlight(meeting.summary) && (
                            <Spinner className="size-3" />
                        )}
                    </TabsTrigger>
                    {/*
                    The documents tab is always rendered even when empty:
                    it is the only entry point for an upload.
                */}
                    <TabsTrigger value="documents">
                        <IconFileText />
                        {t("boardMeetings.sections.documents")}{" "}
                        ({documentCount.toLocaleString("fa-IR")})
                    </TabsTrigger>
                    {meeting.agenda.length > 0 && (
                        <TabsTrigger value="agenda">
                            <IconFileDescription />
                            {t("boardMeetings.sections.agenda")}{" "}
                            ({meeting.agenda.length.toLocaleString("fa-IR")})
                        </TabsTrigger>
                    )}
                    {meeting.attendees.length > 0 && (
                        <TabsTrigger value="attendees">
                            <IconUsers />
                            {t("boardMeetings.sections.attendees")}{" "}
                            ({meeting.attendee_count.toLocaleString("fa-IR")})
                        </TabsTrigger>
                    )}
                </TabsList>

                {/*
                    The overview carries a short read of the minutes rather than
                    all of them, and the full text lives in the documents tab
                    below as its own card — so the minutes are on the page
                    without being the page.
                */}
                <TabsContent value="preview">
                    <Card>
                        <CardHeader>
                            <CardTitle className="text-lg">
                                {t("boardMeetings.detail.tabs.summary")}
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            <MeetingMinutesPreview
                                minutes={meeting.minutes}
                                document={meeting.minutes_rich}
                                images={images}
                            />
                        </CardContent>
                    </Card>
                </TabsContent>

                <TabsContent value="analysis">
                    <Card>
                        <CardContent className="pt-6">
                            <MeetingSummarySection
                                summary={meeting.summary}
                                tags={meeting.tags.map((tag) => tag.slug)}
                                run={run}
            steps={runSteps}
                                isGenerating={generate.isPending}
                                isAccepting={accept.isPending}
                                isDismissing={dismiss.isPending}
                                isCancellingRun={cancel.isPending}
                                onGenerate={(payload) =>
                                    generate.mutate(payload)
                                }
                                onCancelRun={() =>
                                    cancel.mutate(undefined, {
                                        // Drop the state the event filed, or
                                        // the block would keep drawing a run
                                        // the server has already ended.
                                        onSuccess: () =>
                                            forgetRun(
                                                `board-meeting:${meetingId}`,
                                            ),
                                    })
                                }
                                onDismiss={() => dismiss.mutate()}
                                onAccept={(
                                    fields: MeetingSummaryFieldName[],
                                    tags: string[],
                                ) =>
                                    accept.mutate({
                                        accepted_fields: fields,
                                        tag_slugs: tags,
                                        // The optimistic-concurrency echo: if a
                                        // newer run replaced the proposal while
                                        // this dialog sat open, the server
                                        // refuses the decision (409) instead of
                                        // applying it to something unseen.
                                        generated_at:
                                            meeting.summary?.pending
                                                ?.generated_at ?? undefined,
                                    })
                                }
                            />
                        </CardContent>
                    </Card>
                </TabsContent>

                <TabsContent value="documents">
                    <MeetingDocumentsTab meetingId={String(meetingId)} />
                </TabsContent>

                {meeting.agenda.length > 0 && (
                    <TabsContent value="agenda">
                        <Card>
                            <CardHeader>
                                <CardTitle className="text-lg">
                                    {t("boardMeetings.sections.agenda")}
                                </CardTitle>
                            </CardHeader>
                            <CardContent>
                                <ol className="flex list-decimal flex-col gap-2 ps-5">
                                    {meeting.agenda.map((item) => (
                                        <li
                                            // Position alone is not an
                                            // identity: the archive files
                                            // sub-items under their parent's
                                            // number, so a real meeting can
                                            // have three items and two
                                            // positions. Position plus text is
                                            // stable across a re-order, which
                                            // an index is not.
                                            key={`${item.position}-${item.title}`}
                                            className="text-sm leading-7"
                                        >
                                            {item.title}
                                        </li>
                                    ))}
                                </ol>
                            </CardContent>
                        </Card>
                    </TabsContent>
                )}

                {meeting.attendees.length > 0 && (
                    <TabsContent value="attendees">
                        <Card>
                            <CardHeader>
                                <CardTitle className="text-lg">
                                    {t("boardMeetings.sections.attendees")}
                                </CardTitle>
                            </CardHeader>
                            <CardContent className="flex flex-wrap gap-2">
                                {meeting.attendees.map((attendee, index) => (
                                    // oxlint-disable-next-line react/no-array-index-key -- attendance entries have no stable identity
                                    <Badge key={index} variant="outline">
                                        {attendee.name}
                                    </Badge>
                                ))}
                            </CardContent>
                        </Card>
                    </TabsContent>
                )}
            </Tabs>

            <MeetingProvenance meeting={meeting} />

            <MeetingExportDialog
                open={exportDialogOpen}
                onOpenChange={setExportDialogOpen}
                meetingId={meetingId}
            />

            <MeetingEditDialog
                open={isEditing}
                onOpenChange={setIsEditing}
                meetingId={String(meetingId)}
                title={meeting.title}
                minutes={meeting.minutes}
                minutesRich={meeting.minutes_rich}
                attendees={meeting.attendees}
                tags={meeting.tags}
                images={images}
            />
        </PageLayout>
    );
}

/** Import provenance, collapsed: which source produced this row, and when. */
function meetingImageLabel(usage: MeetingDocumentDto): string {
    const number =
        typeof usage.metadata?.registry_number === "string"
            ? usage.metadata.registry_number
            : null;
    const title =
        typeof usage.metadata?.title === "string" ? usage.metadata.title : null;

    return [number, title ?? usage.structure_name].filter(Boolean).join(" — ");
}

function MeetingProvenance({
    meeting,
}: {
    meeting: BoardMeetingDetailResponse;
}) {
    const provenance = meeting.provenance ?? {};
    const hasProvenance = Object.keys(provenance).length > 0;

    return (
        <Collapsible>
            <CollapsibleTrigger className="text-muted-foreground text-sm">
                {t("boardMeetings.detail.import.title")}
            </CollapsibleTrigger>
            <CollapsibleContent>
                <div className="text-muted-foreground mt-2 grid gap-2 text-sm sm:grid-cols-3">
                    <div>
                        <p>{t("boardMeetings.detail.import.source")}</p>
                        <p className="text-foreground" dir="ltr">
                            {meeting.origin === "manual"
                                ? t("boardMeetings.detail.import.sourceManual")
                                : meeting.origin}
                        </p>
                    </div>
                    <div>
                        <p>{t("boardMeetings.detail.import.importedAt")}</p>
                        <p className="text-foreground">
                            {meeting.imported_at ?? "—"}
                        </p>
                    </div>
                    <div>
                        <p>{t("boardMeetings.detail.import.dataSource")}</p>
                        <p className="text-foreground text-xs break-all">
                            {hasProvenance ? JSON.stringify(provenance) : "—"}
                        </p>
                    </div>
                </div>
            </CollapsibleContent>
        </Collapsible>
    );
}

/**
 * The meeting's identity, above everything and outside the tabs.
 *
 * Everything here answers "which meeting is this" rather than "what is in it",
 * which is why it stays put while the tabs change — the one thing a person must
 * never lose track of is which record they are reading. The source chips are
 * here rather than inside a tab because they answer "will the next sync touch
 * this row", which is a property of the record rather than of its contents.
 *
 * The tags are here, and they are links. They are the meeting's own facets, so
 * they belong beside its identity rather than in a section of their own, and
 * each one answers "which other meetings are about this?" in a click.
 */
function MeetingIdentity({ meeting }: { meeting: BoardMeetingDetailResponse }) {
    return (
        <div className="flex flex-wrap items-center gap-2 rounded-lg px-4 py-3 text-sm">
            <div className="flex w-full flex-wrap items-center justify-end gap-1">
                <div className="flex gap-1 items-center">
                    {meeting.origin === "manual" ? (
                        // Born human-owned, never synced: this is not a row a
                        // person edited — it is a row a person made. Saying
                        // «ویرایش‌شده» here would blame an edit that never
                        // happened.
                        <Badge variant="outline">
                            {t("boardMeetings.detail.badges.manual")}
                        </Badge>
                    ) : meeting.source_locked ? (
                        <Badge variant="outline">{t("boardMeetings.detail.badges.userEdited")}</Badge>
                    ) : (
                        <Badge variant="secondary">{t("boardMeetings.detail.badges.synced")}</Badge>
                    )}
                    {isRunInFlight(meeting.summary) && (
                        <Badge variant="secondary">{t("boardMeetings.detail.badges.summarizing")}</Badge>
                    )}
                    {hasContent(meeting.summary) && (
                        <Badge variant="success">{t("boardMeetings.detail.badges.hasSummary")}</Badge>
                    )}
                </div>
            </div>

            <div className="flex w-full flex-wrap items-center justify-between gap-1 border-t border-dashed py-2">
                <div className="flex gap-1 items-center">
                    <IconTag className="text-muted-foreground size-4" />
                    <span className="text-muted-foreground text-xs">
                        {t("boardMeetings.tags.label")}
                    </span>
                </div>
                <MeetingTagChips tags={meeting.tags} />
            </div>
        </div>
    );
}
