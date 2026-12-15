# Frontend Toolkit

Workspace PNPM com a biblioteca `@starbiel/frontend-core`, a CLI `@starbiel/create-frontend-toolkit`, um template React e um playground. Os dois pacotes são distribuídos pelo npm público. O Core, a CLI e o template React TypeScript usam a licença MIT, incluída nos pacotes e nos projetos gerados.

## Criar um projeto

Após a primeira publicação da CLI, use Node 22.12+ ou 24+ e PNPM 10.18.3. A instalação usa o registry padrão do npm e funciona sem autenticação.

```sh
pnpm create @starbiel/frontend-toolkit@latest
pnpm create @starbiel/frontend-toolkit@latest my-app --no-example --git --install
```

Execute um dos comandos fora de um workspace PNPM existente. Para criar um projeto manualmente, copie os arquivos versionados de [`templates/react-ts`](templates/react-ts/), incluindo `.gitignore`, `.env.example` e `LICENSE`, e execute `pnpm install` na pasta copiada.

```text
src/
├── App.tsx
├── main.tsx
├── core/
│   ├── theme/       # Tailwind 4, tokens e modos claro/escuro
│   ├── routes/      # React Router DOM, rota inicial e 404
│   ├── layouts/     # Layout que hospeda as rotas
│   ├── providers/   # TanStack Query e notificações
│   └── services/    # Cliente HTTP editável
└── features/
    └── exemplo/     # Formulário que usa um schema Zod da própria feature
```

Para integrar um backend, use o cliente em `src/core/services/http.ts` com a base `VITE_API_URL` ou substitua-o. O cliente devolve `Response`. A feature escolhe como autenticar, interpretar a resposta e tratar erros.

## Instalar o Core em uma aplicação existente

```sh
pnpm add @starbiel/frontend-core
```

Se um ambiente já usa o Toolkit pelo GitHub Packages, remova a associação antiga de `@starbiel:registry` desse ambiente e atualize a dependência para a versão pública. Para aplicações novas, o registry padrão é suficiente.

## Desenvolvimento neste workspace

```sh
pnpm install
pnpm dev:playground
pnpm test:behavior
pnpm verify:package
pnpm verify:cli-package
```

Em `/cadastro`, crie um registro, edite uma linha e use a ação de criar categoria ao lado do seletor. O playground importa os fontes da biblioteca no Vite durante o desenvolvimento. O template e o build do playground exercitam os exports ESM gerados por `pnpm build:core`.

Os testes de comportamento usam Vitest e React Testing Library. A verificação de distribuição instala o tarball em uma cópia temporária isolada do template e testa tipos, formulário, instância de React e CSS gerado. Use `pnpm --dir templates/react-ts dev` depois de `pnpm build:core` para conferir o template dentro do workspace.

Veja [instalação, tokens e três entradas da biblioteca](packages/frontend-core/README.md).


O upload usa a dist-tag `release-<versão>`. Após a verificação do download, `latest` só avança. Centralize alterações de `latest` neste workflow para serializar as operações. Os PRs históricos que apontam para o GitHub Packages são preservados como histórico. Para distribuir o conteúdo de uma dessas versões no npm, prepare uma nova versão pelo Changesets.

Cada aplicação decide quando atualizar. Leia o changelog, ajuste a versão em `package.json` ou use `pnpm up @starbiel/frontend-core --latest`, e valide o build e a feature que usa a biblioteca.
