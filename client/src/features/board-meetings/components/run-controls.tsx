import { useState } from "react";
import IconChevronDown from "@tabler/icons-react/icons/IconChevronDown";
import IconSparkles from "@tabler/icons-react/icons/IconSparkles";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { ResponsiveDialog } from "@/components/ui/responsive-dialog";
import {
    Field,
    FieldDescription,
    FieldLabel,
    FieldLegend,
    FieldSet,
} from "@/components/ui/field";
import { Spinner } from "@/components/ui/spinner";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { t } from "@/lib/i18n";
import { SUMMARY_FIELDS, fieldLabel } from "../summary-copy";
import { AGENT_DEFAULT, ModelPicker, modelChoice } from "../lib/model-picker";
import type { MeetingSummaryFieldName, SummaryWriteMode } from "../types";

const MODE_LABELS: Record<SummaryWriteMode, string> = {
    review: t("boardMeetings.summary.modes.review"),
    apply: t("boardMeetings.summary.modes.apply"),
};

export interface SummaryRunPayload {
    fields?: MeetingSummaryFieldName[];
    mode?: SummaryWriteMode;
    /**
     * The gateway and model for this one run, as names. The pair is what the
     * server needs: a model name says nothing without a provider, and the two
     * are sent separately so a model with no provider is expressible.
     */
    provider?: string | null;
    model?: string | null;
    /** Reconcile with the stored record rather than writing the fields fresh. */
    merge?: boolean;
}

/**
 * The review/apply toggle, shared by the single-run controls and the bulk
 * dialog. Refuses to let the last mode be deselected, because the request
 * requires one — the guard lives here so no caller can forget it.
 */
export function ModeToggle({
    value,
    onValueChange,
}: {
    value: SummaryWriteMode[];
    onValueChange: (mode: SummaryWriteMode[]) => void;
}) {
    return (
        <ToggleGroup
            variant="outline"
            size="sm"
            value={value}
            onValueChange={(next) => {
                // Deselecting the only selected item would leave no mode at
                // all, and the request requires one; keeping the last choice
                // is the only reading that still means something.
                if (next.length > 0) {
                    onValueChange(next as SummaryWriteMode[]);
                }
            }}
        >
            {(["review", "apply"] as const).map((mode) => (
                <ToggleGroupItem
                    key={mode}
                    value={mode}
                    aria-label={MODE_LABELS[mode]}
                >
                    {MODE_LABELS[mode]}
                </ToggleGroupItem>
            ))}
        </ToggleGroup>
    );
}

/**
 * Mode, model, and the two ways to ask for a run.
 *
 * The mode is a two-way choice, so it is a segmented `ToggleGroup` rather than
 * a dropdown: both answers are short, they are the difference between "I will
 * read this" and "overwrite it", and a menu that hides two options behind a
 * click is the wrong control for a decision somebody should be able to see
 * they are making.
 *
 * The model stays a `Select` because it can be twenty rows. It is only offered
 * to a user who may read the registry at all — the endpoint is behind
 * `ai.provider.view`, and a picker that appears and then fails is worse than no
 * picker.
 *
 * Both ways to ask for a run are held while one is under way, and the row is
 * what says so rather than this component's own memory of having been clicked.
 * Two runs of one meeting fight over one `summary` column and the second to
 * land takes the first one's proposal with it, so the disable is not a
 * convenience — it is the visible half of a rule the endpoint refuses on its
 * own, and reading it from the row means a second tab is stopped too.
 */

export function RunControls({
    canRun,
    isGenerating,
    isRunning,
    onGenerate,
}: {
    canRun: boolean;
    isGenerating: boolean;
    isRunning: boolean;
    onGenerate: (payload: SummaryRunPayload) => void;
}) {
    const [mode, setMode] = useState<SummaryWriteMode[]>(["review"]);
    const [modelId, setModelId] = useState<string>(AGENT_DEFAULT);

    const selectedMode = (mode[0] ?? "review") as SummaryWriteMode;

    return (
        <div className="flex flex-wrap items-center gap-2">
            <ModeToggle value={mode} onValueChange={setMode} />

            <ModelPicker
                value={modelId}
                onValueChange={setModelId}
                className="w-64"
            />

            <Button
                onClick={() =>
                    onGenerate({
                        mode: selectedMode,
                        // Split back into the two names the server takes,
                        // both null together for "inherit" — the pair is the
                        // picker's value, and half of it would ask for a model
                        // on a gateway the person did not choose.
                        ...modelChoice(modelId),
                    })
                }
                disabled={!canRun || isGenerating || isRunning}
            >
                {isGenerating || isRunning ? (
                    <Spinner data-icon="inline-start" />
                ) : (
                    <IconSparkles data-icon="inline-start" />
                )}
                {t("boardMeetings.summary.generate")}
            </Button>

            <RegenerateFields
                canRun={canRun}
                isRunning={isRunning}
                onGenerate={onGenerate}
            />
        </div>
    );
}

