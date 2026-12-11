import { fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { expect, test } from "vitest";
import { Dialog, Drawer } from "../src/ui/index.js";

function Overlays() {
  const [first, setFirst] = useState(true);
  const [second, setSecond] = useState(true);
  return (
    <>
      <Dialog open={first} onClose={() => setFirst(false)} title="Cadastro" />
      <Drawer open={second} onClose={() => setSecond(false)} title="Categoria">
        Conteúdo
      </Drawer>
    </>
  );
}

test("Escape fecha somente o overlay no topo e mantém o bloqueio de rolagem", () => {
  render(<Overlays />);
  expect(document.body.style.overflow).toBe("hidden");
  fireEvent.keyDown(window, { key: "Escape" });
  expect(screen.queryByRole("dialog", { name: "Categoria" })).toBeNull();
  expect(screen.getByRole("dialog", { name: "Cadastro" })).toBeDefined();
  expect(document.body.style.overflow).toBe("hidden");
  fireEvent.keyDown(window, { key: "Escape" });
  expect(screen.queryByRole("dialog", { name: "Cadastro" })).toBeNull();
  expect(document.body.style.overflow).toBe("");
});

test("fechar a camada de baixo mantém a página bloqueada até a última camada fechar", () => {
  const close = () => {};
  const stack = (first: boolean, second: boolean) => (
    <>
      <Dialog open={first} onClose={close} title="Cadastro" />
      <Drawer open={second} onClose={close} title="Categoria">Conteúdo</Drawer>
    </>
  );
  const { rerender } = render(stack(true, true));
  rerender(stack(false, true));
  expect(document.body.style.overflow).toBe("hidden");
  rerender(stack(false, false));
  expect(document.body.style.overflow).toBe("");
});
