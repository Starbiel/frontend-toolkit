import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { access, cp, mkdir, mkdtemp, readFile, readdir, realpath, rm, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { basename, dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const workspace = fileURLToPath(new URL("../", import.meta.url));
const packageDir = join(workspace, "packages", "frontend-core");
const template = join(workspace, "templates", "react-ts");
const skippedDirectories = new Set(["node_modules", "dist", "coverage"]);
const readJson = async (path) => JSON.parse(await readFile(path, "utf8"));

function pnpm(args, cwd = workspace) {
  const cli = process.env.npm_execpath;
  assert(cli, "Execute este script usando pnpm verify:package.");
  const isScript = /\.[cm]?js$/i.test(cli);
  const result = spawnSync(isScript ? process.execPath : cli, isScript ? [cli, ...args] : args, {
    cwd,
    stdio: "inherit",
  });
  if (result.error) throw result.error;
  assert.equal(result.status, 0, `pnpm ${args.join(" ")} falhou.`);
}

async function verifyPackage() {
  const args = process.argv.slice(2);
  assert(args.length === 0 || (args.length === 2 && args[0] === "--pack-destination" && args[1]),
    "Uso: pnpm verify:package [--pack-destination <diretório>]");
  const tmpRoot = await realpath(tmpdir());
  const consumer = await mkdtemp(join(tmpRoot, "frontend-toolkit-consumer-"));
  const destination = args[1] ? resolve(args[1]) : await mkdtemp(join(tmpRoot, "frontend-toolkit-pack-"));

  try {
    await mkdir(destination, { recursive: true });
    const sourceManifest = await readJson(join(packageDir, "package.json"));
    const tarballName = `${sourceManifest.name.replace("@", "").replace("/", "-")}-${sourceManifest.version}.tgz`;
    const tarball = join(destination, tarballName);
    pnpm(["build:core"]);
    pnpm(["pack", "--pack-destination", destination], packageDir);
    await access(tarball);

    await cp(template, consumer, {
      recursive: true,
      filter: (path) => !skippedDirectories.has(basename(path)),
    });
    await cp(tarball, join(consumer, tarballName));

    const consumerManifestPath = join(consumer, "package.json");
    const manifest = await readJson(consumerManifestPath);
    assert.match(manifest.dependencies.zod ?? "", /^\^?4\./, "O template deve declarar Zod 4 diretamente.");
    manifest.dependencies[sourceManifest.name] = `file:./${tarballName}`;
    await writeFile(consumerManifestPath, JSON.stringify(manifest, null, 2));
    await writeFile(join(consumer, "src", "package-smoke.tsx"), `
import { createCrudContext } from "${sourceManifest.name}/crud";
import { createFormContext } from "${sourceManifest.name}/forms";
import { Table, type TableColumnDef } from "${sourceManifest.name}/ui";
import { z } from "zod";

const schema = z.object({ nome: z.string() });
type Row = z.input<typeof schema>;
const columns: TableColumnDef<Row>[] = [{ header: "Nome", field: "nome" }];
const [, useCrud] = createCrudContext<Row>("Smoke");
const [, useForm] = createFormContext<Row>("Smoke");

export function Smoke() {
  const crud = useCrud();
  const form = useForm();
  const data = crud.selectedItem ? [crud.selectedItem] : [];
  return (
    <>
      <button onClick={() => form.validate(schema)}>Validar</button>
      <Table.Root data={data} columns={columns}><Table.Header /><Table.Body<Row> /></Table.Root>
    </>
  );
}
`);

    pnpm(["install", "--no-frozen-lockfile", "--prefer-offline", "--fetch-retries=0"], consumer);
    const installedPath = join(consumer, "node_modules", ...sourceManifest.name.split("/"), "package.json");
    const installed = await readJson(installedPath);
    assert.equal(installed.peerDependencies.zod, "^4.0.0");
    assert.notEqual(installed.peerDependenciesMeta?.zod?.optional, true, "Zod é um peer obrigatório.");
    for (const entry of ["ui", "forms", "crud"]) {
      const { types, import: esm } = installed.exports[`./${entry}`];
      await access(join(dirname(installedPath), types));
      await access(join(dirname(installedPath), esm));
    }

    const fromConsumer = createRequire(consumerManifestPath);
    const fromPackage = createRequire(installedPath);
    for (const dependency of ["react", "react-dom", "zod"]) {
      assert.equal(
        await realpath(fromConsumer.resolve(dependency)),
        await realpath(fromPackage.resolve(dependency)),
        `O pacote deve usar a instalação de ${dependency} do consumidor.`,
      );
    }

    pnpm(["exec", "tsc", "--noEmit", "--skipLibCheck", "false"], consumer);
    pnpm(["test"], consumer);
    pnpm(["exec", "vite", "build"], consumer);
    const assets = join(consumer, "dist", "assets");
    const styles = await Promise.all(
      (await readdir(assets)).filter((name) => name.endsWith(".css"))
        .map((name) => readFile(join(assets, name), "utf8")),
    );
    assert.match(styles.join("\n"), /\.max-w-xs\s*[{,]/,
      "Tailwind não gerou max-w-xs do Dialog. Confira o @source do template.");
    console.log(`Pacote validado: ${tarball}`);
  } finally {
    assert.equal(dirname(consumer), tmpRoot);
    await rm(consumer, { recursive: true, force: true });
  }
}

await verifyPackage();
