import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { FileUploadField } from "@/components/documents";
import { CV_DOC_CATEGORY_SLUGS } from "@/features/cv/constants";
import { t } from "@/lib/i18n";

type SectionProps = {
    uuid?: string;
};

export function DocumentsSection({ uuid }: SectionProps) {
    if (!uuid) return null;

    return (
        <Card>
            <CardHeader>
                <CardTitle>{t("cv.steps.documents")}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
                <p className="text-sm text-muted-foreground">
                    {t("cv.docs.description")}
                </p>

                <FileUploadField
                    uuid={uuid}
                    entity="cv"
                    categorySlug={CV_DOC_CATEGORY_SLUGS.RESUME}
                    label={t("cv.docs.resumeRequired")}
                    accept=".pdf,image/jpeg,image/png,image/webp"
                    maxFiles={1}
                />

                <FileUploadField
                    uuid={uuid}
                    entity="cv"
                    categorySlug={CV_DOC_CATEGORY_SLUGS.COVER_LETTER}
                    label={t("cv.docs.coverLetter")}
                    accept=".pdf,image/jpeg,image/png,image/webp"
                    maxFiles={1}
                />

                <FileUploadField
                    uuid={uuid}
                    entity="cv"
                    categorySlug={CV_DOC_CATEGORY_SLUGS.PERSONNEL_PHOTO}
                    label={t("cv.docs.personnelPhotoOptional")}
                    accept="image/jpeg,image/png,image/webp"
                    maxFiles={1}
                />

                <FileUploadField
                    uuid={uuid}
                    entity="cv"
                    categorySlug={CV_DOC_CATEGORY_SLUGS.OTHER_DOCUMENTS}
                    label={t("cv.docs.otherDocuments")}
                    accept=".pdf,image/jpeg,image/png,image/webp"
                    multiple
                    maxFiles={3}
                />
            </CardContent>
        </Card>
    );
}
