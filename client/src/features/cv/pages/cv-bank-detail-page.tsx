import { useState } from "react";
import type { ReactNode } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useParams } from "@tanstack/react-router";
import IconCheck from "@tabler/icons-react/icons/IconCheck";
import IconDownload from "@tabler/icons-react/icons/IconDownload";
import IconFilePlus from "@tabler/icons-react/icons/IconFilePlus";
import IconHistory from "@tabler/icons-react/icons/IconHistory";
import IconLoader2 from "@tabler/icons-react/icons/IconLoader2";
import IconShare from "@tabler/icons-react/icons/IconShare";
import IconX from "@tabler/icons-react/icons/IconX";
import { isAxiosError } from "axios";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ResponsiveDialog } from "@/components/ui/responsive-dialog";
import { ErrorPage } from "@/components/layout/error-page";
import { PageHeader } from "@/components/layout/page-header";
import { PageLayout } from "@/components/layout/page-layout";
import { ViewSkeleton } from "@/components/layout/view-skeleton";
import { ShareDialog } from "@/components/shared/share-dialog";
import { DocumentPrintMenu } from "@/components/shared/document-print-menu";
import { CvResumeView } from "@/features/cv/components/cv-resume-view";
import {
    CvFeedbackMenu,
    CvTimelineModal,
} from "@/features/cv/components/cv-lifecycle";
import {
    approveCv,
    createQuestionnaireFromCv,
    fetchCvDocument,
    getCvBankDetail,
    rejectCv,
} from "@/features/cv/api";
import {
    CV_STATUS_BADGE_VARIANTS,
    CV_STATUS_LABELS,
} from "@/features/cv/constants";
import { t } from "@/lib/i18n";
import { cvKeys } from "@/lib/query-keys";
import { getApiError } from "@/lib/error-utils";
import { toPersianDate } from "@/lib/date-format";
import { getUserDisplayName } from "@/lib/user-display";

function MetaRow({ label, value }: { label: string; value: ReactNode }) {
    return (
        <div className="flex flex-col gap-0.5">
            <span className="text-xs text-muted-foreground">{label}</span>
            <span className="text-sm">
                {value || <span className="text-muted-foreground">—</span>}
            </span>
        </div>
    );
}