/**
 * D26's multi-field regeneration: pick the fields that came out wrong, pay for
 * those, leave the rest alone.
 *
 * Which is the point of the whole per-field design — a bad `key_decisions`
 * with a good `executive_summary` is an ordinary outcome, and re-running the
 * whole summary to fix it would throw away the part that was right. A full
 * regeneration is the separate button next to it, and this one starts empty
 * every time: a remembered selection would silently re-run fields the person
 * has since stopped caring about.
 */
function RegenerateFields({
    canRun,
    isRunning,
    onGenerate,
}: {
    canRun: boolean;
    isRunning: boolean;
    onGenerate: (payload: SummaryRunPayload) => void;
}) {
    const [open, setOpen] = useState(false);
    const [picked, setPicked] = useState<MeetingSummaryFieldName[]>([]);
    const [merge, setMerge] = useState(false);

    function submit() {
        if (picked.length === 0) {
            return;
        }

        // Always a proposal. This button is usually pressed *because* somebody
        // is reading the tab, and replacing the value under their cursor is the
        // one outcome that cannot be reviewed.
        onGenerate({ fields: picked, mode: "review", merge });
        setPicked([]);
        setMerge(false);
        setOpen(false);
    }

    return (
        <ResponsiveDialog
            open={open}
            onOpenChange={(next) => {
                setOpen(next);

                if (!next) {
                    setPicked([]);
                }
            }}
            title={t("boardMeetings.summary.regenerateTitle")}
            description={t("boardMeetings.summary.regenerateDescription")}
            trigger={
                <Button variant="outline" disabled={!canRun || isRunning}>
                    <IconChevronDown data-icon="inline-end" />
                    {t("boardMeetings.summary.regenerateFields")}
                </Button>
            }
            footer={
                <>
                    <Button variant="outline" onClick={() => setOpen(false)}>
                        {t("common.cancel")}
                    </Button>
                    <Button
                        onClick={submit}
                        disabled={picked.length === 0 || isRunning}
                    >
                        {t("boardMeetings.summary.regenerate")}
                        {picked.length > 0 &&
                            ` (${picked.length.toLocaleString("fa-IR")})`}
                    </Button>
                </>
            }
        >
            <FieldSet>
                <FieldLegend variant="label">{t("boardMeetings.summary.fieldsLegend")}</FieldLegend>
                <div className="flex flex-col gap-2">
                    {SUMMARY_FIELDS.map((field) => {
                        const Icon = field.icon;

                        return (
                            <Field key={field.name} orientation="horizontal">
                                <Checkbox
                                    checked={picked.includes(field.name)}
                                    onCheckedChange={(checked) =>
                                        setPicked((prev) =>
                                            checked === true
                                                ? [...prev, field.name]
                                                : prev.filter(
                                                      (f) => f !== field.name,
                                                  ),
                                        )
                                    }
                                />
                                <FieldLabel className="font-normal">
                                    <span className="flex items-center gap-2">
                                        <Icon />
                                        {fieldLabel(field.name)}
                                    </span>
                                </FieldLabel>
                            </Field>
                        );
                    })}
                </div>
                {picked.length === 0 && (
                    <FieldDescription>
                        {t("boardMeetings.summary.pickAtLeastOne")}
                    </FieldDescription>
                )}

                {/*
                    The two ways to re-run a field are different requests, not
                    a difficulty setting, so they are two named choices rather
                    than a checkbox whose meaning depends on what is ticked
                    above. Merging is the one that needs the record to already
                    hold something, so it is offered anyway and the server
                    simply reconciles against nothing on a first run.
                */}
                <Field orientation="horizontal">
                    <Checkbox
                        checked={merge}
                        onCheckedChange={(checked) =>
                            setMerge(checked === true)
                        }
                    />
                    <FieldLabel className="font-normal">
                        <span className="flex flex-col gap-0.5">
                            <span>{t("boardMeetings.summary.mergeLabel")}</span>
                            <FieldDescription>
                                {merge
                                    ? t("boardMeetings.summary.mergeOnHint")
                                    : t("boardMeetings.summary.mergeOffHint")}
                            </FieldDescription>
                        </span>
                    </FieldLabel>
                </Field>
            </FieldSet>
        </ResponsiveDialog>
    );
}
