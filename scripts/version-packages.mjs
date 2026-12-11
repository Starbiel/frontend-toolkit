import { readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { runPnpm } from "./run-pnpm.mjs";

const workspace = new URL("../", import.meta.url);
const templatePath = new URL("templates/react-ts/package.json", workspace);

runPnpm(["exec", "changeset", "version"], fileURLToPath(workspace));
const core = JSON.parse(await readFile(new URL("packages/frontend-core/package.json", workspace), "utf8"));
const template = JSON.parse(await readFile(templatePath, "utf8"));
template.dependencies[core.name] = core.version;
await writeFile(templatePath, `${JSON.stringify(template, null, 2)}\n`);
runPnpm(["install", "--lockfile-only", "--no-frozen-lockfile"], fileURLToPath(workspace));
