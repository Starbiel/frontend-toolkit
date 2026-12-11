import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { isReleaseMerge, notesForVersion, shouldPublish } from "./release-policy.mjs";

const registry = "https://npm.pkg.github.com";
const { GITHUB_ACTIONS, GITHUB_EVENT_PATH, GITHUB_REPOSITORY, RELEASE_SHA, RUNNER_TEMP } = process.env;

function execute(command, args, allowMissing = false) {
  const result = spawnSync(command, args, { encoding: "utf8" });
  if (result.error) throw result.error;
  if (result.status === 0) return result.stdout.trim();
  if (allowMissing && /\b(?:E404|HTTP 404)\b/.test(result.stderr + result.stdout)) return undefined;
  throw new Error(`${command} ${args[0]} falhou: ${result.stderr || result.stdout}`);
}

assert.equal(GITHUB_ACTIONS, "true", "O release é disparado pelo merge do PR no GitHub Actions.");
const event = JSON.parse(await readFile(GITHUB_EVENT_PATH, "utf8"));
assert(isReleaseMerge(event, GITHUB_REPOSITORY, RELEASE_SHA), "O evento não é o merge do PR de release.");
assert.equal(execute("git", ["rev-parse", "HEAD"]), RELEASE_SHA);

const tarball = process.argv[2];
assert(tarball && process.argv.length === 3, "Informe exatamente um tarball verificado.");
const artifact = JSON.parse(execute("tar", ["-xOf", tarball, "package/package.json"]));
const core = JSON.parse(await readFile(new URL("../packages/frontend-core/package.json", import.meta.url), "utf8"));
assert.equal(artifact.name, core.name);
assert.equal(artifact.version, core.version);
assert.notEqual(core.version, "0.0.0", "A versão de desenvolvimento não é publicada.");
assert.equal(artifact.publishConfig.registry, registry);
assert.equal(artifact.publishConfig.access, "restricted");

const tag = `v${core.version}`;
const tagRef = execute("gh", ["api", `repos/${GITHUB_REPOSITORY}/git/ref/tags/${tag}`], true);
if (tagRef) assert.equal(JSON.parse(tagRef).object.sha, RELEASE_SHA, "A tag já aponta para outro commit.");

const changelog = await readFile(new URL("../packages/frontend-core/CHANGELOG.md", import.meta.url), "utf8");
const notesFile = join(RUNNER_TEMP, `release-${tag}.md`);
await writeFile(notesFile, notesForVersion(changelog, core.version));

const localIntegrity = `sha512-${createHash("sha512").update(await readFile(tarball)).digest("base64")}`;
const result = execute("npm", ["view", `${core.name}@${core.version}`, "dist.integrity",
  "--registry", registry, "--json", "--prefer-online"], true);
const publishedIntegrity = result ? JSON.parse(result) : undefined;

if (shouldPublish(publishedIntegrity, localIntegrity)) {
  console.log(execute("npm", ["publish", tarball, "--registry", registry, "--access", "restricted"]));
}

const release = execute("gh", ["api", `repos/${GITHUB_REPOSITORY}/releases/tags/${tag}`], true);
if (!release) {
  console.log(execute("gh", ["release", "create", tag, "--repo", GITHUB_REPOSITORY, "--target",
    RELEASE_SHA, "--title", tag, "--notes-file", notesFile]));
}
