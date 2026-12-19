import { Link } from "@tanstack/react-router";
import IconCheck from "@tabler/icons-react/icons/IconCheck";
import IconHome from "@tabler/icons-react/icons/IconHome";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ViewSkeleton } from "@/components/layout/view-skeleton";
import { CvResumeView } from "@/features/cv/components/cv-resume-view";
import { useCvDocuments } from "@/features/cv/hooks/use-cv-documents";
import type { Cv } from "@/features/cv/types";
import { t } from "@/lib/i18n";
import { useState } from "react";

export function CvSuccessPage({ cv }: { cv: Cv }) {
    const { documents, isLoading: documentsLoading } = useCvDocuments(cv.uuid);
    const [successMessageOpen, setSuccessMessageOpen] = useState(false);

    return (
        <div className="min-h-screen bg-background pt-16">
            <div className="mx-auto max-w-4xl px-4 py-12">
                {successMessageOpen && (
                    <Card>
                        <CardContent className="pt-6">
                            <div className="text-center space-y-4">
                                <div className="mx-auto flex size-16 items-center justify-center rounded-full bg-primary/10">
                                    <IconCheck className="size-8 text-primary" />
                                </div>
                                <h1 className="text-2xl font-bold">
                                    {t("cv.success.title")}
                                </h1>
                                <p className="text-muted-foreground">
                                    {t("cv.success.description")}
                                </p>
                                <div className="flex flex-col items-center justify-center gap-2 sm:flex-row">
                                    <Button
                                        nativeButton={false}
                                        render={<Link to="/" />}
                                    >
                                        <IconHome className="size-4" />
                                        <span>{t("cv.success.backHome")}</span>
                                    </Button>
                                    <Button
                                        onClick={() =>
                                            setSuccessMessageOpen(false)
                                        }
                                    >
                                        {t("common.close")}
                                    </Button>
                                </div>
                            </div>
                        </CardContent>
                    </Card>
                )}

                <div className="mt-8">
                    <h2 className="mb-4 text-lg font-bold">
                        {t("cv.success.previewTitle")}
                    </h2>
                    {documentsLoading ? (
                        <ViewSkeleton columns={1} />
                    ) : (
                        <CvResumeView cv={cv} documents={documents} />
                    )}
                </div>
            </div>
        </div>
    );
}
