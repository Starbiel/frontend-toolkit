import { Button } from "@starbiel/frontend-core/ui";
import { NavLink, Navigate, Route, Routes } from "react-router-dom";
import { ThemeProvider, useTheme } from "../../../templates/react-ts/src/core/theme/ThemeProvider";
import { CadastroPage } from "./features/cadastro/CadastroPage";

function Playground() {
  const { theme, toggleTheme } = useTheme();
  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="border-b border-border bg-surface">
        <nav className="mx-auto flex max-w-5xl items-center gap-6 px-5 py-4" aria-label="Playground">
          <span className="font-semibold tracking-tight">Frontend Toolkit</span>
          <NavLink
            to="/cadastro"
            className="text-sm text-foreground-muted hover:text-foreground aria-[current=page]:font-semibold aria-[current=page]:text-foreground"
          >
            Cadastro
          </NavLink>
          <Button className="ml-auto" variant="outline" size="sm" onClick={toggleTheme}>
            {theme === "dark" ? "Modo claro" : "Modo escuro"}
          </Button>
        </nav>
      </header>
      <main className="mx-auto max-w-5xl px-5 py-10">
        <Routes>
          <Route path="/" element={<Navigate to="/cadastro" replace />} />
          <Route path="/cadastro" element={<CadastroPage />} />
          <Route path="*" element={<Navigate to="/cadastro" replace />} />
        </Routes>
      </main>
    </div>
  );
}

export default function App() {
  return <ThemeProvider><Playground /></ThemeProvider>;
}
