import assert from "node:assert/strict";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { runPnpm } from "./run-pnpm.mjs";
import { changesBetween, manifestsAt } from "./release-git.mjs";
import { requiredReleaseNames } from "./release-intent.mjs";
import { hasRelease, isReleaseBranch, releaseBot, validateVersionCommit } from "./release-policy.mjs";

const cwd = fileURLToPath(new URL("../", import.meta.url));
const event = process.env.GITHUB_EVENT_PATH
  ? JSON.parse(await readFile(process.env.GITHUB_EVENT_PATH, "utf8")) : {};
const pull = event.pull_request;
const base = process.argv[2] ?? pull?.base.sha;
assert.match(base ?? "", /^[a-f0-9]{40}$/, "Provide a valid base commit SHA.");
const changes = changesBetween(base, "HEAD", cwd);

if (isReleaseBranch(pull) && pull.user?.login === releaseBot) {
  validateVersionCommit({
    before: manifestsAt(base, cwd),
    after: manifestsAt("HEAD", cwd),
    changes,
    author: pull.user.login,
  });
  console.log("Validated the Changesets version commit.");
} else {
  const required = requiredReleaseNames(changes);
  if (required.length) {
    const temporaryDirectory = await mkdtemp(join(tmpdir(), "toolkit-release-intent-"));
    try {
      const output = join(temporaryDirectory, "changesets.json");
      runPnpm(["exec", "changeset", "status", `--since=${base}`, `--output=${output}`], cwd);
      const plan = JSON.parse(await readFile(output, "utf8"));
      for (const name of required) {
        assert(hasRelease(plan, name), `Missing changeset for ${name}.`);
      }
    } finally {
      await rm(temporaryDirectory, { recursive: true, force: true });
    }
  }
  console.log("Required release intents are present.");
}
