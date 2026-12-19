import IconCamera from "@tabler/icons-react/icons/IconCamera";
import IconPhoto from "@tabler/icons-react/icons/IconPhoto";

import { t } from "@/lib/i18n";
import { ImageUpload } from "@/components/shared/image-upload";

type AvatarUploadProps = {
    avatarUrl: string | null;
    name: string;
    isPending?: boolean;
    onUpload: (file: File) => void;
    onDelete: () => void;
};

export function AvatarUpload({
    avatarUrl,
    name,
    isPending = false,
    onUpload,
    onDelete,
}: AvatarUploadProps) {
    return (
        <ImageUpload
            url={avatarUrl}
            alt={name}
            isPending={isPending}
            onUpload={onUpload}
            onDelete={onDelete}
            containerClassName="size-28 rounded-full"
            accept="image/jpeg,image/png,image/webp,image/gif"
            acceptedTypes={["image/jpeg", "image/png", "image/webp", "image/gif"]}
            typeErrorMessage={t("uploads.avatarTypeError")}
            sizeErrorMessage={t("uploads.avatarSizeError")}
            emptyLabel={t("uploads.emptyAvatar")}
            deleteLabel={t("uploads.deleteAvatar")}
            deleteConfirmLabel={t("common.delete")}
            hoverOverlay={<IconCamera className="size-6 text-white" />}
            fallback={<IconPhoto className="size-7 text-muted-foreground" />}
        />
    );
}
