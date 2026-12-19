import { useRef } from "react";
import { toast } from "sonner";
import IconShare from "@tabler/icons-react/icons/IconShare";
import IconLink from "@tabler/icons-react/icons/IconLink";
import IconDownload from "@tabler/icons-react/icons/IconDownload";
import IconBrandWhatsapp from "@tabler/icons-react/icons/IconBrandWhatsapp";
import IconBrandTelegram from "@tabler/icons-react/icons/IconBrandTelegram";
import IconMail from "@tabler/icons-react/icons/IconMail";
import IconDeviceMobile from "@tabler/icons-react/icons/IconDeviceMobile";

import { Button, buttonVariants } from "@/components/ui/button";
import { t } from "@/lib/i18n";
import { ResponsiveDialog } from "@/components/ui/responsive-dialog";
import { QrCode, type QrCodeRef } from "@/components/shared/qr-code";

type ShareDialogProps = {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    url: string;
    title?: string;
    shareTitle?: string;
    shareText?: string;
};

export function ShareDialog({
    open,
    onOpenChange,
    url,
    title = t("share.title"),
    shareTitle,
    shareText,
}: ShareDialogProps) {
    const qrRef = useRef<QrCodeRef>(null);

    const shareLabel = shareTitle ?? title;
    const text = shareText ?? "";

    const handleCopyLink = async () => {
        await navigator.clipboard.writeText(url);
        toast.success(t("share.linkCopied"));
    };

    const handleSystemShare = async () => {
        try {
            await navigator.share({
                title: shareLabel,
                text,
                url,
            });
        } catch {
            await navigator.clipboard.writeText(url);
            toast.success(t("share.linkCopied"));
        }
    };

    const whatsappUrl = `https://wa.me/?text=${encodeURIComponent((text ? text + "\n" : "") + url)}`;
    const telegramUrl = `https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent(shareLabel)}`;
    const smsUrl = `sms:?body=${encodeURIComponent((shareLabel + " " + url).trim())}`;
    const emailUrl = `mailto:?subject=${encodeURIComponent(shareLabel)}&body=${encodeURIComponent(url)}`;

    return (
        <ResponsiveDialog
            open={open}
            onOpenChange={onOpenChange}
            title={title}
            description=""
            footer={
                <>
                    <Button
                        variant="outline"
                        size="sm"
                        className="flex-1"
                        onClick={() => qrRef.current?.download("qr-code")}
                    >
                        <IconDownload className="size-4" />
                        {t("share.downloadQr")}
                    </Button>
                    <Button
                        size="sm"
                        className="flex-1"
                        onClick={handleCopyLink}
                    >
                        <IconLink className="size-4" />
                        {t("share.copyLink")}
                    </Button>
                </>
            }
        >
            <div className="flex flex-col items-center gap-4">
                {/* QR Code */}
                <div className="rounded-xl border bg-background p-0.5">
                    <QrCode ref={qrRef} value={url} size={192} />
                </div>

                {/* URL */}
                <p
                    className="w-full truncate rounded-lg bg-muted px-3 py-2 text-center text-xs text-muted-foreground select-all"
                    dir="ltr"
                >
                    {url}
                </p>

                {/* Share Actions */}
                <div className="flex w-full flex-col gap-2">
                    <Button
                        variant="outline"
                        size="sm"
                        className="w-full justify-start"
                        onClick={handleSystemShare}
                    >
                        <IconShare className="size-4" />
                        {t("share.title")}
                    </Button>
                    <div className="grid grid-cols-2 gap-2">
                        <a
                            href={whatsappUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className={buttonVariants({
                                variant: "outline",
                                size: "sm",
                            })}
                        >
                            <IconBrandWhatsapp className="size-4" />
                            WhatsApp
                        </a>
                        <a
                            href={telegramUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className={buttonVariants({
                                variant: "outline",
                                size: "sm",
                            })}
                        >
                            <IconBrandTelegram className="size-4" />
                            Telegram
                        </a>
                        <a
                            href={emailUrl}
                            className={buttonVariants({
                                variant: "outline",
                                size: "sm",
                            })}
                        >
                            <IconMail className="size-4" />
                            {t("share.email")}
                        </a>
                        <a
                            href={smsUrl}
                            className={buttonVariants({
                                variant: "outline",
                                size: "sm",
                            })}
                        >
                            <IconDeviceMobile className="size-4" />
                            {t("share.sms")}
                        </a>
                    </div>
                </div>
            </div>
        </ResponsiveDialog>
    );
}
