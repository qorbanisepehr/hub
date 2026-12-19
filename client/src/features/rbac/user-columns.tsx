import { useState } from "react";
import {
    type ColumnDef,
    type StockFeatures,
} from "@tanstack/react-table";
import { Link } from "@tanstack/react-router";
import IconMasksTheater from "@tabler/icons-react/icons/IconMasksTheater";
import IconPencil from "@tabler/icons-react/icons/IconPencil";
import IconUser from "@tabler/icons-react/icons/IconUser";
import { DataTableColumnHeader } from "@/components/data-table/column-header";
import { RowActions } from "@/components/shared/row-actions";
import { ActiveBadge } from "@/components/shared/active-badge";
import { UserAvatar } from "@/components/shared/user-avatar";
import { PERMISSIONS } from "@/lib/permissions";
import { t } from "@/lib/i18n";
import { RoleBadge } from "@/features/rbac/components/role-badge";
import { UserRoleManager } from "@/features/rbac/components/user-role-manager";
import { ResponsiveDialog } from "@/components/ui/responsive-dialog";
import { getUserDisplayName } from "@/lib/user-display";
import type { UserListItem } from "@/features/rbac/types";

export function getUserColumns(): ColumnDef<StockFeatures, UserListItem>[] {
    return [
        {
            id: "avatar",
            header: "",
            cell: ({ row }) => (
                <UserAvatar
                    name={getUserDisplayName(row.original)}
                    avatarUrl={row.original.avatar_url}
                />
            ),
            enableSorting: false,
            enableHiding: false,
            size: 40,
        },
        {
            accessorKey: "name",
            header: ({ column }) => (
                <DataTableColumnHeader column={column} title={t("rbac.fields.name")} />
            ),
            cell: ({ row }) => (
                <Link
                    to="/users/$userId"
                    params={{ userId: String(row.original.id) }}
                    className="text-sm font-medium hover:text-primary transition-colors"
                >
                    {getUserDisplayName(row.original)}
                </Link>
            ),
            meta: { displayName: t("rbac.fields.name") },
            enableHiding: false,
        },
        {
            accessorKey: "email",
            header: ({ column }) => (
                <DataTableColumnHeader column={column} title={t("rbac.fields.email")} />
            ),
            cell: ({ row }) => (
                <span dir="ltr" className="text-sm text-muted-foreground">
                    {row.getValue("email")}
                </span>
            ),
            meta: { displayName: t("rbac.fields.email") },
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
            id: "roles",
            accessorFn: (row) => row.roles?.map((r) => r.display_name) ?? [],
            header: ({ column }) => (
                <DataTableColumnHeader column={column} title={t("rbac.fields.roles")} />
            ),
            cell: ({ row }) => {
                const roles = row.original.roles ?? [];
                return (
                    <div className="flex flex-wrap gap-1">
                        {roles.length ? (
                            roles.map((role) => (
                                <RoleBadge
                                    key={role.id}
                                    role={role}
                                    active={row.original.active_role?.id === role.id}
                                />
                            ))
                        ) : (
                            <span className="text-muted-foreground text-xs">
                                {t("rbac.users.noRole")}
                            </span>
                        )}
                    </div>
                );
            },
            meta: { displayName: t("rbac.fields.roles") },
            enableSorting: false,
        },
        {
            id: "actions",
            header: t("common.actions"),
            cell: ({ row }) => (
                <UserRowActionsCell user={row.original} />
            ),
            enableSorting: false,
            enableHiding: false,
        },
    ];
}

/** The commands for one user row, shared by the table cell and the card. */
export function UserRowActions({
    user,
    onManageRoles,
    variant = "auto",
}: {
    user: UserListItem;
    onManageRoles: () => void;
    variant?: "auto" | "menu";
}) {
    return (
        <RowActions
            variant={variant}
            stopPropagation={variant === "menu"}
            actions={[
                    {
                        icon: <IconUser className="size-4" />,
                        label: t("rbac.users.view"),
                        href: `/users/${user.id}`,
                    },
                    {
                        icon: <IconPencil className="size-4" />,
                        label: t("common.edit"),
                        href: `/users/${user.id}/edit`,
                        permission: PERMISSIONS.USER_UPDATE,
                    },
                {
                    icon: <IconMasksTheater className="size-4" />,
                    label: t("rbac.users.manageRoles"),
                    onClick: onManageRoles,
                    permission: PERMISSIONS.USER_ASSIGN_ROLES,
                },
            ]}
        />
    );
}

/** The commands for one user, table cell or card menu, plus the dialog the
 *  «مدیریت نقش‌ها» command needs. The card is itself a link, so the menu
 *  must not also open the record. */
export function UserRowActionsCell({
    user,
    variant = "auto",
}: {
    user: UserListItem;
    variant?: "auto" | "menu";
}) {
    const [rolesOpen, setRolesOpen] = useState(false);

    return (
        <>
            <UserRowActions
                user={user}
                onManageRoles={() => setRolesOpen(true)}
                variant={variant}
            />
            <ResponsiveDialog
                open={rolesOpen}
                onOpenChange={setRolesOpen}
                title={t("rbac.users.manageRolesTitle")}
                description={t("rbac.users.manageRolesDialogDescription", { name: getUserDisplayName(user) })}
            >
                <UserRoleManager userId={user.id} />
            </ResponsiveDialog>
        </>
    );
}
