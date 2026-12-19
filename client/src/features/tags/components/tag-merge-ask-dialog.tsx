import { useState } from "react";
import IconBolt from "@tabler/icons-react/icons/IconBolt";
import IconShieldCheck from "@tabler/icons-react/icons/IconShieldCheck";
import IconSparkles from "@tabler/icons-react/icons/IconSparkles";
import IconTargetArrow from "@tabler/icons-react/icons/IconTargetArrow";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ResponsiveDialog } from "@/components/ui/responsive-dialog";
import { Spinner } from "@/components/ui/spinner";
import { cn } from "@/lib/utils";
import type { ConsolidationStrategy, TagMergeFocus } from "../types";
import { t } from "@/lib/i18n";

const STRATEGY_HINTS: Record<
    ConsolidationStrategy,
    { label: string; hint: string; icon: typeof IconShieldCheck }
> = {
    conservative: {
        label: t("tags.strategies.conservative"),
        hint: t("tags.ask.conservativeHint"),
        icon: IconShieldCheck,
    },
    balanced: {
        label: t("tags.strategies.balanced"),
        hint: t("tags.ask.balancedHint"),
        icon: IconTargetArrow,
    },
    aggressive: {
        label: t("tags.strategies.aggressive"),
        hint: t("tags.ask.aggressiveHint"),
        icon: IconBolt,
    },
};

interface TagMergeAskDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    isProposing: boolean;
    onSubmit: (focus: TagMergeFocus) => void;
}

/**
 * The question before the proposal: how boldly the model may merge, and
 * whether it looks at the whole registry or one word of it.
 *
 * This exists because the answer is a judgement about *this* hub that no
 * constant gets right: a registry of 338 tags reads differently from one of
 * 20, and "look at the Sonngon family" is a question a person can hold in
 * their head in a way that forty cross-cutting groups are not. Asking first
 * also makes the run's cost visible before it is spent.
 */
export function TagMergeAskDialog({
    open,
    onOpenChange,
    isProposing,
    onSubmit,
}: TagMergeAskDialogProps) {
    const [strategy, setStrategy] =
        useState<ConsolidationStrategy>("balanced");
    const [term, setTerm] = useState("");

    const submit = () => {
        onSubmit({
            strategy,
            term: term.trim() === "" ? null : term.trim(),
        });
    };

    const strategies = Object.entries(STRATEGY_HINTS) as Array<[
        ConsolidationStrategy,
        (typeof STRATEGY_HINTS)[ConsolidationStrategy],
    ]>;

    return (
        <ResponsiveDialog
            open={open}
            onOpenChange={onOpenChange}
            size="lg"
            title={t("tags.ask.title")}
            description={t("tags.ask.description")}
            footer={
                <>
                    <Button
                        type="button"
                        variant="outline"
                        onClick={() => onOpenChange(false)}
                        disabled={isProposing}
                    >
                        {t("common.cancel")}
                    </Button>
                    <Button
                        type="button"
                        onClick={submit}
                        disabled={isProposing}
                    >
                        {isProposing ? (
                            <Spinner />
                        ) : (
                            <IconSparkles className="size-4" />
                        )}
                        {t("tags.ask.submit")}
                    </Button>
                </>
            }
        >
            <div className="grid gap-5 py-2">
                <fieldset className="grid gap-2">
                    <legend className="mb-2 text-sm font-medium">
                        {t("tags.ask.boldness")}
                    </legend>
                    <div
                        role="radiogroup"
                        aria-label={t("tags.ask.boldness")}
                        className="grid gap-2 sm:grid-cols-3"
                    >
                        {strategies.map(([value, option]) => {
                            const active = strategy === value;
                            return (
                                <button
                                    key={value}
                                    type="button"
                                    role="radio"
                                    aria-checked={active}
                                    onClick={() => setStrategy(value)}
                                    className={cn(
                                        "rounded-lg border p-3 text-start transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
                                        active
                                            ? "border-ring bg-accent/60"
                                            : "hover:border-ring/60",
                                    )}
                                >
                                    <span className="flex items-center gap-2 text-sm font-medium">
                                        <option.icon className="size-4" />
                                        {option.label}
                                    </span>
                                    <span className="text-muted-foreground mt-1 block text-xs leading-relaxed">
                                        {option.hint}
                                    </span>
                                </button>
                            );
                        })}
                    </div>
                </fieldset>

                <div className="grid gap-2">
                    <Label htmlFor="tag-merge-term">
                        {t("tags.ask.termLabel")}{" "}
                        <span className="text-muted-foreground font-normal">
                            {t("tags.ask.optional")}
                        </span>
                    </Label>
                    <Input
                        id="tag-merge-term"
                        value={term}
                        onChange={(event) => setTerm(event.target.value)}
                        placeholder={t("tags.ask.termPlaceholder")}
                        disabled={isProposing}
                        onKeyDown={(event) => {
                            if (event.key === "Enter") {
                                event.preventDefault();
                                submit();
                            }
                        }}
                    />
                    <p className="text-muted-foreground text-xs">
                        {t("tags.ask.termHint")}
                    </p>
                </div>
            </div>
        </ResponsiveDialog>
    );
}
