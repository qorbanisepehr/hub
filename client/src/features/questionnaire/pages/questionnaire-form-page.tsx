import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useParams } from "@tanstack/react-router";

import { Button } from "@/components/ui/button";
import { AccessGate } from "@/components/shared/access-gate";
import { ErrorPage } from "@/components/layout/error-page";
import { FormSkeleton } from "@/components/layout/form-skeleton";
import { QrCode } from "@/components/shared/qr-code";
import { ShareDialog } from "@/components/shared/share-dialog";
import { getQuestionnaire } from "@/features/questionnaire/api";
import { questionnaireKeys } from "@/lib/query-keys";
import { QuestionnaireWizard } from "@/features/questionnaire/components/questionnaire-wizard";
import { QuestionnaireSuccessPage } from "./questionnaire-success-page";
import { t } from "@/lib/i18n";

export function QuestionnaireFormPage() {
    const { uuid } = useParams({ from: "/public/questionnaire/$uuid" });
    const [shareOpen, setShareOpen] = useState(false);

    const shareUrl = `${window.location.origin}/questionnaire/${uuid}`;

    return (
        <AccessGate
            entity="questionnaire"
            uuid={uuid}
            purpose="edit"
            description={t("questionnaire.form.accessDescription")}
        >
            <QuestionnaireFormContent uuid={uuid} shareUrl={shareUrl} />

            <ShareDialog
                open={shareOpen}
                onOpenChange={setShareOpen}
                url={shareUrl}
                shareTitle={t("questionnaire.title")}
                shareText={t("questionnaire.form.shareText")}
            />
        </AccessGate>
    );
}

function QuestionnaireFormContent({
    uuid,
    shareUrl,
}: {
    uuid: string;
    shareUrl: string;
}) {
    const [shareOpen, setShareOpen] = useState(false);

    const { data, isLoading, isError } = useQuery({
        queryKey: questionnaireKeys.detail(uuid),
        queryFn: () => getQuestionnaire(uuid),
    });

    const questionnaire = data?.data?.data;

    if (questionnaire && questionnaire.status === "submitted") {
        return <QuestionnaireSuccessPage />;
    }

    return (
        <div className="min-h-dvh bg-background pt-16">
            <div className="mx-auto max-w-4xl px-4 py-8">
                {/* Header */}
                <div className="mb-8 rounded-xl border bg-card p-4 shadow-sm">
                    <div className="flex items-start justify-between gap-4">
                        <div className="flex-1 text-start">
                            <h1 className="text-xl font-bold">
                                {t("questionnaire.title")}
                            </h1>
                            {questionnaire && (
                                <p className="text-sm text-muted-foreground mt-0.5">
                                    {questionnaire.first_name}{" "}
                                    {questionnaire.last_name}
                                </p>
                            )}
                        </div>

                        <div className="">
                            {questionnaire && (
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
                        title={t("questionnaire.form.loadErrorTitle")}
                        description={t("questionnaire.form.notFound")}
                        homeTo="/"
                    />
                )}

                {questionnaire && (
                    <QuestionnaireWizard
                        key={questionnaire.uuid}
                        questionnaire={questionnaire}
                    />
                )}
            </div>

            {/* Share Modal */}
            <ShareDialog
                open={shareOpen}
                onOpenChange={setShareOpen}
                url={shareUrl}
                shareTitle={t("questionnaire.title")}
                shareText={t("questionnaire.form.shareText")}
            />
        </div>
    );
}
