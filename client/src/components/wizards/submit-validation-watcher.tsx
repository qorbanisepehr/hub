import { useDeferredValue, useEffect, useMemo, useRef } from "react";
import { useStore } from "@tanstack/react-form";

import type { SubmitValidationResult } from "@/lib/submit-validation";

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
    onValidityChange: (isValid: boolean) => void;
};

/**
 * Keeps full-form submit validation off the typing path: this leaf component
 * is the only subscriber to the whole values tree, validates the deferred
 * snapshot, and notifies the wizard only when the validity boolean changes.
 */
export function SubmitValidationWatcher({
    form,
    validateSubmit,
    onValidityChange,
}: SubmitValidationWatcherProps) {
    const values = useStore(form.store, (state) => state.values);
    const deferredValues = useDeferredValue(values);
    const isValid = useMemo(
        () => validateSubmit(deferredValues).success,
        [validateSubmit, deferredValues],
    );

    const onChangeRef = useRef(onValidityChange);
    onChangeRef.current = onValidityChange;
    const lastReportedRef = useRef(isValid);

    useEffect(() => {
        if (lastReportedRef.current === isValid) return;
        lastReportedRef.current = isValid;
        onChangeRef.current(isValid);
    }, [isValid]);

    return null;
}
