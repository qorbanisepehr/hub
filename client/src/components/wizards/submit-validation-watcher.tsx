import { useCallback, useEffect, useRef } from "react";
import { useStore } from "@tanstack/react-form";

import type { SubmitValidationResult } from "@/lib/submit-validation";

const DEFAULT_DEBOUNCE_MS = 200;

export type SubmitValidationStatus = {
    isValid: boolean;
    isPending: boolean;
};

type SubmitValidationWatcherProps = {
    form: {
        store: {
            get: () => { values: unknown };
            subscribe: (
                listener: (value: { values: unknown }) => void,
            ) => { unsubscribe: () => void };
        };
    };
    validateSubmit: (values: unknown) => SubmitValidationResult;
    onStatusChange: (status: SubmitValidationStatus) => void;
    debounceMs?: number;
};

/**
 * Keeps full-form submit validation off the typing path: this leaf component
 * is the only subscriber to the whole values tree. While edits settle it
 * reports `isPending`, then validates once after `debounceMs` and notifies the
 * wizard only when the status changes.
 */
export function SubmitValidationWatcher({
    form,
    validateSubmit,
    onStatusChange,
    debounceMs = DEFAULT_DEBOUNCE_MS,
}: SubmitValidationWatcherProps) {
    const values = useStore(form.store, (state) => state.values);
    const onStatusChangeRef = useRef(onStatusChange);
    onStatusChangeRef.current = onStatusChange;
    const debounceMsRef = useRef(debounceMs);
    debounceMsRef.current = debounceMs;

    const lastStatusRef = useRef<SubmitValidationStatus | null>(null);
    const lastValidatedValuesRef = useRef<unknown>(undefined);
    const lastValidatedValidatorRef = useRef<typeof validateSubmit | null>(
        null,
    );

    if (lastStatusRef.current === null) {
        lastStatusRef.current = {
            isValid: validateSubmit(values).success,
            isPending: false,
        };
        lastValidatedValuesRef.current = values;
        lastValidatedValidatorRef.current = validateSubmit;
    }

    const report = useCallback((next: SubmitValidationStatus) => {
        const last = lastStatusRef.current;
        if (
            last !== null &&
            last.isValid === next.isValid &&
            last.isPending === next.isPending
        ) {
            return;
        }
        lastStatusRef.current = next;
        onStatusChangeRef.current(next);
    }, []);

    useEffect(() => {
        const valuesChanged = values !== lastValidatedValuesRef.current;
        const validatorChanged =
            validateSubmit !== lastValidatedValidatorRef.current;

        if (!valuesChanged && !validatorChanged) {
            if (lastStatusRef.current?.isPending) {
                report({
                    isValid: lastStatusRef.current.isValid,
                    isPending: false,
                });
            }
            return;
        }

        if (!valuesChanged && validatorChanged) {
            lastValidatedValidatorRef.current = validateSubmit;
            report({
                isValid: validateSubmit(values).success,
                isPending: false,
            });
            return;
        }

        report({
            isValid: lastStatusRef.current?.isValid ?? false,
            isPending: true,
        });

        const timeout = window.setTimeout(() => {
            lastValidatedValuesRef.current = values;
            lastValidatedValidatorRef.current = validateSubmit;
            report({
                isValid: validateSubmit(values).success,
                isPending: false,
            });
        }, debounceMsRef.current);

        return () => window.clearTimeout(timeout);
    }, [report, validateSubmit, values]);

    return null;
}
