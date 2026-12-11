# Frontend Toolkit

Workspace PNPM com a biblioteca privada `@starbiel/frontend-core`, um template copiável e um playground React. A biblioteca compartilha componentes e interações. Cada aplicação cuida das rotas, do tema, dos schemas, das permissões e da persistência.

## Criar um projeto

1. Copie [`templates/react-ts`](templates/react-ts/) para uma pasta nova, inclusive `.npmrc`, `.gitignore` e `.env.example`. Em um checkout utilizado no desenvolvimento, copie os arquivos versionados para evitar levar `node_modules` e `dist`.
2. Configure [acesso ao GitHub Packages](#acesso-ao-registro).
3. Na pasta nova, rode `pnpm install` e `pnpm dev`. Use Node 22.12+ ou 24+ e PNPM 10.18.3.

O template usa uma versão do registro após o primeiro release. Enquanto o manifest indicar `0.0.0`, ele é executável dentro deste workspace. Para experimentar a mesma pasta fora dele antes do release, rode `pnpm verify:package`.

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

## Acesso ao registro

O GitHub Packages requer acesso de leitura ao pacote privado. O escopo já aponta para o registro no template. Em uma aplicação existente, inclua no `.npmrc` do projeto:

```ini
@starbiel:registry=https://npm.pkg.github.com
```

Para uso local, autentique com seu usuário do GitHub e um token pessoal clássico com `read:packages`:

```sh
npm login --scope=@starbiel --registry=https://npm.pkg.github.com --auth-type=legacy
pnpm add @starbiel/frontend-core zod@^4
```

Para GitHub Actions em outro repositório, conceda a esse repositório acesso de leitura nas configurações do pacote. Configure o registro no workflow e use `NODE_AUTH_TOKEN` com o `GITHUB_TOKEN` do workflow e `packages: read`. A configuração versionada contém apenas a URL do registro. [Permissões no GitHub Packages](https://docs.github.com/en/packages/learn-github-packages/configuring-a-packages-access-control-and-visibility)

## Desenvolvimento neste workspace

```sh
pnpm install
pnpm dev:playground
pnpm test:behavior
pnpm verify:package
```

Em `/cadastro`, crie um registro, edite uma linha e use a ação de criar categoria ao lado do seletor. O playground importa os fontes da biblioteca no Vite durante o desenvolvimento. O template e o build do playground exercitam os exports ESM gerados por `pnpm build:core`.

Os testes de comportamento usam Vitest e React Testing Library. A verificação de distribuição instala o tarball em uma cópia temporária isolada do template e testa tipos, formulário, instância de React e CSS gerado. Use `pnpm --dir templates/react-ts dev` depois de `pnpm build:core` para conferir o template dentro do workspace.

Veja [instalação, tokens e três entradas da biblioteca](packages/frontend-core/README.md).
