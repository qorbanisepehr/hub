import { fa } from "./fa";

/**
 * Dot-paths to the dictionary's string leaves — `t("errors.loadTitle")`
 * type-checks and autocompletes; a typo or a moved key is a compile error,
 * not a missing label at runtime.
 */
export type DotPath<T, Prefix extends string = ""> = T extends string
    ? Prefix
    : {
          [K in keyof T & string]: DotPath<
              T[K],
              Prefix extends "" ? K : `${Prefix}.${K}`
          >;
      }[keyof T & string];

/**
 * Resolves a dictionary path to its Persian string. Optional `{param}`
 * placeholders in the leaf are replaced with the given values.
 */
export function t(
    path: DotPath<typeof fa>,
    params?: Record<string, string | number>,
): string {
    let node: unknown = fa;
    for (const segment of path.split(".")) {
        node = (node as Record<string, unknown>)[segment];
    }
    let text = node as string;
    if (params) {
        for (const [key, value] of Object.entries(params)) {
            text = text.replaceAll(`{${key}}`, String(value));
        }
    }
    return text;
}

export { fa };
export type { Dictionary } from "./fa";
