# @starbiel/frontend-core

Componentes e contextos reutilizáveis para React 19, distribuídos em ESM com tipos TypeScript. O pacote requer `react` e `react-dom` 19 e Zod 4 como dependências pares. O template já instala os três.

O pacote está disponível no npm público e usa a licença MIT. A instalação funciona com o registry padrão e sem autenticação.

```sh
pnpm add @starbiel/frontend-core zod@^4
```

## UI e tema

```tsx
import { Button, PageHeader } from "@starbiel/frontend-core/ui";

<PageHeader title="Clientes" actions={<Button onClick={openCreate}>Novo cliente</Button>} />;
```

No CSS correspondente ao ponto de entrada da aplicação, registre os arquivos do pacote. O caminho de `@source` é relativo ao CSS. Este exemplo usa o caminho do template, `src/core/theme/globals.css`:

```css
@import "tailwindcss";
@import "./tokens.css";

@source "../../../node_modules/@starbiel/frontend-core/dist/ui";
```

Use [`tokens.css` do template](../../templates/react-ts/src/core/theme/tokens.css) como referência para apps existentes. O arquivo inclui o mapeamento para o Tailwind, as utilidades de scrollbar e skeleton e as animações do catálogo. Configure a preferência em `<html class="dark">` para aplicar o modo escuro.

| Papéis do tema | Tokens editáveis na aplicação |
| --- | --- |
| Superfícies | `--background`, `--surface`, `--surface-raised`, `--surface-overlay`, `--muted` |
| Texto | `--foreground`, `--foreground-muted`, `--foreground-subtle` |
| Ações | Famílias `--primary*`, `--secondary*`, `--accent*`, `--brand*` |
| Feedback | Famílias `--destructive*`, `--success*` e `--warning*` |
| Bordas e foco | `--border`, `--border-strong`, `--input`, `--ring` |
| Tipografia | `--app-font-sans`, `--app-font-display`, `--app-font-mono` |

Os valores de cor no exemplo são canais HSL, como `222 16% 20%`. As variantes próprias de uma aplicação podem ser componentes locais que compõem props e classes. Por exemplo, um `ToolbarButton` pode usar `<Button size="sm" variant="outline" />`.

### Tabela

```tsx
import { Table, createColumn } from "@starbiel/frontend-core/ui";

const columns = [createColumn<Cliente>({ field: "nome", header: "Nome", sortable: true, filterable: true })];

<Table.Root data={clientes} columns={columns} getRowId={(cliente) => cliente.id} enableSelection>
  <Table.Header />
  <Table.Body<Cliente> />
  <Table.Pagination />
</Table.Root>;
```

No modo local, a tabela ordena, filtra e pagina os dados recebidos. Para controlar a tabela pelo backend, passe a página já carregada em `data` e `serverSide={{ total, page, pageSize, onPageChange, onPageSizeChange, sort, filters, onSortChange, onFilterChange }}`. A paginação é baseada em 1. A aplicação pode redefinir a página ao alterar filtros ou ordenação. Use `getRowId` com uma chave estável ao selecionar registros com dados paginados ou mutáveis.

## Formulários e CRUD

Crie as fábricas uma vez por feature. Monte os providers que elas devolvem na árvore da aplicação.

```tsx
import { createCrudContext } from "@starbiel/frontend-core/crud";
import { createFormContext } from "@starbiel/frontend-core/forms";
import { z } from "zod";

const schema = z.object({ nome: z.string().trim().min(1, "Informe o nome") });
const [FormProvider, useForm] = createFormContext<z.input<typeof schema>>("Clientes", { nome: "" });
const [CrudProvider, useCrud] = createCrudContext<{ id: string; nome: string }>("Clientes");
```

`useCrud()` controla a seleção e a abertura das interfaces. Na edição, passe o item selecionado como `initialValues` do `FormProvider`. Monte uma nova sessão de formulário ao abrir ou ao trocar de registro. No envio, chame `form.validate(schema)` e interrompa o fluxo se retornar `false`. Os erros ficam em `formErrors`. Se o schema transforma os dados, use `schema.parse(form.formData)` para obter o resultado antes de chamar o serviço da aplicação.

O [cadastro do playground](../../apps/playground/src/features/cadastro/) demonstra os três imports com seleção, validação e dados controlados pela feature.
