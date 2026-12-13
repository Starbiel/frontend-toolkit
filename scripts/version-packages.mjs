import assert from "node:assert/strict";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { cli, companionChangeset, core, syncTemplate, templateManifest } from "./release-policy.mjs";
import { runPnpm } from "./run-pnpm.mjs";

const workspace = new URL("../", import.meta.url);
const cwd = fileURLToPath(workspace);
const companionPath = new URL(".changeset/sync-core-template.md", workspace);
const readJson = async (path) => JSON.parse(await readFile(path, "utf8"));
const readManifest = (pkg) => readJson(new URL(`${pkg.directory}/package.json`, workspace));

const temporaryDirectory = await mkdtemp(join(tmpdir(), "toolkit-release-plan-"));
let createdCompanion = false;
try {
  const previousCore = await readManifest(core);
  const previousCli = await readManifest(cli);
  const templatePath = new URL(templateManifest, workspace);
  const template = await readJson(templatePath);
  syncTemplate(template, previousCore.version, previousCore.version);
  const output = join(temporaryDirectory, "release-plan.json");
  runPnpm(["exec", "changeset", "status", `--output=${output}`], cwd);
  const companion = companionChangeset(await readJson(output));
  if (companion) {
    await writeFile(companionPath, companion, { flag: "wx" });
    createdCompanion = true;
  }

  runPnpm(["exec", "changeset", "version"], cwd);
  const nextCore = await readManifest(core);
  const nextCli = await readManifest(cli);
  if (nextCore.version !== previousCore.version) {
    assert.notEqual(nextCli.version, previousCli.version,
      "A frontend-core release requires a companion CLI release.");
    const updatedTemplate = syncTemplate(template, previousCore.version, nextCore.version);
    await writeFile(templatePath, `${JSON.stringify(updatedTemplate, null, 2)}\n`);
    runPnpm(["install", "--lockfile-only", "--no-frozen-lockfile"], cwd);
  }
} finally {
  if (createdCompanion) await rm(companionPath, { force: true });
  await rm(temporaryDirectory, { recursive: true, force: true });
}
