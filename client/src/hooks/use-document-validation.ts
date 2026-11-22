import { useCallback } from "react";
import type { DocumentRequirement } from "@/features/documents/types";
import { formatBytes } from "@/lib/file-utils";
import { t } from "@/lib/i18n";

export function useDocumentValidation(requirement: DocumentRequirement | null) {
    const validateFile = useCallback(
        async (file: File): Promise<string[]> => {
            const errors: string[] = [];

            if (!requirement) return errors;

            // File size
            if (
                requirement.min_file_size &&
                file.size < requirement.min_file_size
            ) {
                errors.push(
                    t("uploads.validation.minSize", {
            size: formatBytes(requirement.min_file_size),
        }),
                );
            }

            if (
                requirement.max_file_size &&
                file.size > requirement.max_file_size
            ) {
                errors.push(
                    t("uploads.validation.maxSize", {
            size: formatBytes(requirement.max_file_size),
        }),
                );
            }

            // MIME type
            if (
                requirement.mime_types &&
                !requirement.mime_types.includes(file.type)
            ) {
                errors.push(t("uploads.validation.format"));
            }

            // Image dimensions
            if (requirement.dimensions && file.type.startsWith("image/")) {
                await new Promise<void>((resolve) => {
                    const img = new Image();
                    const objectUrl = URL.createObjectURL(file);

                    img.addEventListener(
                        "load",
                        () => {
                            URL.revokeObjectURL(objectUrl);
                            const {
                                min_width,
                                min_height,
                                max_width,
                                max_height,
                            } = requirement.dimensions!;

                            if (min_width && img.width < min_width) {
                                errors.push(
                                    t("uploads.validation.minWidth", { n: min_width }),
                                );
                            }
                            if (min_height && img.height < min_height) {
                                errors.push(
                                    t("uploads.validation.minHeight", { n: min_height }),
                                );
                            }
                            if (max_width && img.width > max_width) {
                                errors.push(
                                    t("uploads.validation.maxWidth", { n: max_width }),
                                );
                            }
                            if (max_height && img.height > max_height) {
                                errors.push(
                                    t("uploads.validation.maxHeight", { n: max_height }),
                                );
                            }
                            resolve();
                        },
                        { once: true },
                    );

                    img.addEventListener(
                        "error",
                        () => {
                            URL.revokeObjectURL(objectUrl);
                            errors.push(t("uploads.validation.invalidImage"));
                            resolve();
                        },
                        { once: true },
                    );

                    img.src = objectUrl;
                });
            }

            return errors;
        },
        [requirement],
    );

    return { validateFile };
}
