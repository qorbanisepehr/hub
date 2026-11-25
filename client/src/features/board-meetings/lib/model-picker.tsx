import { usePermission } from "@/features/auth/components/permission-guard";
import { useAiModels } from "@/features/ai/hooks";
import { PERMISSIONS } from "@/lib/permissions";
import { t } from "@/lib/i18n";
import {
    Select,
    SelectContent,
    SelectGroup,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";

/**
 * The value the model picker stores for "whatever the agent is bound to".
 *
 * Starts with a `|`, which no provider or model name can: a provider name must
 * begin with a letter or digit, and neither name pattern allows `|` at all. So
 * the sentinel cannot collide with a real pair however the registry is filled —
 * which matters now that the picker's values *are* names, where the old numeric
 * ids could never collide with anything.
 */
export const AGENT_DEFAULT = "|inherit";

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

/**
 * Split the picker's value back into the two names the server takes.
 *
 * Both go null together for "inherit": the picker's value is the pair, and
 * sending half of it would ask for a model on a gateway the person did not
 * choose.
 */
export function modelChoice(modelId: string): {
    provider: string | null;
    model: string | null;
} {
    return modelId === AGENT_DEFAULT
        ? { provider: null, model: null }
        : {
              provider: modelId.slice(0, modelId.indexOf("|")),
              model: modelId.slice(modelId.indexOf("|") + 1),
          };
}

/**
 * The shared model picker: which gateway and model a run is asked to use.
 *
 * The model stays a `Select` because it can be twenty rows. It is only offered
 * to a user who may read the registry at all — the endpoint is behind
 * `ai.provider.view`, and a picker that appears and then fails is worse than no
 * picker — so the permission and the models query live here rather than in
 * each caller. The state does not: the value is the caller's decision to keep
 * or drop, and one dialog resetting another's choice is not a saving.
 */
export function ModelPicker({
    value,
    onValueChange,
    className,
}: {
    value: string;
    onValueChange: (value: string) => void;
    /** The trigger's width class; the two pickers in the app differ by one size. */
    className?: string;
}) {
    const canPickModel = usePermission([PERMISSIONS.AI_PROVIDER_VIEW]);
    const { data: models } = useAiModels(canPickModel);

    if (!canPickModel) {
        return null;
    }

    /**
     * Option labels keyed by the value that goes on the wire — and handed to
     * `SelectValue` as its `items` map, which is the point rather than
     * redundancy. Base UI resolves a select's displayed label from the items
     * its `SelectItem`s have registered, and the popup is not mounted until the
     * menu opens, so on a closed trigger nothing is registered and it falls
     * back to printing the raw value. The picker was showing `review` and `5`
     * where it should have shown «پیشنهاد بده» and the model's name.
     */
    const modelLabels: Record<string, string> = {
        [AGENT_DEFAULT]: MODEL_DEFAULT_LABEL,
        ...Object.fromEntries(
            (models?.data ?? []).map((model) => [
                modelValue(model),
                modelLabel(model),
            ]),
        ),
    };

    return (
        <Select
            value={value}
            items={modelLabels}
            onValueChange={(next) => {
                if (next !== null) {
                    onValueChange(next);
                }
            }}
        >
            <SelectTrigger size="sm" className={className}>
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
    );
}
