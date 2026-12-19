import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useParams } from "@tanstack/react-router";
import IconHistory from "@tabler/icons-react/icons/IconHistory";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { AccessGate } from "@/components/shared/access-gate";
import { ErrorPage } from "@/components/layout/error-page";
import { FormSkeleton } from "@/components/layout/form-skeleton";
import { QrCode } from "@/components/shared/qr-code";
import { ShareDialog } from "@/components/shared/share-dialog";
import { getCv } from "@/features/cv/api";
import {
    CV_ENTITY,
    CV_STATUS_BADGE_VARIANTS,
    CV_STATUS_LABELS,
} from "@/features/cv/constants";
import { t } from "@/lib/i18n";
import {
    CvFeedbackMenu,
    CvTimelineModal,
} from "@/features/cv/components/cv-lifecycle";
import { cvKeys } from "@/lib/query-keys";
import { CvWizard } from "@/features/cv/components/cv-wizard";
import { CvSuccessPage } from "./cv-success-page";

export function CvFormPage() {
    const { uuid } = useParams({ from: "/public/cv/$uuid" });
    const [shareOpen, setShareOpen] = useState(false);

    const shareUrl = `${window.location.origin}/cv/${uuid}`;

    return (
        <AccessGate
            entity={CV_ENTITY}
            uuid={uuid}
            purpose="edit"
            description={t("cv.form.accessDescription")}
        >
            <CvFormContent uuid={uuid} shareUrl={shareUrl} />

            <ShareDialog
                open={shareOpen}
                onOpenChange={setShareOpen}
                url={shareUrl}
                shareTitle={t("cv.form.shareTitle")}
                shareText={t("cv.form.shareText")}
            />
        </AccessGate>
    );
}

function CvFormContent({
    uuid,
    shareUrl,
}: {
    uuid: string;
    shareUrl: string;
}) {
    const [shareOpen, setShareOpen] = useState(false);
    const [historyOpen, setHistoryOpen] = useState(false);

    const { data, isLoading, isError } = useQuery({
        queryKey: cvKeys.detail(uuid),
        queryFn: () => getCv(uuid),
    });

    const cv = data?.data?.data;

    if (cv && (cv.status === "submitted" || cv.status === "approved")) {
        return <CvSuccessPage cv={cv} />;
    }

    return (
        <div className="min-h-dvh bg-background pt-16">
            <div className="mx-auto max-w-4xl px-4 py-8">
                {/* Header */}
                <div className="mb-8 rounded-xl border bg-card p-4 shadow-sm">
                    <div className="flex items-start justify-between gap-4">
                        <div className="flex-1 text-start">
                            <div className="flex flex-wrap items-center gap-2">
                                <h1 className="text-xl font-bold">{t("cv.form.shareTitle")}</h1>
                                {cv && (
                                    <Badge
                                        variant={
                                            CV_STATUS_BADGE_VARIANTS[
                                                cv.status
                                            ] ?? "secondary"
                                        }
                                    >
                                        {CV_STATUS_LABELS[cv.status] ??
                                            cv.status}
                                    </Badge>
                                )}
                            </div>
                            {cv && (
                                <p className="text-sm text-muted-foreground mt-0.5">
                                    {cv.first_name} {cv.last_name}
                                </p>
                            )}
                        </div>

                        <div className="flex items-center gap-2">
                            {cv && (
                                <>
                                    <CvFeedbackMenu cv={cv} />

                                    <Button
                                        variant="outline"
                                        size="icon"
                                        aria-label={t("cv.actions.history")}
                                        onClick={() => setHistoryOpen(true)}
                                    >
                                        <IconHistory className="size-4" />
                                    </Button>
                                </>
                            )}

                            {cv && (
                                <Button
                                    variant="outline"
                                    onClick={() => setShareOpen(true)}
                                    className="h-24 w-24 p-0 cursor-pointer"
                                >
                                    <QrCode value={shareUrl} size={90} />
                                </Button>
                            )}
                        </div>
                    </div>
                </div>

                {isLoading && <FormSkeleton />}

                {isError && (
                    <ErrorPage
                        title={t("cv.form.loadErrorTitle")}
                        description={t("cv.form.notFound")}
                        homeTo="/"
                    />
                )}

                {cv && <CvWizard key={cv.uuid} cv={cv} />}

                {cv && (
                    <CvTimelineModal
                        cv={cv}
                        open={historyOpen}
                        onOpenChange={setHistoryOpen}
                    />
                )}
            </div>

            {/* Share Modal */}
            <ShareDialog
                open={shareOpen}
                onOpenChange={setShareOpen}
                url={shareUrl}
                shareTitle={t("cv.form.shareTitle")}
                shareText={t("cv.form.shareText")}
            />
        </div>
    );
}
