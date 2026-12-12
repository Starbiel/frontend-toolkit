import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";

import {
  isReleaseMerge,
  notesForVersion,
  shouldPublish,
} from "./release-policy.mjs";

const registry = "https://npm.pkg.github.com";

const {
  GITHUB_ACTIONS,
  GITHUB_EVENT_PATH,
  GITHUB_EVENT_NAME,
  GITHUB_REPOSITORY,
  GITHUB_REF,
  RELEASE_SHA,
  RUNNER_TEMP,
} = process.env;

function execute(command, args, allowMissing = false) {
  const result = spawnSync(command, args, {
    encoding: "utf8",
  });

  if (result.error) {
    throw result.error;
  }

  if (result.status === 0) {
    return result.stdout.trim();
  }

  if (
    allowMissing &&
    /\b(?:E404|HTTP 404)\b/.test(result.stderr + result.stdout)
  ) {
    return undefined;
  }

  throw new Error(
    `${command} ${args[0]} failed: ${result.stderr || result.stdout}`,
  );
}

function validateReleaseEvent(event) {
  if (GITHUB_EVENT_NAME === "pull_request") {
    assert(
      isReleaseMerge(event, GITHUB_REPOSITORY, RELEASE_SHA),
      "Invalid release pull request event.",
    );

    return;
  }

  if (GITHUB_EVENT_NAME === "workflow_dispatch") {
    assert.equal(
      GITHUB_REF,
      "refs/heads/main",
      "Manual releases must run from main.",
    );

    const prNumber = event.inputs?.release_pr;

    assert(
      typeof prNumber === "string" && /^[1-9][0-9]*$/.test(prNumber),
      "Invalid release pull request number.",
    );

    const pullRequest = JSON.parse(
      execute("gh", ["api", `repos/${GITHUB_REPOSITORY}/pulls/${prNumber}`]),
    );

    const verifiedEvent = {
      action: "closed",
      pull_request: pullRequest,
    };

    assert(
      isReleaseMerge(verifiedEvent, GITHUB_REPOSITORY, RELEASE_SHA),
      "The selected pull request is not a valid release.",
    );

    return;
  }

  throw new Error(`Unsupported release event: ${GITHUB_EVENT_NAME}`);
}

assert.equal(
  GITHUB_ACTIONS,
  "true",
  "Releases must run inside GitHub Actions.",
);

assert.match(RELEASE_SHA ?? "", /^[a-f0-9]{40}$/, "Invalid release SHA.");

const event = JSON.parse(await readFile(GITHUB_EVENT_PATH, "utf8"));

validateReleaseEvent(event);

assert.equal(
  execute("git", ["rev-parse", "HEAD"]),
  RELEASE_SHA,
  "The checked out commit does not match the release.",
);

const tarball = process.argv[2];

assert(
  tarball && process.argv.length === 3,
  "Provide exactly one verified tarball.",
);

const artifact = JSON.parse(
  execute("tar", ["-xOf", tarball, "package/package.json"]),
);

const core = JSON.parse(
  await readFile(resolve("packages/frontend-core/package.json"), "utf8"),
);

assert.equal(artifact.name, core.name);
assert.equal(artifact.version, core.version);

assert.notEqual(
  core.version,
  "0.0.0",
  "Development versions cannot be published.",
);

assert.equal(artifact.publishConfig.registry, registry);

assert.equal(artifact.publishConfig.access, "restricted");

const tag = `v${core.version}`;

const tagRef = execute(
  "gh",
  ["api", `repos/${GITHUB_REPOSITORY}/git/ref/tags/${tag}`],
  true,
);

if (tagRef) {
  assert.equal(
    JSON.parse(tagRef).object.sha,
    RELEASE_SHA,
    "The release tag points to a different commit.",
  );
}

const changelog = await readFile(
  resolve("packages/frontend-core/CHANGELOG.md"),
  "utf8",
);

const notesFile = join(RUNNER_TEMP, `release-${tag}.md`);

await writeFile(notesFile, notesForVersion(changelog, core.version));

const localIntegrity = `sha512-${createHash("sha512")
  .update(await readFile(tarball))
  .digest("base64")}`;

const result = execute(
  "npm",
  [
    "view",
    `${core.name}@${core.version}`,
    "dist.integrity",
    "--registry",
    registry,
    "--json",
    "--prefer-online",
  ],
  true,
);

const publishedIntegrity = result ? JSON.parse(result) : undefined;

if (shouldPublish(publishedIntegrity, localIntegrity)) {
  console.log(
    execute("npm", [
      "publish",
      tarball,
      "--registry",
      registry,
      "--access",
      "restricted",
    ]),
  );
} else {
  console.log("The verified package is already published.");
}

const release = execute(
  "gh",
  ["api", `repos/${GITHUB_REPOSITORY}/releases/tags/${tag}`],
  true,
);

if (!release) {
  console.log(
    execute("gh", [
      "release",
      "create",
      tag,
      "--repo",
      GITHUB_REPOSITORY,
      "--target",
      RELEASE_SHA,
      "--title",
      tag,
      "--notes-file",
      notesFile,
    ]),
  );
}
