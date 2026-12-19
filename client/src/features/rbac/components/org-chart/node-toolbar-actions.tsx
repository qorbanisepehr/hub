import IconArrowUp from "@tabler/icons-react/icons/IconArrowUp";
import IconCrosshair from "@tabler/icons-react/icons/IconCrosshair";
import IconGitBranch from "@tabler/icons-react/icons/IconGitBranch";
import { stopPropagation } from "./utils";
import { t } from "@/lib/i18n";

type NodeToolbarActionsProps = {
    roleId: number;
    onShowAncestors?: (id: number) => void;
    onShowSubtree?: (id: number) => void;
    onFocus?: (id: number) => void;
};

export function NodeToolbarActions({
    roleId,
    onShowAncestors,
    onShowSubtree,
    onFocus,
}: NodeToolbarActionsProps) {
    return (
        <>
            <button
                onClick={stopPropagation(onShowAncestors, roleId)}
                className="flex size-5 items-center justify-center rounded-md border bg-card text-muted-foreground transition-all cursor-pointer hover:bg-accent hover:text-foreground"
                title={t("rbac.chart.showPathToRoot")}
            >
                <IconArrowUp className="size-3" />
            </button>
            <button
                onClick={stopPropagation(onShowSubtree, roleId)}
                className="flex size-5 items-center justify-center rounded-md border bg-card text-muted-foreground transition-all cursor-pointer hover:bg-accent hover:text-foreground"
                title={t("rbac.chart.showSubtreeAsRoot")}
            >
                <IconGitBranch className="size-3" />
            </button>
            <button
                onClick={stopPropagation(onFocus, roleId)}
                className="flex size-5 items-center justify-center rounded-md border bg-card text-muted-foreground transition-all cursor-pointer hover:bg-accent hover:text-foreground"
                title={t("rbac.chart.focusRole")}
            >
                <IconCrosshair className="size-3" />
            </button>
        </>
    );
}
