import { Moon, Sun } from "@/components/ui/icons";
import { Button } from "@/components/ui/button";
import { setTheme, useTheme } from "@/hooks/use-theme";
import { cn } from "@/lib/utils";

/** One click switches between light and dark. */
export function ThemeToggle({ className }: { className?: string }) {
  const dark = useTheme() === "dark";
  const label = dark ? "Switch to light mode" : "Switch to dark mode";
  return (
    <Button
      variant="ghost"
      size="icon"
      className={cn("bg-card", className)}
      aria-label={label}
      title={label}
      onClick={() => setTheme(dark ? "light" : "dark")}
    >
      {dark ? <Sun /> : <Moon />}
    </Button>
  );
}
