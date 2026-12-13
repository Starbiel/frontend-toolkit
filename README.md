# Frontend Toolkit

Workspace PNPM com a biblioteca privada `@starbiel/frontend-core`, a CLI `@starbiel/create-frontend-toolkit`, um template React e um playground. A biblioteca compartilha componentes e interações. Cada aplicação cuida das rotas, do tema, dos schemas, das permissões e da persistência.

## Criar um projeto

Após a primeira publicação da CLI, configure o [acesso ao GitHub Packages](#acesso-ao-registro). Use Node 22.12+ ou 24+ e PNPM 10.18.3.

```sh
pnpm create @starbiel/frontend-toolkit@latest
pnpm create @starbiel/frontend-toolkit@latest my-app --no-example --git --install
```

Execute um dos comandos fora de um workspace PNPM existente. Para criar um projeto manualmente, copie os arquivos versionados de [`templates/react-ts`](templates/react-ts/), incluindo `.npmrc`, `.gitignore` e `.env.example`, e execute `pnpm install` na pasta copiada.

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
pnpm verify:cli-package
```

Em `/cadastro`, crie um registro, edite uma linha e use a ação de criar categoria ao lado do seletor. O playground importa os fontes da biblioteca no Vite durante o desenvolvimento. O template e o build do playground exercitam os exports ESM gerados por `pnpm build:core`.

Os testes de comportamento usam Vitest e React Testing Library. A verificação de distribuição instala o tarball em uma cópia temporária isolada do template e testa tipos, formulário, instância de React e CSS gerado. Use `pnpm --dir templates/react-ts dev` depois de `pnpm build:core` para conferir o template dentro do workspace.

Veja [instalação, tokens e três entradas da biblioteca](packages/frontend-core/README.md).

## Releases

Core e CLI têm versões independentes. O fluxo publica versões SemVer estáveis a partir de `0.0.1`. Registre as alterações distribuídas com `pnpm exec changeset` e selecione os pacotes afetados. Alterações no conteúdo distribuído do template exigem um changeset da CLI, inclusive para testes que fazem parte do projeto gerado. Alterações apenas nos testes internos do monorepo ou em CI dispensam changeset. Uma quebra em `0.x` pede um incremento minor e instruções de migração. A partir de `1.0.0`, uma quebra pede major.

Quando o Core recebe uma nova versão, o script de versionamento acrescenta um changeset patch da CLI se ela ainda estiver fora do plano. O Changesets consome os changesets e atualiza versões e changelogs. O script sincroniza o pin do Core no template e o lockfile. Um changeset minor ou major da CLI mantém seu incremento.

### Primeira publicação da CLI

1. Em **Settings → Actions → General**, habilite a criação de PRs pelo GitHub Actions. Confira a visibilidade privada do repositório e o acesso de escrita dele ao pacote Core em **Package settings → Manage Actions access**, se o acesso já não for herdado. [Permissões do GitHub Packages](https://docs.github.com/en/packages/learn-github-packages/configuring-a-packages-access-control-and-visibility)
2. Após a aprovação, integre à `main` o PR que contém esta infraestrutura e o changeset `first-frontend-toolkit-cli.md`. O workflow **Preparar PR de release** abre ou atualiza `changeset-release/main`. Ele também pode ser executado manualmente na `main`. A versão no manifest da CLI permanece `0.0.0` até o Changesets gerar o PR de release.
3. Revise o PR gerado. Para uma estreia exclusivamente da CLI, ele deve elevar a CLI para `0.1.0`, atualizar seu changelog e consumir o changeset inicial. O Core permanece na versão atual. Aprove a execução das verificações, se o GitHub solicitar aprovação para o PR criado pelo `GITHUB_TOKEN`. [Eventos do `GITHUB_TOKEN`](https://docs.github.com/en/actions/concepts/security/github_token)
4. Mescle o PR de release após o CI passar e a publicação ser autorizada. O workflow **Publicar no GitHub Packages** valida o PR e seu commit na `main`, executa os testes e empacota as versões alteradas. O job com `packages: write` usa os tarballs dos jobs de verificação e confirma o SHA-512 no registry e no download. Em uma release conjunta, o Core é confirmado antes da publicação da CLI. As tags `v<versão>` do Core e `create-frontend-toolkit-v<versão>` da CLI recebem notas dos respectivos changelogs.
5. Confira a visibilidade privada da CLI e conceda acesso aos colaboradores e repositórios consumidores. Em um terminal autenticado, fora do workspace, valide a instalação real. [Autenticação no registry npm do GitHub](https://docs.github.com/en/packages/working-with-a-github-packages-registry/working-with-the-npm-registry)

```sh
pnpm view @starbiel/create-frontend-toolkit versions
pnpm dlx @starbiel/create-frontend-toolkit@0.1.0 --help
pnpm create @starbiel/frontend-toolkit@latest my-app --no-example --git --install
cd my-app
pnpm typecheck
pnpm test
pnpm build
pnpm dev
```

### Recuperar uma release

Se a execução for interrompida, reexecute os jobs com falha na execução original ou use **Actions → Publicar no GitHub Packages → Run workflow** na `main` e informe o número do PR de release mesclado. O workflow manual usa o commit histórico, inclusive para releases anteriores à CLI. A publicação é feita pacote a pacote. Na recuperação, o pipeline compara o SHA-512 de uma versão existente, confirma o download e completa tags e releases pendentes. Uma diferença de integridade ou uma tag Git apontando para outro commit interrompe o fluxo. Se um artefato histórico recompilado diferir do publicado, inspecione a execução original e seus artefatos para identificar a diferença.

O upload usa a dist-tag `release-<versão>`. Após a verificação do download, `latest` só avança. Centralize alterações de `latest` neste workflow para que a fila de publicação serialize essas operações. Um `404` de pacote privado pode indicar falta de acesso. Apenas uma transição inicial a partir de `0.0.0` pode tentar criar a primeira versão diante desse status, usando uma dist-tag de versão e exigindo leitura autenticada depois do upload. Em outros casos, confira o vínculo do pacote e as permissões do repositório antes de executar novamente.

Cada aplicação decide quando atualizar. Leia o changelog, ajuste a versão em `package.json` ou use `pnpm up @starbiel/frontend-core --latest`, e valide o build e a feature que usa a biblioteca.
