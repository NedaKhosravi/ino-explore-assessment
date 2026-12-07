"use client";

import { Button } from "./button";
import { Icon } from "./icon";
import { useTheme } from "./theme-provider";

export function ThemeToggle() {
  const { theme, toggleTheme } = useTheme();
  return <Button size="icon" data-testid="theme-toggle" aria-label="Dark mode"
    aria-pressed={theme === "dark"} onClick={toggleTheme}
    className="flex shrink-0 items-center justify-center rounded-full" title="Toggle dark mode">
    <Icon name="moon" className="size-5 dark:hidden" />
    <Icon name="sun" className="hidden size-5 dark:block" />
  </Button>;
}