export function CvBankDetailPage() {
    const { id } = useParams({ from: "/protected/cvs/$id" });
    const queryClient = useQueryClient();
    const [rejectOpen, setRejectOpen] = useState(false);
    const [rejectReason, setRejectReason] = useState("");
    const [historyOpen, setHistoryOpen] = useState(false);
    const [shareOpen, setShareOpen] = useState(false);
    const [shareQuestionnaireUuid, setShareQuestionnaireUuid] = useState<
        string | null
    >(null);

    const { data, isLoading, isError, error } = useQuery({
        queryKey: cvKeys.bankDetail(id),
        queryFn: () => getCvBankDetail(id),
    });

    const cv = data?.data?.data;

    const invalidate = () => {
        queryClient.invalidateQueries({ queryKey: cvKeys.bankDetail(id) });
        queryClient.invalidateQueries({ queryKey: cvKeys.all });
    };

    const approveMutation = useMutation({
        mutationFn: () => approveCv(cv!.uuid),
        onSuccess: () => {
            toast.success(t("cv.detail.approveToast"));
            invalidate();
        },
        onError: (err) => toast.error(getApiError(err)),
    });

    const rejectMutation = useMutation({
        mutationFn: () => rejectCv(cv!.uuid, rejectReason),
        onSuccess: () => {
            toast.success(t("cv.detail.rejectToast"));
            setRejectOpen(false);
            setRejectReason("");
            invalidate();
        },
        onError: (err) => toast.error(getApiError(err)),
    });

    const createQuestionnaireMutation = useMutation({
        mutationFn: () => createQuestionnaireFromCv(cv!.uuid),
        onSuccess: (response) => {
            const questionnaire = response.data?.data;
            toast.success(t("cv.detail.questionnaireCreated"));
            invalidate();
            if (questionnaire?.uuid) {
                setShareQuestionnaireUuid(questionnaire.uuid);
                setShareOpen(true);
            }
        },
        onError: (err) => toast.error(getApiError(err)),
    });

    if (isLoading) {
        return <ViewSkeleton columns={1} />;
    }

    if (isError) {
        const status = isAxiosError(error) ? error.response?.status : undefined;

        return (
            <ErrorPage
                status={status}
                title={getApiError(error) ?? undefined}
                homeTo="/cvs"
            />
        );
    }

    if (!cv) {
        return (
            <ErrorPage
                status={404}
                title={t("cv.detail.notFound")}
                homeTo="/cvs"
            />
        );
    }

    const canForward = cv.status === "submitted" || cv.status === "approved";
    const linkedQuestionnaire = cv.questionnaire?.uuid ?? null;

    const openShare = (uuid: string) => {
        setShareQuestionnaireUuid(uuid);
        setShareOpen(true);
    };

    return (
        <PageLayout>
            <PageHeader
                title={`${cv.first_name} ${cv.last_name}`}
                description={cv.email ?? undefined}
                backTo="/cvs"
            >
                <div className="flex flex-wrap items-center gap-2">
                    <CvFeedbackMenu cv={cv} />

                    {/* Gated like this page (cv.view): the printable CV is the
                        same data the bank detail already renders. */}
                    <DocumentPrintMenu
                        filenamePrefix={`cv-${cv.uuid}`}
                        fetchDocument={(format) =>
                            fetchCvDocument(cv.uuid, format)
                        }
                    />

                    {cv.resume_document?.download_url && (
                        <Button
                            variant="outline"
                            nativeButton={false}
                            render={
                                <a
                                    href={cv.resume_document.download_url}
                                    aria-label={t("cv.actions.downloadResume")}
                                />
                            }
                        >
                            <IconDownload className="size-4" />
                            {t("cv.actions.downloadResume")}
                        </Button>
                    )}

                    <Button
                        variant="outline"
                        size="icon"
                        aria-label={t("cv.actions.history")}
                        onClick={() => setHistoryOpen(true)}
                    >
                        <IconHistory className="size-4" />
                    </Button>

                    {canForward &&
                        !linkedQuestionnaire &&
                        cv.capabilities.create_questionnaire && (
                            <Button
                                variant="outline"
                                disabled={
                                    createQuestionnaireMutation.isPending
                                }
                                onClick={() =>
                                    createQuestionnaireMutation.mutate()
                                }
                            >
                                {createQuestionnaireMutation.isPending ? (
                                    <IconLoader2 className="size-4 animate-spin" />
                                ) : (
                                    <IconFilePlus className="size-4" />
                                )}
                                {t("cv.detail.createQuestionnaire")}
                            </Button>
                        )}

                    {linkedQuestionnaire && (
                        <Button
                            variant="outline"
                            onClick={() => openShare(linkedQuestionnaire)}
                        >
                            <IconShare className="size-4" />
                            {t("cv.detail.share")}
                        </Button>
                    )}

                    {canForward && !linkedQuestionnaire && cv.capabilities.reject && (
                        <Button
                            variant="destructive"
                            disabled={rejectMutation.isPending}
                            onClick={() => setRejectOpen(true)}
                        >
                            <IconX className="size-4" />
                            {t("cv.actions.reject")}
                        </Button>
                    )}

                    {cv.status === "submitted" && cv.capabilities.approve && (
                        <Button
                            disabled={
                                approveMutation.isPending ||
                                createQuestionnaireMutation.isPending
                            }
                            onClick={() => approveMutation.mutate()}
                        >
                            {approveMutation.isPending ? (
                                <IconLoader2 className="size-4 animate-spin" />
                            ) : (
                                <IconCheck className="size-4" />
                            )}
                            {t("cv.actions.approve")}
                        </Button>
                    )}
                </div>
            </PageHeader>

            <Card>
                <CardContent className="pt-6">
                    <div className="flex flex-wrap items-center gap-2">
                        <Badge
                            variant={
                                CV_STATUS_BADGE_VARIANTS[cv.status] ??
                                "secondary"
                            }
                        >
                            {CV_STATUS_LABELS[cv.status] ?? cv.status}
                        </Badge>
                        <Badge variant="outline">
                            {t("cv.fields.versionBadge", { n: cv.version })}
                        </Badge>
                        {cv.reviewer && (
                            <span className="text-xs text-muted-foreground">
                                {t("cv.detail.approvedBy", {
                                    name: getUserDisplayName(cv.reviewer),
                                })}
                                {cv.reviewer.role
                                    ? ` (${cv.reviewer.role})`
                                    : ""}
                            </span>
                        )}
                    </div>

                    <div className="mt-4 grid grid-cols-1 gap-4 border-t pt-4 md:grid-cols-3">
                        <MetaRow label={t("cv.fields.mobile")} value={cv.mobile} />
                        <MetaRow
                            label={t("cv.fields.createdAt")}
                            value={toPersianDate(cv.created_at)}
                        />
                        <MetaRow
                            label={t("cv.fields.updatedAt")}
                            value={toPersianDate(cv.updated_at)}
                        />
                    </div>
                </CardContent>
            </Card>

            <CvResumeView cv={cv} documents={cv.documents ?? []} />

            <CvTimelineModal
                cv={cv}
                open={historyOpen}
                onOpenChange={setHistoryOpen}
            />

            <ResponsiveDialog
                open={rejectOpen}
                onOpenChange={setRejectOpen}
                title={t("cv.actions.reject")}
                description={t("cv.detail.rejectDescription")}
                footer={
                    <>
                        <Button
                            variant="ghost"
                            onClick={() => setRejectOpen(false)}
                        >
                            {t("common.cancel")}
                        </Button>
                        <Button
                            disabled={
                                rejectMutation.isPending ||
                                rejectReason.trim().length === 0
                            }
                            onClick={() => rejectMutation.mutate()}
                        >
                            {rejectMutation.isPending ? (
                                <IconLoader2 className="size-4 animate-spin" />
                            ) : (
                                <IconCheck className="size-4" />
                            )}
                            {t("cv.actions.reject")}
                        </Button>
                    </>
                }
            >
                <div className="space-y-2">
                    <Label htmlFor="reject-reason">{t("cv.detail.reason")}</Label>
                    <Input
                        id="reject-reason"
                        value={rejectReason}
                        onChange={(e) => setRejectReason(e.target.value)}
                        placeholder={t("cv.detail.reasonPlaceholder")}
                    />
                </div>
            </ResponsiveDialog>

            {shareQuestionnaireUuid && (
                <ShareDialog
                    open={shareOpen}
                    onOpenChange={setShareOpen}
                    title={t("cv.detail.shareQuestionnaire")}
                    url={`${window.location.origin}/questionnaire/${shareQuestionnaireUuid}`}
                />
            )}
        </PageLayout>
    );
}
