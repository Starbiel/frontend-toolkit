import { act, renderHook } from "@testing-library/react";
import { expect, test } from "vitest";
import { z } from "zod";
import { createFormContext } from "../src/forms/index.js";

test("valida e limpa o erro do campo alterado", () => {
  const [Provider, useForm] = createFormContext<{ nome: string }>("Cadastro", { nome: "" });
  const { result } = renderHook(useForm, { wrapper: Provider });
  const schema = z.object({ nome: z.string().min(1, "Informe o nome") });

  act(() => expect(result.current.validate(schema)).toBe(false));
  expect(result.current.formErrors).toEqual({ nome: "Informe o nome" });
  act(() => result.current.handleChange("nome", "Ana"));
  expect(result.current.formErrors).toEqual({});
  expect(result.current.isDirty).toBe(true);
  act(() => expect(result.current.validate(schema)).toBe(true));
});

test("hidrata a edição e restaura os valores iniciais", () => {
  const [Provider, useForm] = createFormContext<{ nome: string }>("Cadastro");
  const { result } = renderHook(useForm, {
    wrapper: ({ children }) => <Provider initialValues={{ nome: "Ana" }}>{children}</Provider>,
  });

  expect(result.current.isEditing).toBe(true);
  act(() => result.current.handleChange("nome", "Bia"));
  act(() => result.current.resetForm());
  expect(result.current.formData).toEqual({ nome: "Ana" });
  expect(result.current.isDirty).toBe(false);
});

test("mapeia o erro de um campo aninhado", () => {
  const schema = z.object({ license: z.object({ number: z.string().min(1, "Informe a licença") }) });
  const [Provider, useForm] = createFormContext<z.input<typeof schema>>("Cadastro", {
    license: { number: "" },
  });
  const { result } = renderHook(useForm, { wrapper: Provider });

  act(() => expect(result.current.validate(schema)).toBe(false));
  expect(result.current.formErrors).toEqual({
    license: "Informe a licença",
    "license.number": "Informe a licença",
  });
});

test("identifica o contexto de formulário quando o provider está ausente", () => {
  const [, useForm] = createFormContext("Cadastro");
  expect(() => renderHook(useForm)).toThrow("Cadastro");
});
