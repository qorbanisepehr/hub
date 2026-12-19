/** Labels/variants for the unified inbox (کارتابل) vocabulary. */

import IconMail from "@tabler/icons-react/icons/IconMail";
import IconMailCheck from "@tabler/icons-react/icons/IconMailCheck";
import IconMailOpened from "@tabler/icons-react/icons/IconMailOpened";

import { t } from "@/lib/i18n";

type Icon = typeof IconMail;

/** Known source keys; unknown keys fall back to the raw key. */
export const SOURCE_LABELS: Record<string, string> = {
    automation: t("reporting.sources.automation"),
    rahkaran: t("reporting.sources.rahkaran"),
    bizagi: t("reporting.sources.bizagi"),
};

export const ALL_SOURCES = Object.keys(SOURCE_LABELS);

export function sourceLabel(key: string): string {
    return SOURCE_LABELS[key] ?? key;
}

/** Unified cartable buckets (mirrors the external mappers' translation). */
export const CARTABLE_ACTION_LABELS: Record<string, string> = {
    action_required: t("reporting.cartableActions.actionRequired"),
    signature: t("reporting.cartableActions.signature"),
    information: t("reporting.cartableActions.information"),
};

export type StatusVariant = "secondary" | "default" | "success";

export const STATUS_CONFIG: Record<
    string,
    { label: string; variant: StatusVariant; icon: Icon }
> = {
    unseen: {
        label: t("reporting.status.unseen"),
        variant: "default",
        icon: IconMail,
    },
    seen: {
        label: t("reporting.status.seen"),
        variant: "secondary",
        icon: IconMailOpened,
    },
    done: {
        label: t("reporting.status.done"),
        variant: "success",
        icon: IconMailCheck,
    },
};

/** Label for a status key, falling back to the raw key when unknown. */
export function statusLabel(key: string): string {
    return STATUS_CONFIG[key]?.label ?? key;
}

/** Icon for a status key, falling back to the unseen icon when unknown. */
export function statusIcon(key: string): Icon {
    return STATUS_CONFIG[key]?.icon ?? IconMail;
}

/** Known unified document types; the list grows as real drivers arrive. */
export const DOCUMENT_TYPE_LABELS: Record<string, string> = {
    letter: t("reporting.documentTypes.letter"),
    request: t("reporting.documentTypes.request"),
    task: t("reporting.documentTypes.task"),
};

export const DOCUMENT_TYPES = Object.keys(DOCUMENT_TYPE_LABELS);

export function documentTypeLabel(key: string): string {
    return DOCUMENT_TYPE_LABELS[key] ?? key;
}
