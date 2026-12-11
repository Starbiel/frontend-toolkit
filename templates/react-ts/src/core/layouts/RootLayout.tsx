import { Button } from "@starbiel/frontend-core/ui";
import { Link, Outlet } from "react-router-dom";
import { useTheme } from "../theme/ThemeProvider";

export function RootLayout() {
  const { theme, toggleTheme } = useTheme();
  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="border-b border-border bg-surface">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-5 py-4">
          <Link className="text-lg font-semibold tracking-tight" to="/">Meu projeto</Link>
          <Button variant="outline" size="sm" onClick={toggleTheme}>
            {theme === "dark" ? "Ativar modo claro" : "Ativar modo escuro"}
          </Button>
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-5 py-10"><Outlet /></main>
    </div>
  );
}
