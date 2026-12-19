import { DataTableColumnHeader } from "@/components/data-table/column-header";
import { t } from "@/lib/i18n";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { toPersianDate } from "@/lib/date-format";
import { Link } from "@tanstack/react-router";
import type { ColumnDef, StockFeatures } from "@tanstack/react-table";
import {
    AUDIT_CATEGORY_ICONS,
    AUDIT_CATEGORY_LABELS,
    AUDIT_EVENT_LABELS,
} from "./constants";
import type { AuditLog } from "./types";

function ActorCell({ actor }: { actor: AuditLog["actor"] }) {
    if (actor.type === "system")
        return (
            <span className="text-muted-foreground">
                {t("audit.actorTypes.system")}
            </span>
        );
    if (!actor.id) return <span>—</span>;

    const displayName =
        actor.display_name ??
            actor.name ??
            t("audit.list.userFallback", { id: actor.id });
    const initials = displayName
        .split(" ")
        .map((n) => n[0])
        .join("")
        .toUpperCase()
        .slice(0, 2);

    return (
        <div className="flex items-center gap-2">
            <Avatar className="size-8">
                {actor.avatar_url && (
                    <AvatarImage src={actor.avatar_url} alt={displayName} />
                )}
                <AvatarFallback className="text-xs">{initials}</AvatarFallback>
            </Avatar>
            <div className="flex flex-col min-w-0">
                <span className="truncate font-medium text-sm">
                    {displayName}
                </span>
                {actor.role.name && (
                    <span className="text-xs text-muted-foreground truncate">
                        {actor.role.name}
                    </span>
                )}
            </div>
        </div>
    );
}

export function getAuditLogColumns(): ColumnDef<StockFeatures, AuditLog>[] {
    return [
        {
            accessorKey: "event",
            header: ({ column }) => (
                <DataTableColumnHeader column={column} title={t("audit.columns.event")} />
            ),
            cell: ({ row }) => {
                const event = row.original.event;
                const label = AUDIT_EVENT_LABELS[event] ?? event;
                return (
                    <Link
                        to="/audit/$logId"
                        params={{ logId: String(row.original.id) }}
                        className="font-medium hover:underline"
                    >
                        {label}
                    </Link>
                );
            },
        },
        {
            accessorKey: "category",
            header: ({ column }) => (
                <DataTableColumnHeader column={column} title={t("audit.columns.category")} />
            ),
            cell: ({ row }) => {
                const category = row.original.category;

                const Icon = AUDIT_CATEGORY_ICONS[category] ?? null;
                return (
                    <div className="flex items-center gap-0.5 text-xs">
                        {/* <span
                            className={
                                "size-2 rounded-full inline-flex bg-" +
                                AUDIT_CATEGORY_VARIANTS[category]
                            }
                        ></span> */}
                        {Icon && <Icon className="size-4" />}
                        {AUDIT_CATEGORY_LABELS[category] ?? category}
                    </div>
                );
            },
        },
        {
            accessorKey: "actor.id",
            header: t("audit.columns.user"),
            enableSorting: false,
            cell: ({ row }) => <ActorCell actor={row.original.actor} />,
        },
        {
            accessorKey: "description",
            header: t("audit.columns.description"),
            enableSorting: false,
            cell: ({ row }) => (
                <span className="line-clamp-1 max-w-[300px]">
                    {row.original.description ?? "—"}
                </span>
            ),
        },
        {
            accessorKey: "ip_address",
            header: "IP",
            enableSorting: false,
            cell: ({ row }) => (
                <span className="font-mono text-xs">
                    {row.original.ip_address ?? "—"}
                </span>
            ),
        },
        {
            accessorKey: "created_at",
            header: ({ column }) => (
                <DataTableColumnHeader column={column} title={t("audit.columns.date")} />
            ),
            cell: ({ row }) => (
                <span className="text-sm">
                    {toPersianDate(row.original.created_at)}
                </span>
            ),
        },
    ];
}
