import { Link } from "@tanstack/react-router";
import IconCheck from "@tabler/icons-react/icons/IconCheck";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { t } from "@/lib/i18n";

export function QuestionnaireSuccessPage() {
    return (
        <div className="min-h-screen bg-background">
            <div className="mx-auto max-w-2xl px-4 py-12">
                <Card>
                    <CardContent className="pt-6">
                        <div className="text-center space-y-4">
                            <div className="mx-auto flex size-16 items-center justify-center rounded-full bg-primary/10">
                                <IconCheck className="size-8 text-primary" />
                            </div>
                            <h1 className="text-2xl font-bold">{t("questionnaire.success.title")}</h1>
                            <p className="text-muted-foreground">
                                {t("questionnaire.success.description")}
                            </p>
                            <div className="flex flex-col items-center justify-center gap-2 sm:flex-row">
                                <Button render={<Link to="/" />}>
                                    {t("questionnaire.success.backHome")}
                                </Button>
                            </div>
                        </div>
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}
