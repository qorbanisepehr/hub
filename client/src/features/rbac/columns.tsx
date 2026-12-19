import {
    type ColumnDef,
    type StockFeatures,
} from "@tanstack/react-table";
import { Link } from "@tanstack/react-router";
import IconPencil from "@tabler/icons-react/icons/IconPencil";
import { Badge } from "@/components/ui/badge";
import { DataTableColumnHeader } from "@/components/data-table/column-header";
import { RowActions } from "@/components/shared/row-actions";
import { ActiveBadge } from "@/components/shared/active-badge";
import { PERMISSIONS } from "@/lib/permissions";
import { t } from "@/lib/i18n";
import type { Role } from "@/features/rbac/types";

export type RoleActions = {
    onToggle: (role: Role) => void;
    onDelete: (role: Role) => void;
    isToggling?: boolean;
    isDeleting?: boolean;
};

/** One role's commands, shared by the table's action cell and the card. */
export function RoleRowActions({
    role,
    actions,
    variant = "auto",
}: {
    role: Role;
    actions: RoleActions;
    variant?: "auto" | "menu";
}) {
    return (
        <RowActions
            variant={variant}
            stopPropagation={variant === "menu"}
            actions={[
                {
                    icon: <IconPencil className="size-4" />,
                    label: t("common.edit"),
                    href: `/roles/${role.id}`,
                    permission: PERMISSIONS.ROLE_UPDATE,
                },
                {
                    type: "switch",
                    checked: role.is_active,
                    onCheckedChange: () => actions.onToggle(role),
                    disabled: actions.isToggling,
                    permission: PERMISSIONS.ROLE_UPDATE,
                },
                {
                    type: "confirm-delete",
                    label: t("rbac.roles.deleteRole"),
                    message: t("rbac.roles.deleteConfirm", { name: role.display_name }),
                    onConfirm: () => actions.onDelete(role),
                    isPending: actions.isDeleting,
                    permission: PERMISSIONS.ROLE_DELETE,
                },
            ]}
        />
    );
}

export function getRoleColumns(
    actions: RoleActions,
): ColumnDef<StockFeatures, Role>[] {
    return [
        {
            accessorKey: "display_name",
            header: ({ column }) => (
                <DataTableColumnHeader column={column} title={t("rbac.fields.displayName")} />
            ),
            cell: ({ row }) => (
                <Link
                    to="/roles/$roleId"
                    params={{ roleId: String(row.original.id) }}
                    className="text-sm font-medium hover:text-primary transition-colors"
                >
                    {row.getValue("display_name")}
                </Link>
            ),
            meta: { displayName: t("rbac.fields.displayName") },
            enableHiding: false,
        },
        {
            accessorKey: "name",
            header: ({ column }) => (
                <DataTableColumnHeader column={column} title={t("rbac.fields.systemName")} />
            ),
            cell: ({ row }) => (
                <span dir="ltr" className="text-sm text-muted-foreground">
                    {row.getValue("name")}
                </span>
            ),
            meta: { displayName: t("rbac.fields.systemName") },
        },
        {
            id: "parent",
            accessorFn: (row) => row.parent?.display_name ?? null,
            header: ({ column }) => (
                <DataTableColumnHeader column={column} title={t("rbac.fields.parentRole")} />
            ),
            cell: ({ row }) => {
                const parent = row.original.parent;
                return parent ? (
                    <Badge variant="outline">{parent.display_name}</Badge>
                ) : (
                    <span className="text-muted-foreground text-xs">—</span>
                );
            },
            meta: { displayName: t("rbac.fields.parentRole") },
        },
        {
            accessorKey: "is_active",
            header: ({ column }) => (
                <DataTableColumnHeader column={column} title={t("rbac.fields.status")} />
            ),
            cell: ({ row }) => (
                <ActiveBadge isActive={row.getValue("is_active") as boolean} />
            ),
            meta: { displayName: t("rbac.fields.status") },
        },
        {
            id: "actions",
            header: t("common.actions"),
            cell: ({ row }) => (
                <RoleRowActions role={row.original} actions={actions} />
            ),
            enableSorting: false,
            enableHiding: false,
        },
    ];
}
