import IconBraces from "@tabler/icons-react/icons/IconBraces";
import IconFileTypeDoc from "@tabler/icons-react/icons/IconFileTypeDoc";
import IconFileTypeTxt from "@tabler/icons-react/icons/IconFileTypeTxt";

/**
 * The template formats the server scopes libraries by — one library per
 * format, so the tabs are the contract, not decoration. Shared by the
 * settings section, the list, and both file dialogs.
 */
export const FORMATS = [
    {
        key: "docx",
        label: "Word",
        icon: IconFileTypeDoc,
        accept: ".docx",
        tone: "border-sky-500/20 bg-sky-500/10 text-sky-600 dark:text-sky-400",
    },
    {
        key: "md",
        label: "Markdown",
        icon: IconFileTypeTxt,
        accept: ".md",
        tone: "border-violet-500/20 bg-violet-500/10 text-violet-600 dark:text-violet-400",
    },
    {
        key: "json",
        label: "JSON",
        icon: IconBraces,
        accept: ".json",
        tone: "border-amber-500/20 bg-amber-500/10 text-amber-600 dark:text-amber-400",
    },
] as const;

export type TemplateFormatMeta = (typeof FORMATS)[number];

export type TemplateFormat = TemplateFormatMeta["key"];

export function formatMeta(format: string): TemplateFormatMeta {
    return FORMATS.find((option) => option.key === format) ?? FORMATS[0];
}
