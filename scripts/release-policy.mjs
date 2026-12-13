import assert from "node:assert/strict";

export const repository = "Starbiel/frontend-toolkit";
export const registry = "https://registry.npmjs.org";
export const distributionLicense = "MIT";
export const releaseBranch = "changeset-release/main";
export const releaseBot = "github-actions[bot]";
export const core = {
  id: "frontend-core",
  name: "@starbiel/frontend-core",
  directory: "packages/frontend-core",
  verifyScript: "verify:package",
  tagPrefix: "v",
};
export const cli = {
  id: "create-frontend-toolkit",
  name: "@starbiel/create-frontend-toolkit",
  directory: "packages/create-frontend-toolkit",
  verifyScript: "verify:cli-package",
  tagPrefix: "create-frontend-toolkit-v",
};
export const templateManifest = "templates/react-ts/package.json";

const packages = [core, cli];
const stableVersion = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/;
export const sha512 = /^sha512-[A-Za-z0-9+/]{86}==$/;

export function compareVersions(a, b) {
  assert.match(a ?? "", stableVersion, "Invalid stable version.");
  assert.match(b ?? "", stableVersion, "Invalid stable version.");
  const left = a.split(".").map(BigInt);
  const right = b.split(".").map(BigInt);
  for (let index = 0; index < left.length; index++) {
    if (left[index] !== right[index]) return left[index] > right[index] ? 1 : -1;
  }
  return 0;
}

export function isReleaseBranch(pull) {
  return pull?.base?.ref === "main" &&
    pull.base.repo?.full_name?.toLowerCase() === repository.toLowerCase() &&
    pull.head?.ref === releaseBranch &&
    pull.head.repo?.full_name?.toLowerCase() === repository.toLowerCase();
}

export function isReleaseMerge(event, sha) {
  const pull = event.pull_request;
  return event.action === "closed" && isReleaseBranch(pull) &&
    pull.merged === true && /^[a-f0-9]{40}$/.test(sha) && pull.merge_commit_sha === sha;
}

export function assertPublicPackage(manifest) {
  assert.notEqual(manifest.private, true, `Package is private in its manifest: ${manifest.name}`);
  assert.equal(manifest.publishConfig?.registry, registry,
    `Release of ${manifest.name} targets a different registry. Prepare a new Changesets release for npm.`);
  assert.deepEqual(manifest.publishConfig, { registry, access: "public" });
  assert.equal(manifest.license, distributionLicense);
}

export function selectReleasePackages(before, after) {
  const targets = [];
  for (const pkg of packages) {
    const path = `${pkg.directory}/package.json`;
    const previous = before(path);
    const current = after(path);
    if (pkg === cli && !previous && !current) continue;
    assert.equal(previous?.name, pkg.name, `Invalid base package identity: ${pkg.name}`);
    assert.equal(current?.name, pkg.name, `Invalid release package identity: ${pkg.name}`);
    const change = compareVersions(current.version, previous.version);
    assert(change >= 0, `Version regressed: ${pkg.name}`);
    if (change === 0) continue;
    assertPublicPackage(current);
    targets.push({
      ...pkg,
      version: current.version,
      tag: `${pkg.tagPrefix}${current.version}`,
    });
  }
  assert(targets.length > 0, "No package version changes found.");
  return targets;
}

export function validateVersionCommit({ before, after, changes, author }) {
  const targets = selectReleasePackages(before, after);
  assert.equal(author, releaseBot, "Expected a Changesets bot release PR.");
  const allowedPaths = new Set(["pnpm-lock.yaml", templateManifest]);
  for (const target of targets) {
    const manifestPath = `${target.directory}/package.json`;
    const changelogPath = `${target.directory}/CHANGELOG.md`;
    const previous = before(manifestPath);
    assert.deepEqual(after(manifestPath), { ...previous, version: target.version },
      `Unexpected manifest changes: ${target.name}`);
    assert(changes.some(({ path }) => path === changelogPath),
      `Missing release changelog: ${target.name}`);
    allowedPaths.add(manifestPath);
    allowedPaths.add(changelogPath);
  }
  assert(changes.some(isConsumedChangeset), "No changeset was consumed by the release.");
  for (const change of changes) {
    assert(allowedPaths.has(change.path) || isConsumedChangeset(change),
      `Unexpected release change: ${change.path}`);
  }
  const coreVersion = after(`${core.directory}/package.json`).version;
  assert.equal(after(templateManifest)?.dependencies?.[core.name], coreVersion,
    "The template must pin the release commit's frontend-core version.");
  if (changes.some(({ path }) => path === templateManifest)) {
    const template = before(templateManifest);
    assert.deepEqual(after(templateManifest), {
      ...template,
      dependencies: { ...template.dependencies, [core.name]: coreVersion },
    }, "The release PR may only update the Core pin in the template.");
  }

  if (targets.some(({ id }) => id === core.id)) {
    assert(targets.some(({ id }) => id === cli.id),
      "A frontend-core release requires a companion CLI release.");
    assert(changes.some(({ path }) => path === "pnpm-lock.yaml"),
      "A frontend-core release must update the workspace lockfile.");
  }
  return targets;
}

function isConsumedChangeset({ path, status }) {
  return status === "D" && /^\.changeset\/[^/]+\.md$/.test(path) &&
    path !== ".changeset/README.md";
}

export function hasRelease(plan, name) {
  return plan.releases.some((release) => release.name === name &&
    release.oldVersion !== release.newVersion);
}

export function companionChangeset(plan) {
  if (hasRelease(plan, core.name) && !hasRelease(plan, cli.name)) {
    return `---\n"${cli.name}": patch\n---\n\nUpdate the frontend-core version in the bundled template.\n`;
  }
}

export function syncTemplate(template, currentVersion, nextVersion) {
  assert.equal(template.dependencies?.[core.name], currentVersion,
    "The template must pin the current frontend-core version before versioning.");
  return {
    ...template,
    dependencies: { ...template.dependencies, [core.name]: nextVersion },
  };
}

export function shouldPublish(publishedIntegrity, localIntegrity) {
  if (publishedIntegrity === undefined) return true;
  assert.equal(publishedIntegrity, localIntegrity,
    "The published version has a different integrity from the verified tarball.");
  return false;
}

export function shouldPromoteLatest(version, latest) {
  return latest === undefined || compareVersions(version, latest) > 0;
}

export function notesForVersion(changelog, version) {
  const lines = changelog.split(/\r?\n/);
  const start = lines.findIndex((line) => line.trim() === `## ${version}`);
  assert(start >= 0, `Missing changelog entry for ${version}.`);
  const end = lines.findIndex((line, index) => index > start && /^## /.test(line));
  const notes = lines.slice(start + 1, end < 0 ? undefined : end).join("\n").trim();
  assert(notes, `Missing release notes for ${version}.`);
  return `${notes}\n`;
}
