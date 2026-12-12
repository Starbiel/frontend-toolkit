import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, expect, test } from "vitest";

import { AppProviders } from "../src/core/providers/AppProviders";
import { AppRoutes } from "../src/core/routes/AppRoutes";

beforeEach(() => localStorage.clear());

test("the example form validates and saves its data", async () => {
  render(
    <MemoryRouter initialEntries={["/"]}>
      <AppProviders>
        <AppRoutes />
      </AppProviders>
    </MemoryRouter>,
  );

  expect(
    screen.getByRole("heading", {
      name: "Formulário de exemplo",
    }),
  ).toBeDefined();

  fireEvent.click(screen.getByRole("button", { name: "Salvar" }));

  expect(await screen.findByText("Informe o nome")).toBeDefined();

  expect(screen.queryByText("Nome salvo: Ana")).toBeNull();

  fireEvent.change(screen.getByRole("textbox", { name: "Nome" }), {
    target: { value: " Ana " },
  });

  fireEvent.click(screen.getByRole("button", { name: "Salvar" }));

  expect(await screen.findByText("Nome salvo: Ana")).toBeDefined();
});
