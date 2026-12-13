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

## Releases

Core e CLI têm versões independentes. O fluxo publica versões SemVer estáveis a partir de `0.0.1`. Registre as alterações distribuídas com `pnpm exec changeset` e selecione os pacotes afetados. Alterações no conteúdo distribuído do template exigem um changeset da CLI, inclusive para testes que fazem parte do projeto gerado. Alterações apenas nos testes internos do monorepo ou em CI dispensam changeset. Uma quebra em `0.x` pede um incremento minor e instruções de migração. A partir de `1.0.0`, uma quebra pede major.

Quando o Core recebe uma nova versão, o script de versionamento acrescenta um changeset patch da CLI se ela ainda estiver fora do plano. O Changesets consome os changesets e atualiza versões e changelogs. O script sincroniza o pin do Core no template e o lockfile. Um changeset minor ou major da CLI mantém seu incremento.

### Primeira publicação no npm

1. Um mantenedor com 2FA deve confirmar na conta do npm que controla `@starbiel` ou que tem permissão da organização para criar os dois pacotes. `npm whoami` identifica a conta autenticada. A busca pública e respostas `404` indicam apenas a ausência de metadados públicos. Se o escopo já pertencer a terceiros, resolva o acesso antes de publicar. [Escopos no npm](https://docs.npmjs.com/about-scopes/)
2. Habilite a criação de PRs pelo GitHub Actions. Após aprovação, integre os changesets `publish-frontend-core-on-npm.md` e `first-frontend-toolkit-cli.md` à `main`. **Preparar PR de release** deve gerar Core `0.1.1`, CLI `0.1.0` e um template com pin `0.1.1`. O Core `0.1.0` e a tag `v0.1.0` continuam no histórico. O npm recebe uma versão nova do Core para manter uma correspondência única entre versão e artefato.
3. Aprove os checks do PR de release e mescle após autorizar a publicação. Use os artefatos `verified-frontend-core` e `verified-create-frontend-toolkit` de uma execução em que os testes e os dois jobs de empacotamento passaram. Para gerar somente os artefatos, acione **Publicar no npm** na `main` com o número do PR mesclado e `prepare_only` marcado. [Eventos do `GITHUB_TOKEN`](https://docs.github.com/en/actions/concepts/security/github_token)
4. Extraia os artefatos para `artifacts/verified-frontend-core` e `artifacts/verified-create-frontend-toolkit` em um checkout da infraestrutura. Valide o SHA do PR mesclado, os dois arquivos de integridade e os tarballs usando o mesmo verificador do pipeline. Guarde os SHA-512 impressos para confirmar os uploads.

```sh
node --input-type=module -e '
  import { loadArtifacts } from "./scripts/release-artifacts.mjs";
  import { core, cli } from "./scripts/release-policy.mjs";
  const artifacts = await loadArtifacts("artifacts", [
    { ...core, version: "0.1.1" }, { ...cli, version: "0.1.0" },
  ], process.argv[1], "0.1.1");
  for (const { name, version, digest } of artifacts) console.log(`${name}@${version} ${digest}`);
' SHA_DO_PR_MESCLADO
```

5. Na estação do mantenedor autorizado, use o registry padrão para o escopo, autentique-se no npm com 2FA e envie o tarball verificado do Core. Se a versão já estiver publicada, compare o SHA-512 em vez de tentar republicar. [Publicação de pacotes com escopo](https://docs.npmjs.com/creating-and-publishing-scoped-public-packages/)

```sh
npm login --registry=https://registry.npmjs.org --auth-type=web
npm publish artifacts/verified-frontend-core/starbiel-frontend-core-0.1.1.tgz --registry=https://registry.npmjs.org --access=public --tag=release-0.1.1 --ignore-scripts
node --input-type=module -e '
  import { packageRegistry } from "./scripts/release-services.mjs";
  const npm = packageRegistry();
  const dist = await npm.waitForVersion("@starbiel/frontend-core", "0.1.1");
  await npm.verifyDownload(dist, "@starbiel/frontend-core@0.1.1");
  console.log(dist.integrity);
'
```

6. Compare o SHA-512 do Core com o do artefato verificado. Com a versão disponível publicamente e a integridade confirmada, envie o tarball da CLI.

```sh
npm publish artifacts/verified-create-frontend-toolkit/starbiel-create-frontend-toolkit-0.1.0.tgz --registry=https://registry.npmjs.org --access=public --tag=release-0.1.0 --ignore-scripts
```

7. Configure o Trusted Publishing dos dois pacotes conforme a seção abaixo. Reexecute o job de publicação da execução original para reutilizar os mesmos artefatos. Se utilizou `prepare_only`, execute o workflow manual novamente com a opção desmarcada. O pipeline verifica os dois downloads públicos, avança `latest` quando aplicável e cria as tags e as GitHub Releases pendentes.

### Publicações seguintes com Trusted Publishing

Nas configurações de cada pacote no npm, cadastre um Trusted Publisher do GitHub Actions com proprietário `Starbiel`, repositório `frontend-toolkit`, workflow `publish.yml` e ambiente `npm`. Habilite **Allow npm publish** e **Allow npm dist-tag**. Restrinja o ambiente `npm` a deployments da `main` e configure revisores quando o plano do GitHub oferecer esse controle. O npm exige um primeiro publish OIDC bem-sucedido em até dois dias para validar o vínculo. Se a configuração da estreia expirar antes da próxima publicação, recrie-a. [npm Trusted Publishing](https://docs.npmjs.com/trusted-publishers/)

O job usa Node 24, npm 11.21.0 e `id-token: write`. A autenticação de escrita vem do OIDC do workflow autorizado. As consultas de versão e integridade e os downloads são anônimos. A procedência do npm é habilitada quando o repositório é público e o SHA do workflow coincide com o do artefato. Configure o acesso de publicação com 2FA e bloqueie tokens de automação após validar o OIDC. [Procedência npm](https://docs.npmjs.com/generating-provenance-statements/) · [Requisitos de 2FA](https://docs.npmjs.com/requiring-2fa-for-package-publishing-and-settings-modification/)

### Validar como consumidor

Em um ambiente limpo, após o workflow confirmar `latest`, execute fora do monorepo.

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

Para recuperar uma release do npm, reexecute os jobs com falha na execução original ou acione **Publicar no npm** na `main` com o número do PR de release mesclado. O workflow usa o commit desse PR. A publicação é feita pacote a pacote. Na recuperação, o pipeline compara o SHA-512 de uma versão existente, confirma o download e completa tags e releases pendentes. Uma diferença de integridade ou uma tag Git apontando para outro commit interrompe o fluxo. Se um artefato reconstruído diferir do publicado, inspecione a execução original e use seus artefatos.

O upload usa a dist-tag `release-<versão>`. Após a verificação do download, `latest` só avança. Centralize alterações de `latest` neste workflow para serializar as operações. Os PRs históricos que apontam para o GitHub Packages são preservados como histórico. Para distribuir o conteúdo de uma dessas versões no npm, prepare uma nova versão pelo Changesets.

Cada aplicação decide quando atualizar. Leia o changelog, ajuste a versão em `package.json` ou use `pnpm up @starbiel/frontend-core --latest`, e valide o build e a feature que usa a biblioteca.
