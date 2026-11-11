import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

/**
 * Merge conditional class names and resolve Tailwind conflicts. Local
 * implementation over clsx + tailwind-merge (both already dependencies) —
 * the same recipe the `cn` package wraps, without the extra dependency.
 */
export function cn(...inputs: ClassValue[]) {
    return twMerge(clsx(inputs));
}

/**
 * Generates page numbers for pagination with ellipsis
 * @param currentPage - Current page number (1-based)
 * @param totalPages - Total number of pages
 * @returns Array of page numbers and ellipsis strings
 *
 * Examples:
 * - Small dataset (≤5 pages): [1, 2, 3, 4, 5]
 * - Near beginning: [1, 2, 3, 4, '...', 10]
 * - In middle: [1, '...', 4, 5, 6, '...', 10]
 * - Near end: [1, '...', 7, 8, 9, 10]
 */
export function getPageNumbers(currentPage: number, totalPages: number) {
    const maxVisiblePages = 5;
    const rangeWithDots: (number | string)[] = [];

    if (totalPages <= maxVisiblePages) {
        for (let i = 1; i <= totalPages; i++) {
            rangeWithDots.push(i);
        }
    } else {
        rangeWithDots.push(1);

        if (currentPage <= 3) {
            for (let i = 2; i <= 4; i++) {
                rangeWithDots.push(i);
            }
            rangeWithDots.push("...", totalPages);
        } else if (currentPage >= totalPages - 2) {
            rangeWithDots.push("...");
            for (let i = totalPages - 3; i <= totalPages; i++) {
                rangeWithDots.push(i);
            }
        } else {
            rangeWithDots.push("...");
            for (let i = currentPage - 1; i <= currentPage + 1; i++) {
                rangeWithDots.push(i);
            }
            rangeWithDots.push("...", totalPages);
        }
    }

    return rangeWithDots;
}
