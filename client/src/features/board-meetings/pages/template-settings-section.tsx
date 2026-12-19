import { useState } from "react";
import IconBook from "@tabler/icons-react/icons/IconBook";
import IconFileText from "@tabler/icons-react/icons/IconFileText";
import IconRefresh from "@tabler/icons-react/icons/IconRefresh";
import IconUpload from "@tabler/icons-react/icons/IconUpload";

import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { EXPORT_MIME_TYPES, saveBlobResponse } from "@/lib/download";
import { t } from "@/lib/i18n";
import { SectionTemplateSettingsCard } from "@/features/board-meetings/pages/section-template-settings-card";
import { TemplateAuthoringGuide } from "@/features/board-meetings/components/template-authoring-guide";
import { usePermission } from "@/features/auth/components/permission-guard";
import {
    useDeleteTemplate,
    useDownloadTemplate,
    usePreviewTemplate,
    useUpdateTemplate,
    useTemplates,
} from "@/features/board-meetings/hooks/use-templates";
import type { TemplateDto } from "@/features/board-meetings/templates-api";
import {
    FORMATS,
    formatMeta,
    type TemplateFormat,
} from "../components/template-settings/formats";
import { JsonTemplateHint } from "../components/template-settings/json-template-hint";
import {
    EmptyTemplateState,
    TemplateListSkeleton,
} from "../components/template-settings/template-list-states";
import { TemplateRow } from "../components/template-settings/template-row";
import { UploadTemplateDialog } from "../components/template-settings/upload-template-dialog";
import { ReplaceTemplateDialog } from "../components/template-settings/replace-template-dialog";

/**
 * The export templates a meeting can be produced with, and the names one may use.
 *
 * TWO THINGS, ONE TAB. The library is what an administrator maintains; the
 * cheat sheet is what makes the library usable, because a person cannot write
 * `{{…}}` into a file without knowing what the names are. A library screen with
 * no cheat sheet would ask everybody to guess.
 *
 * ONE LIBRARY PER FORMAT. The server scopes templates by format — a Word picker
 * must not offer a Markdown frame — so the tabs are the contract, not decoration.
 * A flat list built from one request could only ever show Word, which is how the
 * Markdown and JSON libraries stayed invisible even after the export route learned
 * to fill them.
 *
 * THE CHEAT SHEET GROUPS ROW FIELDS, and the grouping is the whole reason it
 * exists. Repeating names are filled by duplicating a TABLE ROW, so the columns
 * of a group have to sit in one row together — a flat list of names would teach
 * the one mistake that makes an attendance list render as a single line.
 *
 * IT ALSO SAYS WHERE EACH NAME APPEARS. Somebody laying out a template is
 * deciding what goes where, and a flat list of twenty-two keys does not tell
 * them that `attendee.role` lives under the attendees heading.
 *
 * The section keeps the wiring (permissions, format state, data, downloads);
 * the list, its states, its row and both file dialogs live beside it in
 * components/template-settings/.
 */
