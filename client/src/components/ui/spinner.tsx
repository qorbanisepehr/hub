import IconLoader2 from "@tabler/icons-react/icons/IconLoader2";
import { t } from "@/lib/i18n";
import { cn } from "@/lib/utils";

function Spinner({ className, ...props }: React.ComponentProps<"svg">) {
    return (
        <IconLoader2
            data-slot="spinner"
            role="status"
            aria-label={t("common.loading")}
            className={cn("size-4 animate-spin", className)}
            {...props}
        />
    );
}

export { Spinner };
