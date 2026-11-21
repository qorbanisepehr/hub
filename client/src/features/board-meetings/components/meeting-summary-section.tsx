import { useState } from "react";
import {
    IconAlertCircle,
    IconChevronDown,
    IconRobot,
    IconSparkles,
    IconTextScanAi,
} from "@tabler/icons-react";

import { Badge } from "@/components/ui/badge";
import { t } from "@/lib/i18n";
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
import {
    Select,
    SelectContent,
    SelectGroup,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { Spinner } from "@/components/ui/spinner";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { Separator } from "@/components/ui/separator";
import { EmptyState } from "@/components/layout";
import { usePermission } from "@/features/auth/components/permission-guard";
import { PERMISSIONS } from "@/lib/permissions";
import { useAiModels } from "@/features/ai/hooks";
import type {
    RunProgress,
    RunState,
    RunStep,
} from "@/features/realtime/types";
import { RunStatus } from "./run-status";
import {
    SUMMARY_FIELDS,
    SUMMARY_STATUS_VARIANTS,
    fieldLabel,
    reasonText,
    statusText,
} from "../summary-copy";
import { hasContent, isRunInFlight, readFields, runStartedAt } from "../summary-read";
import { SummaryDecision, SummaryValueText } from "./summary-decision";
import type {
    MeetingSummaryArtifact,
    MeetingSummaryFieldName,
    SummaryWriteMode,
} from "../types";

/**
 * The value the model picker stores for "whatever the agent is bound to".
 *
 * Starts with a `|`, which no provider or model name can: a provider name must
 * begin with a letter or digit, and neither name pattern allows `|` at all. So
 * the sentinel cannot collide with a real pair however the registry is filled —
 * which matters now that the picker's values *are* names, where the old numeric
 * ids could never collide with anything.
 */
const AGENT_DEFAULT = "|inherit";

/**
 * The picker's value for one model: `provider|model`.
 *
 * Both halves, because a model name is unique only within a provider and a
 * picker that offered two gateways' identically-named models under one value
 * could not tell them apart. `|` is not legal in either name, so the pair is
 * unambiguous rather than merely conventional.
 */
function modelValue(model: {
    provider_name?: string | null;
    model_name: string;
}): string {
    return `${model.provider_name ?? ""}|${model.model_name}`;
}

/**
 * Option labels keyed by the value that goes on the wire — and handed to
 * `SelectValue` as its `items` map, which is the point rather than redundancy.
 * Base UI resolves a select's displayed label from the items its `SelectItem`s
 * have registered, and the popup is not mounted until the menu opens, so on a
 * closed trigger nothing is registered and it falls back to printing the raw
 * value. The picker was showing `review` and `5` where it should have shown
 * «پیشنهاد بده» and the model's name.
 */
const MODE_LABELS: Record<SummaryWriteMode, string> = {
    review: t("boardMeetings.summary.modes.review"),
    apply: t("boardMeetings.summary.modes.apply"),
};

const MODEL_DEFAULT_LABEL = t("boardMeetings.summary.modelDefault");

/** `provider/model` — the shape a run's attribution reads like. */
function modelLabel(model: {
    provider_name?: string | null;
    display_label: string;
}): string {
    return model.provider_name
        ? `${model.provider_name}/${model.display_label}`
        : model.display_label;
}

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
 * The smart-analysis tab: what a run of the model produced for this meeting,
 * what it proposed that is still undecided, and the controls that start or
 * redo a run.
 *
 * A run *proposes*; it does not write. So this tab has two jobs that are not
 * the same job — showing what the meeting is, and offering an undecided claim
 * for a verdict — and keeping them apart is most of the design. The decision
 * panel is the only callout on the screen because it is the only thing on
 * screen that is a question.
 */
export function MeetingSummarySection({
    summary,
    tags,
    onGenerate,
    onAccept,
    onDismiss,
    onCancelRun,
    isGenerating,
    isAccepting,
    isDismissing,
    isCancellingRun,
    run,
    steps,
}: {
    summary: MeetingSummaryArtifact | null;
    tags: string[];
    onGenerate: (payload: SummaryRunPayload) => void;
    onAccept: (fields: MeetingSummaryFieldName[], tags: string[]) => void;
    onDismiss: () => void;
    /**
     * Stop the run that is under way.
     *
     * Offered only while one is: the live block is the only place it appears,
     * and the block only draws a `queued` or `running` run. Cancelling cannot
     * touch an answered proposal — that is the dismiss decision — so there is
     * nothing to offer once the run has reported.
     */
    onCancelRun: () => void;
    isGenerating: boolean;
    isAccepting: boolean;
    isDismissing: boolean;
    isCancellingRun: boolean;
    /**
     * The live run event for *this* meeting, or null when none has arrived.
     *
     * Passed in rather than subscribed to here: the section receives the
     * meeting as a prop and has no business knowing it came from a query, and
     * the page is what owns which meeting is on screen.
     */
    run: RunProgress | null;
    /** The named steps this run has reported, oldest first. */
    steps?: readonly RunStep[];
}) {
    const canUpdate = usePermission([PERMISSIONS.BOARD_MEETING_UPDATE]);

    const candidate = summary?.pending ?? null;

    /**
     * Whether a run is under way, as the row says it rather than as an event
     * said it earlier.
     *
     * Read from both of the places the stamp can sit — the candidate for a
     * review run, the status for an apply run — because only one of them is
     * touched in each mode, and reading the outer status alone made a review
     * run invisible on a freshly loaded page: the block fell back to the row,
     * the row said `none` or `ok`, and the whole "something is happening"
     * answer came from an event that a refresh has thrown away.
     */
    const isInFlight = isRunInFlight(summary);
    const hasSummary = hasContent(summary);

    /**
     * The latest run's terminal state, read from where that run wrote.
     *
     * A review run leaves the record untouched and reports on the candidate,
     * while an apply run writes itself to the row and clears the candidate. So
     * the candidate is the newest run whenever it exists, and the row's own
     * status is the fallback rather than the first answer. Reading the row first
     * let a fresh review run inherit an older apply failure: the row keeps the
     * status it had, so a run that had just succeeded was announced as failed,
     * with the previous failure's reason attached.
     */
    const runState: RunState | null = isInFlight
        ? "running"
        : candidate !== null
          ? candidate.status === "failed"
            ? "failed"
            : "finished"
          : summary === null
            ? null
            : summary.status === "failed"
              ? "failed"
              : summary.status === "none"
                ? null
                : "finished";

    // The same precedence for the reason: the newest run's, then the row's.
    // Under `review` a failed run is written to `pending`, so the reason may
    // only exist there, and under `apply` it may only exist on the row.
    const errorReason =
        reasonText(candidate?.error ?? null) ??
        reasonText(summary?.error ?? null);

    return (
        <div className="flex flex-col gap-4">
            <div className="flex flex-wrap items-start justify-between gap-2">
                <RunControls
                    canRun={canUpdate}
                    isGenerating={isGenerating}
                    isRunning={isInFlight}
                    onGenerate={onGenerate}
                />

                {summary !== null && !isInFlight && (
                    <Badge variant={SUMMARY_STATUS_VARIANTS[summary.status]}>
                        {statusText(summary.status)}
                    </Badge>
                )}
            </div>

            <RunStatus
                state={runState}
                run={run}
                steps={steps}
                startedAt={runStartedAt(summary)}
                errorReason={errorReason}
                onCancel={canUpdate ? onCancelRun : undefined}
                isCancelling={isCancellingRun}
            />

            {candidate !== null && !isInFlight && (
                <SummaryDecision
                    current={summary ?? candidate}
                    candidate={candidate}
                    currentTags={tags}
                    onAccept={onAccept}
                    onDismiss={onDismiss}
                    isAccepting={isAccepting}
                    isDismissing={isDismissing}
                />
            )}

            {!isInFlight &&
                candidate === null &&
                !hasSummary &&
                !isGenerating && (
                    <EmptyState
                        icon={IconRobot}
                        message={
                            summary === null
                                ? t("boardMeetings.summary.emptyNotGenerated")
                                : t("boardMeetings.summary.emptyNotAccepted")
                        }
                    />
                )}

            {hasSummary && (
                <div className="flex flex-col gap-5">
                    {readFields(summary)
                        // The tag field is deliberately not a content section
                        // here. `suggested_tags` records what a run proposed,
                        // while the meeting's tags live on the pivot, and after
                        // a review-then-accept the two are allowed to differ
                        // because a person may have unticked some. Printing the
                        // model's last proposal as if it were the meeting's
                        // tagging would put two different answers to "what is
                        // this tagged with" on one screen. The field keeps its
                        // regenerate action; the tags have their own tab.
                        .filter((reading) => reading.name !== "suggested_tags")
                        .map((reading) => {
                            const config = SUMMARY_FIELDS.find(
                                (f) => f.name === reading.name,
                            );

                            if (config === undefined) {
                                return null;
                            }

                            const Icon = config.icon;
                            // A field whose state says `ok` but whose timestamp
                            // is null is a value a later run could not replace,
                            // so what is on screen is older than the run that
                            // last reported. Worth saying rather than hiding.
                            const isStale =
                                reading.state?.status === "ok" &&
                                reading.state.generated_at === null;

                            return (
                                <section
                                    key={reading.name}
                                    className="flex flex-col gap-1.5"
                                >
                                    <div className="flex items-center gap-2">
                                        <h4 className="flex items-center gap-1.5 text-sm font-medium">
                                            <Icon />
                                            {config.label}
                                        </h4>

                                        {reading.state?.status === "failed" && (
                                            <Badge variant="outline">
                                                {reasonText(
                                                    reading.state.error,
                                                ) ?? t("boardMeetings.summary.fieldStatuses.failed")}
                                            </Badge>
                                        )}

                                        {isStale && (
                                            <Badge variant="warning">
                                                <IconAlertCircle data-icon="inline-start" />
                                                {t("boardMeetings.summary.stale")}
                                            </Badge>
                                        )}

                                        {canUpdate && (
                                            <Button
                                                variant="ghost"
                                                size="icon-xs"
                                                className="ms-auto"
                                                disabled={
                                                    isGenerating || isInFlight
                                                }
                                                title={t("boardMeetings.summary.regenerateField", {
                                                      label: config.label,
                                                  })}
                                                onClick={() =>
                                                    onGenerate({
                                                        fields: [
                                                            reading.name as MeetingSummaryFieldName,
                                                        ],
                                                        mode: "review",
                                                    })
                                                }
                                            >
                                                <IconTextScanAi />
                                            </Button>
                                        )}
                                    </div>

                                    <div className="ps-6">
                                        {reading.isFilled ? (
                                            <SummaryValueText
                                                value={reading.value}
                                                isList={config.isList}
                                            />
                                        ) : (
                                            <p className="text-muted-foreground text-sm">
                                                {reading.state === null
                                                    ? t("boardMeetings.summary.fieldNotGenerated")
                                                    : t("boardMeetings.summary.fieldWroteNothing")}
                                            </p>
                                        )}
                                    </div>
                                </section>
                            );
                        })}

                    <Separator />

                    <p className="text-muted-foreground text-xs">
                        {summary?.provider && summary.model
                            ? t("boardMeetings.summary.modelLine", {
                                  provider: summary.provider,
                                  model: summary.model,
                              })
                            : t("boardMeetings.summary.modelUnknown")}
                        {summary?.generated_at
                            ? ` · ${summary.generated_at}`
                            : ""}
                    </p>
                </div>
            )}
        </div>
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
function RunControls({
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

    const canPickModel = usePermission([PERMISSIONS.AI_PROVIDER_VIEW]);
    const { data: models } = useAiModels(canPickModel);

    const modelLabels: Record<string, string> = {
        [AGENT_DEFAULT]: MODEL_DEFAULT_LABEL,
        ...Object.fromEntries(
            (models?.data ?? []).map((model) => [
                modelValue(model),
                modelLabel(model),
            ]),
        ),
    };

    const selectedMode = (mode[0] ?? "review") as SummaryWriteMode;

    return (
        <div className="flex flex-wrap items-center gap-2">
            <ToggleGroup
                variant="outline"
                size="sm"
                value={mode}
                onValueChange={(value) => {
                    // Deselecting the only selected item would leave no mode at
                    // all, and the request requires one; keeping the last choice
                    // is the only reading that still means something.
                    if (value.length > 0) {
                        setMode(value as SummaryWriteMode[]);
                    }
                }}
            >
                {(["review", "apply"] as const).map((value) => (
                    <ToggleGroupItem
                        key={value}
                        value={value}
                        aria-label={MODE_LABELS[value]}
                    >
                        {MODE_LABELS[value]}
                    </ToggleGroupItem>
                ))}
            </ToggleGroup>

            {canPickModel && (
                <Select
                    value={modelId}
                    // On the root, not on `SelectValue`: this is what tells
                    // Base UI to print the item label rather than its raw
                    // value. Without it a closed trigger shows `5`, because
                    // the popup items are not registered until it opens.
                    items={modelLabels}
                    onValueChange={(value) => {
                        if (value !== null) {
                            setModelId(value);
                        }
                    }}
                >
                    <SelectTrigger size="sm" className="w-64">
                        <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectGroup>
                            <SelectItem value={AGENT_DEFAULT}>
                                {MODEL_DEFAULT_LABEL}
                            </SelectItem>
                            {(models?.data ?? []).map((model) => (
                                <SelectItem
                                    key={modelValue(model)}
                                    value={modelValue(model)}
                                >
                                    {modelLabel(model)}
                                </SelectItem>
                            ))}
                        </SelectGroup>
                    </SelectContent>
                </Select>
            )}

            <Button
                onClick={() =>
                    onGenerate({
                        mode: selectedMode,
                        // Split back into the two names the server takes. Both
                        // go null together for "inherit": the picker's value is
                        // the pair, and sending half of it would ask for a model
                        // on a gateway the person did not choose.
                        ...(modelId === AGENT_DEFAULT
                            ? { provider: null, model: null }
                            : {
                                  provider: modelId.slice(
                                      0,
                                      modelId.indexOf("|"),
                                  ),
                                  model: modelId.slice(
                                      modelId.indexOf("|") + 1,
                                  ),
                              }),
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
