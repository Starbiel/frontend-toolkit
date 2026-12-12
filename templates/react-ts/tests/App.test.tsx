import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, expect, test } from "vitest";

import { AppProviders } from "../src/core/providers/AppProviders";
import { AppRoutes } from "../src/core/routes/AppRoutes";

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <AppProviders>
        <AppRoutes />
      </AppProviders>
    </MemoryRouter>,
  );
}

beforeEach(() => localStorage.clear());

test("the home route renders successfully", () => {
  renderAt("/");

  expect(screen.getByRole("heading")).toBeDefined();

  expect(
    screen.queryByRole("heading", {
      name: "Página não encontrada",
    }),
  ).toBeNull();
});

test("an unknown route renders the 404 page", () => {
  renderAt("/nao-existe");

  expect(
    screen.getByRole("heading", {
      name: "Página não encontrada",
    }),
  ).toBeDefined();
});

test("the selected theme persists after remounting", () => {
  const { unmount } = renderAt("/");

  expect(document.documentElement.classList.contains("light")).toBe(true);

  fireEvent.click(
    screen.getByRole("button", {
      name: "Ativar modo escuro",
    }),
  );

  expect(document.documentElement.classList.contains("dark")).toBe(true);

  unmount();

  renderAt("/");

  expect(
    screen.getByRole("button", {
      name: "Ativar modo claro",
    }),
  ).toBeDefined();
});