export function TemplateSettingsSection() {
    const canManage = usePermission(["export-template.manage"]);
    // A preview contains a real meeting, so it needs the permission that lets
    // somebody take a copy of one as well as the one that manages templates.
    const canExportMeetings = usePermission(["board-meeting.export"]);
    const canPreview = canManage && canExportMeetings;

    const [format, setFormat] = useState<TemplateFormat>("docx");

    const { data: templates, isLoading, isFetching, refetch } =
        useTemplates(format);

    const update = useUpdateTemplate(format);
    const remove = useDeleteTemplate(format);
    const preview = usePreviewTemplate();
    const download = useDownloadTemplate();

    const [uploadOpen, setUploadOpen] = useState(false);
    const [replacing, setReplacing] = useState<TemplateDto | null>(null);

    const current = formatMeta(format);

    const downloadPreview = (template: TemplateDto) => {
        preview.mutate(
            { slug: template.slug, format: template.format },
            {
                onSuccess: (response) => {
                    saveBlobResponse(
                        response,
                        `preview-${template.slug}.${template.format}`,
                        EXPORT_MIME_TYPES[template.format] ??
                            "application/octet-stream",
                    );
                },
            },
        );
    };

    // The stored bytes, exactly as uploaded — the first half of the
    // download-edit-replace loop.
    const downloadFile = (template: TemplateDto) => {
        download.mutate(
            { slug: template.slug, format: template.format },
            {
                onSuccess: (response) => {
                    saveBlobResponse(
                        response,
                        `${template.slug}.${template.format}`,
                        EXPORT_MIME_TYPES[template.format] ??
                            "application/octet-stream",
                    );
                },
            },
        );
    };

    return (
        <div className="grid gap-6">
            <Tabs defaultValue="templates" className="grid gap-6">
                <TabsList className="inline-flex w-full max-w-full items-center gap-1 rounded-xl bg-muted/60 p-1 sm:w-auto">
                    <TabsTrigger value="templates" className="gap-1.5 rounded-lg px-4 py-2">
                        <IconFileText className="size-4" />
                        {t("boardMeetings.templates.tabs.library")}
                    </TabsTrigger>
                    <TabsTrigger value="guide" className="gap-1.5 rounded-lg px-4 py-2">
                        <IconBook className="size-4" />
                        {t("boardMeetings.templates.tabs.guide")}
                    </TabsTrigger>
                </TabsList>

                <TabsContent value="templates" className="grid gap-6">
                    {/* Sections first. A template that decides WHICH parts of a
                        meeting print is the more fundamental question than the file
                        Word is built from, and it is the one with no screen anywhere
                        else. */}
                    <SectionTemplateSettingsCard />

                    <Card className="gap-0 overflow-hidden rounded-2xl border border-border/60 bg-card shadow-md">
                        <CardHeader className="gap-4 border-b bg-gradient-to-br from-primary/5 via-muted/20 to-transparent p-5">
                            <div className="flex flex-wrap items-start justify-between gap-3">
                                <div className="flex min-w-0 items-start gap-3">
                                    <div className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary">
                                        <IconFileText className="size-5" />
                                    </div>

                                    <div className="grid gap-1">
                                        <CardTitle className="text-base">
                                            {t("boardMeetings.templates.libraryTitle")}
                                        </CardTitle>
                                        <CardDescription className="max-w-2xl">
                                            {t("boardMeetings.templates.libraryDescriptionLead")}{" "}
                                            <span
                                                className="mx-1 font-medium"
                                                dir="ltr"
                                            >
                                                {"{{content}}"}
                                            </span>{" "}
                                            {t("boardMeetings.templates.libraryDescriptionTail")}
                                        </CardDescription>
                                    </div>
                                </div>

                                <div className="flex items-center gap-2">
                                    <Button
                                        type="button"
                                        variant="outline"
                                        size="icon-sm"
                                        title={t("boardMeetings.templates.refresh")}
                                        aria-label={t("boardMeetings.templates.refresh")}
                                        onClick={() => void refetch()}
                                        disabled={isFetching}
                                    >
                                        {isFetching ? (
                                            <Spinner className="size-4" />
                                        ) : (
                                            <IconRefresh className="size-4" />
                                        )}
                                    </Button>

                                    {canManage && (
                                        <Button
                                            type="button"
                                            onClick={() => setUploadOpen(true)}
                                        >
                                            <IconUpload className="size-4" />
                                            {t("boardMeetings.templates.upload")}
                                        </Button>
                                    )}
                                </div>
                            </div>

                            <Tabs
                                value={format}
                                onValueChange={(value) =>
                                    setFormat(value as TemplateFormat)
                                }
                            >
                                <TabsList className="grid w-full grid-cols-3 gap-1 rounded-xl bg-muted/60 p-1 sm:flex sm:w-fit">
                                    {FORMATS.map(({ key, label, icon: Icon }) => (
                                        <TabsTrigger
                                            key={key}
                                            value={key}
                                            className="gap-1.5 rounded-lg px-3 py-2 data-[state=active]:shadow-sm"                                        >
                                            <Icon className="size-4" />
                                            {label}
                                        </TabsTrigger>
                                    ))}
                                </TabsList>
                            </Tabs>
                        </CardHeader>

                        <CardContent className="p-0">
                            <div className="flex items-center justify-between gap-2 border-b bg-muted/10 px-5 py-3 text-xs text-muted-foreground">
                                <span>
                                    {current.label} ·{" "}
                                    {t("boardMeetings.templates.templateCount", {
                                        count: templates?.length ?? 0,
                                    })}
                                </span>
                                <span className="hidden sm:inline">
                                    {t("boardMeetings.templates.noTemplateHint")}
                                </span>
                            </div>

                            {format === "json" && (
                                <JsonTemplateHint className="m-4" />
                            )}

                            {isLoading ? (
                                <TemplateListSkeleton />
                            ) : templates && templates.length > 0 ? (
                                <ul className="divide-y">
                                    {templates.map((template) => (
                                        <TemplateRow
                                            key={template.slug}
                                            template={template}
                                            canManage={canManage}
                                            canPreview={canPreview}
                                            isPending={
                                                update.isPending || remove.isPending
                                            }
                                            isPreviewing={
                                                preview.isPending &&
                                                preview.variables?.slug ===
                                                    template.slug
                                            }
                                            isDownloading={
                                                download.isPending &&
                                                download.variables?.slug ===
                                                    template.slug
                                            }
                                            onPreview={() =>
                                                downloadPreview(template)
                                            }
                                            onDownload={() => downloadFile(template)}
                                            onReplace={() =>
                                                setReplacing(template)
                                            }
                                            onMakeDefault={() =>
                                                update.mutate({
                                                    slug: template.slug,
                                                    is_default: true,
                                                })
                                            }
                                            onDelete={() =>
                                                remove.mutate(template.slug)
                                            }
                                        />
                                    ))}
                                </ul>
                            ) : (
                                <EmptyTemplateState
                                    format={current}
                                    canManage={canManage}
                                    onUpload={() => setUploadOpen(true)}
                                />
                            )}
                        </CardContent>
                    </Card>
                </TabsContent>

                <TabsContent value="guide">
                    <TemplateAuthoringGuide format={format} />
                </TabsContent>
            </Tabs>

            <UploadTemplateDialog
                open={uploadOpen}
                onOpenChange={setUploadOpen}
                format={format}
                onUploaded={(uploaded) => {
                    const match = FORMATS.find(
                        (option) => option.key === uploaded,
                    );

                    if (match) {
                        setFormat(match.key);
                    }
                }}
            />

            <ReplaceTemplateDialog
                template={replacing}
                onDownload={
                    replacing ? () => downloadFile(replacing) : undefined
                }
                onOpenChange={(open) => {
                    if (!open) {
                        setReplacing(null);
                    }
                }}
            />
        </div>
    );
}
