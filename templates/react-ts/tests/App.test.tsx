import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, expect, test } from "vitest";
import { AppProviders } from "../src/core/providers/AppProviders";
import { AppRoutes } from "../src/core/routes/AppRoutes";

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <AppProviders><AppRoutes /></AppProviders>
    </MemoryRouter>,
  );
}

beforeEach(() => localStorage.clear());

test("a rota inicial valida o exemplo com um schema da aplicação", async () => {
  renderAt("/");
  expect(screen.getByRole("heading", { name: "Formulário de exemplo" })).toBeDefined();
  fireEvent.click(screen.getByRole("button", { name: "Salvar" }));
  expect(await screen.findByText("Informe o nome")).toBeDefined();
  expect(screen.queryByText("Nome salvo: Ana")).toBeNull();

  fireEvent.change(screen.getByRole("textbox", { name: "Nome" }), { target: { value: " Ana " } });
  fireEvent.click(screen.getByRole("button", { name: "Salvar" }));
  expect(await screen.findByText("Nome salvo: Ana")).toBeDefined();
});

test("uma rota desconhecida apresenta a página 404", () => {
  renderAt("/nao-existe");
  expect(screen.getByRole("heading", { name: "Página não encontrada" })).toBeDefined();
});

test("o tema escolhido permanece após remontar a aplicação", () => {
  const { unmount } = renderAt("/");
  expect(document.documentElement.classList.contains("light")).toBe(true);
  fireEvent.click(screen.getByRole("button", { name: "Ativar modo escuro" }));
  expect(document.documentElement.classList.contains("dark")).toBe(true);
  unmount();
  renderAt("/");
  expect(screen.getByRole("button", { name: "Ativar modo claro" })).toBeDefined();
});
