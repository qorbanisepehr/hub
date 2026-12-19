import { useTheme } from "@/components/ui/theme-provider";
import { Button } from "@/components/ui/button";
import { t } from "@/lib/i18n";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuRadioGroup,
    DropdownMenuRadioItem,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import IconMoon from "@tabler/icons-react/icons/IconMoon";
import IconSun from "@tabler/icons-react/icons/IconSun";
import IconDeviceLaptop from "@tabler/icons-react/icons/IconDeviceLaptop";

const themes = [
    { value: "light", label: t("theme.light"), icon: IconSun },
    { value: "dark", label: t("theme.dark"), icon: IconMoon },
    { value: "system", label: t("theme.system"), icon: IconDeviceLaptop },
] as const;

export function ThemeToggle() {
    const { theme, setTheme } = useTheme();

    const ThemeIcon = themes.find((option) => option.value === theme)?.icon ?? IconSun;

    return (
        <DropdownMenu>
            <DropdownMenuTrigger render={<Button variant="ghost" size="icon" aria-label={t("theme.toggle")} />}>
                <ThemeIcon className="size-5" />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
                <DropdownMenuRadioGroup
                    value={theme}
                    onValueChange={(v) => setTheme(v)}
                >
                    {themes.map(({ value, label, icon: Icon }) => (
                        <DropdownMenuRadioItem key={value} value={value}>
                            <Icon className="size-4" />
                            {label}
                        </DropdownMenuRadioItem>
                    ))}
                </DropdownMenuRadioGroup>
            </DropdownMenuContent>
        </DropdownMenu>
    );
}
