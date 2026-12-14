import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

import {
    AI_ACTIVE_MODEL,
    AI_ACTIVE_PROVIDER,
    AI_AGENT_CHAT,
    AI_CAPABILITIES,
    AI_POINTS,
    AI_PROVIDERS,
} from "../constants";
import { t } from "@/lib/i18n";
import { MockupShell } from "./mockup-shell";
import { RevealGroup, RevealItem } from "@/components/motion/reveal";
import { SectionHeading } from "./section-heading";
import { SectionPoints } from "./section-points";

/** A labeled form row inside the agent-binding mockup. */
function BindingRow({ label, children }: { label: string; children: ReactNode }) {
    return (
        <div className="space-y-2">
            <p className="text-xs font-medium text-muted-foreground">
                {label}
            </p>
            {children}
        </div>
    );
}

export function AiSection() {
    return (
        <section
            id="ai"
            aria-labelledby="ai-title"
            className="scroll-mt-24 border-b bg-background"
        >
            <div className="mx-auto max-w-6xl px-6 py-20 md:py-24">
                <SectionHeading
                    overline="02 / AI"
                    tag={t("home.ai.tag")}
                    title={t("home.ai.title")}
                    id="ai-title"
                    lead={t("home.ai.lead")}
                />

                <RevealGroup className="mt-14 grid gap-6 lg:grid-cols-2" stagger={0.1}>
                    <RevealItem>
                        <MockupShell title={t("home.ai.bindingTitle")}>
                            <div className="space-y-4">
                                <BindingRow label={t("home.ai.provider")}>
                                    <div className="grid grid-cols-2 gap-2">
                                        {AI_PROVIDERS.map((provider) => {
                                            const active =
                                                provider ===
                                                AI_ACTIVE_PROVIDER;
                                            return (
                                                <span
                                                    key={provider}
                                                    dir="auto"
                                                    className={cn(
                                                        "rounded-lg border px-3 py-2 text-center text-xs font-medium transition-colors",
                                                        active
                                                            ? "border-brand bg-brand/10 text-brand"
                                                            : "bg-background text-muted-foreground",
                                                    )}
                                                >
                                                    {provider}
                                                    {active ? " ✓" : ""}
                                                </span>
                                            );
                                        })}
                                    </div>
                                </BindingRow>
                                <BindingRow label={t("home.ai.model")}>
                                    <p
                                        dir="ltr"
                                        className="rounded-lg border bg-muted/50 px-3 py-2 font-mono text-xs"
                                    >
                                        {AI_ACTIVE_MODEL}
                                    </p>
                                </BindingRow>
                                <p className="text-xs leading-relaxed text-muted-foreground">
                                    {t("home.ai.bindingNote")}
                                </p>
                            </div>
                        </MockupShell>
                    </RevealItem>

                    <RevealItem>
                        <MockupShell
                            title={t("home.ai.runTitle")}
                            action={
                                <span className="rounded-full bg-success/10 px-2 py-0.5 text-[11px] font-medium text-success">
                                    {t("home.ai.runRecorded")}
                                </span>
                            }
                        >
                            <div className="space-y-3">
                                <div className="ms-auto max-w-[85%] rounded-xl rounded-se-sm bg-brand/10 px-4 py-2.5 text-sm leading-relaxed">
                                    {AI_AGENT_CHAT.prompt}
                                </div>
                                <div className="me-auto max-w-[85%] rounded-xl rounded-ss-sm border bg-background px-4 py-3 text-sm leading-relaxed">
                                    {AI_AGENT_CHAT.response}
                                </div>
                                <div className="flex flex-wrap gap-1.5 pt-1">
                                    {AI_CAPABILITIES.map((capability) => (
                                        <span
                                            key={capability}
                                            className="rounded-full border px-2.5 py-1 text-[11px] text-muted-foreground"
                                        >
                                            {capability}
                                        </span>
                                    ))}
                                </div>
                            </div>
                        </MockupShell>
                    </RevealItem>
                </RevealGroup>

                <SectionPoints points={AI_POINTS} />
            </div>
        </section>
    );
}
