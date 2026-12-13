import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { copyFile, mkdir, mkdtemp, readFile, rename, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { checkReleaseTag, publishPackages } from "./publish-release.mjs";
import { loadArtifacts, sealArtifact } from "./release-artifacts.mjs";
import { resolveReleaseContext } from "./release-context.mjs";
import { changesBetween, git } from "./release-git.mjs";
import { requiredReleaseNames } from "./release-intent.mjs";
import * as policy from "./release-policy.mjs";
import { integrity, packageRegistry } from "./release-services.mjs";

const { cli, core, registry, repository, releaseBot, templateManifest } = policy;
const sha = "5938f36e125cd90e1479503d5799ed4bba463787";
const otherSha = "a".repeat(40);
const digest = integrity("verified");
const differentDigest = integrity("different");
const pathFor = (pkg) => `${pkg.directory}/package.json`;
const manifest = (pkg, version) => ({
  version, name: pkg.name, license: "MIT", publishConfig: { registry, access: "public" },
});
const pin = (version) => ({ dependencies: { [core.name]: version, react: "^19.0.0" } });

function pullRequest(mergeSha = sha) {
  return {
    number: 1, merged: true, merge_commit_sha: mergeSha, user: { login: releaseBot },
    base: { ref: "main", repo: { full_name: repository } },
    head: { ref: policy.releaseBranch, repo: { full_name: repository } },
  };
}

function versionCommit({ coreVersion = "0.1.0", cliVersion = "0.1.0" } = {}) {
  const before = new Map([[pathFor(core), manifest(core, "0.1.0")], [templateManifest, pin("0.1.0")]]);
  const after = new Map([[pathFor(core), manifest(core, coreVersion)], [templateManifest, pin(coreVersion)]]);
  before.set(pathFor(cli), manifest(cli, "0.0.0"));
  after.set(pathFor(cli), manifest(cli, cliVersion));
  const changes = [{ status: "D", path: ".changeset/first-release.md" }];
  for (const pkg of [core, cli]) {
    if (before.get(pathFor(pkg))?.version !== after.get(pathFor(pkg))?.version) {
      changes.push({ status: "M", path: pathFor(pkg) }, { status: "M", path: `${pkg.directory}/CHANGELOG.md` });
    }
  }
  if (coreVersion !== "0.1.0") {
    changes.push({ status: "M", path: templateManifest }, { status: "M", path: "pnpm-lock.yaml" });
  }
  return {
    before: (path) => before.get(path),
    after: (path) => after.get(path),
    changes,
    author: releaseBot,
  };
}

async function temp(t) {
  const dir = await mkdtemp(join(tmpdir(), "toolkit-release-test-"));
  t.after(() => rm(dir, { recursive: true, force: true }));
  return dir;
}

test("accepts only merged release PRs from the repository's release branch into main", () => {
  const pr = pullRequest();
  const event = { action: "closed", pull_request: pr };
  assert(policy.isReleaseMerge(event, sha));
  for (const invalid of [
    { ...pr, merged: false },
    { ...pr, base: { ...pr.base, ref: "develop" } },
    { ...pr, base: { ...pr.base, repo: { full_name: "someone/else" } } },
    { ...pr, head: { ...pr.head, ref: "feature" } },
    { ...pr, head: { ...pr.head, repo: { full_name: "someone/else" } } },
  ]) assert.equal(policy.isReleaseMerge({ ...event, pull_request: invalid }, sha), false);
  assert.equal(policy.isReleaseMerge({ ...event, action: "opened" }, sha), false);
  assert.equal(policy.isReleaseMerge(event, otherSha), false);
});

test("selects exactly the changed versions and keeps package tags independent", () => {
  for (const [setup, names, tags] of [
    [{}, [cli.name], ["create-frontend-toolkit-v0.1.0"]],
    [{ coreVersion: "0.2.0", cliVersion: "0.2.0" }, [core.name, cli.name],
      ["v0.2.0", "create-frontend-toolkit-v0.2.0"]],
  ]) {
    const releases = policy.validateVersionCommit(versionCommit(setup));
    assert.deepEqual(releases.map(({ name }) => name), names);
    assert.deepEqual(releases.map(({ tag }) => tag), tags);
  }
  const { before, after } = versionCommit({ coreVersion: "0.2.0", cliVersion: "0.0.0" });
  assert.deepEqual(policy.selectReleasePackages(before, after).map(({ tag }) => tag), ["v0.2.0"]);
});

test("refuses to reuse a GitHub Packages release for public npm publication", () => {
  const details = versionCommit({ coreVersion: "0.1.1" });
  assert.throws(() => policy.validateVersionCommit({
    ...details,
    after: (path) => path === pathFor(core)
      ? { ...details.after(path), publishConfig: { registry: "https://npm.pkg.github.com", access: "restricted" } }
      : details.after(path),
  }), /targets a different registry/);
});

test("rejects invalid versions, regressions, and changes outside a generated release", () => {
  assert.throws(() => policy.validateVersionCommit(versionCommit({ cliVersion: "1.0.0-beta.1" })), /stable version/);
  assert.throws(() => policy.validateVersionCommit(versionCommit({ coreVersion: "0.0.9" })), /regressed/);
  assert.throws(() => policy.validateVersionCommit(versionCommit({ cliVersion: "0.0.0" })), /No package version/);
  assert.throws(() => policy.validateVersionCommit(versionCommit({ coreVersion: "0.2.0", cliVersion: "0.0.0" })),
    /companion CLI release/);
  const context = versionCommit();
  assert.throws(() => policy.validateVersionCommit({ ...context, author: "maintainer" }), /Changesets bot/);
  assert.throws(() => policy.validateVersionCommit({
    ...context, changes: context.changes.filter(({ status }) => status !== "D"),
  }), /No changeset/);
  assert.throws(() => policy.validateVersionCommit({
    ...context, changes: [...context.changes, { status: "M", path: "templates/react-ts/index.html" }],
  }), /Unexpected release change/);
  assert.throws(() => policy.validateVersionCommit({
    ...context, after: (path) => path === templateManifest ? pin("0.0.0") : context.after(path),
  }), /must pin/);
});

test("adds a CLI patch for a Core release and preserves requested minor and major increments", () => {
  const coreRelease = { name: core.name, oldVersion: "0.1.0", newVersion: "0.2.0" };
  assert.match(policy.companionChangeset({ releases: [coreRelease] }), /"@starbiel\/create-frontend-toolkit": patch/);
  for (const version of ["0.2.0", "1.0.0"]) {
    const cliRelease = { name: cli.name, oldVersion: "0.1.0", newVersion: version };
    assert.equal(policy.companionChangeset({ releases: [coreRelease, cliRelease] }), undefined);
    assert.equal(policy.companionChangeset({ releases: [cliRelease] }), undefined);
  }
  assert.equal(policy.companionChangeset({ releases: [] }), undefined);
  const template = pin("0.1.0");
  assert.deepEqual(policy.syncTemplate(template, "0.1.0", "0.2.0"), pin("0.2.0"));
  assert.deepEqual(template, pin("0.1.0"));
  assert.throws(() => policy.syncTemplate(template, "0.1.1", "0.2.0"), /must pin/);
});

test("requires a changeset for distributed template edits, including distributed tests", () => {
  for (const status of ["A", "M", "D"]) {
    const required = requiredReleaseNames([{ status, path: "templates/react-ts/tests/App.test.tsx" }]);
    assert.deepEqual(required, [cli.name]);
    assert(!policy.hasRelease({ releases: [{ name: core.name, oldVersion: "0.1.0", newVersion: "0.2.0" }] }, required[0]));
    assert(policy.hasRelease({ releases: [{ name: cli.name, oldVersion: "0.0.0", newVersion: "0.1.0" }] }, required[0]));
  }
  assert.deepEqual(requiredReleaseNames([
    "scripts/release.test.mjs", ".github/workflows/verify.yml",
    "packages/create-frontend-toolkit/tests/templates.test.mjs",
    "templates/react-ts/.env.local", "templates/react-ts/.npmrc", "templates/react-ts/coverage/report.js",
    "templates/unregistered/package.json",
  ].map((path) => ({ status: "M", path }))), []);
});

test("checks both sides of template renames across the distribution boundary", async (t) => {
  const root = await temp(t);
  git(["init", "-q", "-b", "main"], root);
  const source = "templates/react-ts/example.txt";
  const destination = "templates/react-ts/coverage/example.txt";
  await mkdir(join(root, "templates/react-ts/coverage"), { recursive: true });
  await writeFile(join(root, source), "example");
  git(["add", "."], root);
  git(["-c", "user.name=Test", "-c", "user.email=test@example.invalid", "commit", "-qm", "before"], root);
  await rename(join(root, source), join(root, destination));
  git(["add", "."], root);
  git(["-c", "user.name=Test", "-c", "user.email=test@example.invalid", "commit", "-qm", "after"], root);
  assert.deepEqual(requiredReleaseNames(changesBetween("HEAD^", "HEAD", root)), [cli.name]);
  assert.deepEqual(requiredReleaseNames(changesBetween("HEAD", "HEAD^", root)), [cli.name]);
});

test("manual dispatch resolves an older npm merge commit and rejects a commit outside main", async (t) => {
  const root = await temp(t);
  git(["init", "-q", "-b", "main"], root);
  const commit = (message) => {
    git(["add", "."], root);
    git(["-c", "user.name=Test", "-c", "user.email=test@example.invalid", "commit", "-qm", message], root);
    return git(["rev-parse", "HEAD"], root).trim();
  };
  await mkdir(join(root, cli.directory), { recursive: true });
  await mkdir(join(root, core.directory), { recursive: true });
  await mkdir(join(root, "templates/react-ts"), { recursive: true });
  await mkdir(join(root, ".changeset"));
  const changeset = join(root, ".changeset/core.md");
  await writeFile(changeset, '---\n"@starbiel/frontend-core": patch\n"@starbiel/create-frontend-toolkit": minor\n---\n\nPublic release\n');
  await writeFile(join(root, pathFor(core)), JSON.stringify(manifest(core, "0.1.0")));
  await writeFile(join(root, pathFor(cli)), JSON.stringify(manifest(cli, "0.0.0")));
  await writeFile(join(root, templateManifest), JSON.stringify(pin("0.1.0")));
  await writeFile(join(root, "pnpm-lock.yaml"), "before");
  const base = commit("Base");
  await rm(changeset);
  await writeFile(join(root, pathFor(core)), JSON.stringify(manifest(core, "0.1.1"), null, 4));
  await writeFile(join(root, core.directory, "CHANGELOG.md"), "# Core\n\n## 0.1.1\n\n- Core\n");
  await writeFile(join(root, pathFor(cli)), JSON.stringify(manifest(cli, "0.1.0"), null, 4));
  await writeFile(join(root, cli.directory, "CHANGELOG.md"), "# CLI\n\n## 0.1.0\n\n- CLI\n");
  await writeFile(join(root, templateManifest), JSON.stringify(pin("0.1.1")));
  await writeFile(join(root, "pnpm-lock.yaml"), "after");
  const releaseSha = commit("Version Core");
  await writeFile(join(root, "README.md"), "Other changes");
  const tip = commit("Newer main");
  git(["update-ref", "refs/remotes/origin/main", tip], root);

  const eventPath = join(root, "event.json");
  await writeFile(eventPath, JSON.stringify({ inputs: { release_pr: "1" } }));
  const env = {
    GITHUB_ACTIONS: "true", GITHUB_REPOSITORY: repository, GITHUB_REF: "refs/heads/main",
    GITHUB_EVENT_NAME: "workflow_dispatch", GITHUB_EVENT_PATH: eventPath,
  };
  const api = async (path) => {
    assert.equal(path, "pulls/1");
    return pullRequest(releaseSha);
  };
  const release = await resolveReleaseContext(env, api, root);
  assert.equal(release.sha, releaseSha);
  assert.deepEqual(release.packages.map(({ tag }) => tag), ["v0.1.1", "create-frontend-toolkit-v0.1.0"]);
  await assert.rejects(resolveReleaseContext({ ...env, GITHUB_REF: "refs/heads/topic" }, api, root), /from main/);
  git(["update-ref", "refs/remotes/origin/main", base], root);
  await assert.rejects(resolveReleaseContext(env, api, root), /merge-base/);
});

test("extracts notes from the package changelog and checks existing package integrity", () => {
  const changelog = "# Toolkit\n\n## 0.2.0\n\n### Minor Changes\n\n- Table.\n\n## 0.1.0\n\n- Catalog.\n";
  assert.equal(policy.notesForVersion(changelog, "0.2.0"), "### Minor Changes\n\n- Table.\n");
  assert.throws(() => policy.notesForVersion(changelog, "0.3.0"), /changelog/);
  assert(policy.shouldPublish(undefined, digest));
  assert.equal(policy.shouldPublish(digest, digest), false);
  assert.throws(() => policy.shouldPublish(differentDigest, digest), /different integrity/);
});

test("rejects missing, duplicated, unexpected, and modified release artifacts", async (t) => {
  const root = await temp(t);
  const [target] = policy.validateVersionCommit(versionCommit({ coreVersion: "0.2.0" }));
  const artifacts = join(root, "artifacts");
  const staging = join(root, "staging");
  const location = join(artifacts, `verified-${target.id}`);
  await mkdir(location, { recursive: true });
  await mkdir(join(staging, "package"), { recursive: true });
  const tarball = join(location, "starbiel-frontend-core-0.2.0.tgz");
  await writeFile(join(staging, "package", "package.json"), JSON.stringify({
    ...manifest(core, "0.2.0"),
    repository: { url: "git+https://github.com/Starbiel/frontend-toolkit.git", directory: core.directory },
  }));
  await copyFile(new URL("../packages/frontend-core/LICENSE", import.meta.url), join(staging, "package", "LICENSE"));
  await assert.rejects(loadArtifacts(artifacts, [target], sha, "0.2.0"), /Missing, duplicate, or unexpected/);
  execFileSync("tar", ["-czf", tarball, "-C", staging, "package"]);
  await sealArtifact(location, target, sha);
  assert.equal((await loadArtifacts(artifacts, [target], sha, "0.2.0"))[0].tarball, tarball);

  const extra = join(location, "duplicate.tgz");
  await copyFile(tarball, extra);
  await assert.rejects(loadArtifacts(artifacts, [target], sha, "0.2.0"), /Missing, duplicate, or unexpected/);
  await rm(extra);
  await mkdir(join(artifacts, "verified-unexpected"));
  await assert.rejects(loadArtifacts(artifacts, [target], sha, "0.2.0"), /unexpected release artifact directories/);
  await rm(join(artifacts, "verified-unexpected"), { recursive: true });

  await assert.rejects(loadArtifacts(artifacts, [target], otherSha, "0.2.0"), /different commit/);
  const proof = `${tarball}.sha512`;
  assert.match(await readFile(proof, "utf8"), /^5938f36e/);
  await writeFile(tarball, "changed");
  await assert.rejects(loadArtifacts(artifacts, [target], sha, "0.2.0"), /artifact integrity mismatch/);
});

function publication() {
  const artifacts = policy.validateVersionCommit(versionCommit({ coreVersion: "0.2.0" }))
    .map((target) => ({ ...target, digest, notes: "Notes", tarball: target.name }));
  const published = new Map();
  const latest = new Map();
  const tags = new Map();
  const releases = new Map();
  const actions = [];
  const failures = new Set();
  const hidden = new Set();
  const api = async (path, { body } = {}) => {
    if (path === "git/refs") tags.set(body.ref.slice("refs/tags/".length), body.sha);
    if (path === "releases") releases.set(body.tag_name, body);
    if (path.startsWith("git/ref/tags/")) {
      const commit = tags.get(path.slice("git/ref/tags/".length));
      return commit ? { object: { type: "commit", sha: commit } } : undefined;
    }
    if (path.startsWith("releases/tags/")) return releases.get(path.slice("releases/tags/".length));
  };
  const document = (name) => ({ name, "dist-tags": { latest: latest.get(name) } });
  const lookup = (_, name, version) => published.get(`${name}@${version}`);
  const packages = {
    metadata: async (name) => hidden.has(name) ? undefined : document(name),
    lookup,
    async verifyDownload(dist, spec) {
      actions.push(`verify ${spec}`);
      assert(!failures.has(spec), `Invalid download: ${spec}`);
    },
    async waitForVersion(name, version) {
      return lookup(undefined, name, version);
    },
    async waitForLatest(name) {
      return latest.get(name);
    },
    async publish(tarball, tag) {
      actions.push(`publish ${tarball} ${tag}`);
      assert(!failures.has(tarball), `Failed publish: ${tarball}`);
      const version = tag.slice("release-".length);
      published.set(`${tarball}@${version}`, { integrity: digest });
    },
    async setLatest(spec) {
      actions.push(`latest ${spec}`);
      const separator = spec.lastIndexOf("@");
      latest.set(spec.slice(0, separator), spec.slice(separator + 1));
    },
  };
  const run = (targets = artifacts) => publishPackages({ artifacts: targets, sha, coreVersion: "0.2.0", api, packages });
  return { artifacts, published, latest, tags, releases, actions, failures, hidden, run };
}

test("publishes Core first and verifies its registry download before writing the CLI", async () => {
  const run = publication();
  await run.run([...run.artifacts].reverse());
  assert.deepEqual(run.actions.slice(0, 4), [
    `publish ${core.name} release-0.2.0`,
    `verify ${core.name}@0.2.0`,
    `latest ${core.name}@0.2.0`,
    `publish ${cli.name} release-0.1.0`,
  ]);
  assert.equal(run.releases.get("v0.2.0").make_latest, "true");
  assert.equal(run.releases.get("create-frontend-toolkit-v0.1.0").make_latest, "false");
});

test("stops before CLI publication if the referenced Core is unavailable or corrupt", async () => {
  const run = publication();
  await assert.rejects(run.run([run.artifacts[1]]), /unavailable/);
  assert.deepEqual(run.actions, []);
  run.published.set(`${core.name}@0.2.0`, { integrity: digest });
  run.failures.add(`${core.name}@0.2.0`);
  await assert.rejects(run.run([run.artifacts[1]]), /Invalid download/);
  assert.deepEqual(run.actions, [`verify ${core.name}@0.2.0`]);
  run.failures.clear();
  await run.run([run.artifacts[1]]);
  assert.deepEqual(run.actions.filter((entry) => entry.startsWith("publish")), [
    `publish ${cli.name} release-0.1.0`,
  ]);
});

test("requires an authorized first publication before the workflow can write any package", async () => {
  const run = publication();
  run.hidden.add(cli.name);
  await assert.rejects(run.run(), /No public npm metadata.*first publication/);
  assert.deepEqual(run.actions, []);
});

test("preflights tag and integrity conflicts across all packages before writing anything", async () => {
  const run = publication();
  const cliTag = run.artifacts[1].tag;
  run.tags.set(cliTag, otherSha);
  await assert.rejects(run.run(), /Conflicting release tag/);
  run.tags.clear();
  run.published.set(`${cli.name}@0.1.0`, { integrity: differentDigest });
  await assert.rejects(run.run(), /different integrity/);
  assert.deepEqual(run.actions, []);
  assert.equal(await checkReleaseTag(async (path) => path.startsWith("git/ref")
    ? { object: { type: "tag", sha: otherSha } }
    : { object: { type: "commit", sha } }, "v0.1.0", sha), true);
});

test("recovers a partial release and keeps the newer dist-tag latest", async () => {
  const run = publication();
  run.latest.set(core.name, "0.3.0");
  run.failures.add(cli.name);
  await assert.rejects(run.run(), /Failed publish/);
  assert(run.releases.has("v0.2.0"));
  assert.equal(run.releases.get("v0.2.0").make_latest, "false");
  assert.equal(run.latest.get(core.name), "0.3.0");
  run.actions.length = 0;
  run.failures.clear();
  await run.run();
  assert.deepEqual(run.actions.filter((entry) => entry.startsWith("publish")), [
    `publish ${cli.name} release-0.1.0`,
  ]);
  assert.equal(run.latest.get(core.name), "0.3.0");
  assert.equal(run.latest.get(cli.name), "0.1.0");
  assert(run.releases.has("create-frontend-toolkit-v0.1.0"));
});

test("reconciles registry state when publication finished before the release was tagged", async () => {
  const run = publication();
  run.published.set(`${core.name}@0.2.0`, { integrity: digest });
  run.tags.set("v0.2.0", sha);
  await run.run([run.artifacts[0]]);
  assert(run.releases.has("v0.2.0"));
  assert.equal(run.latest.get(core.name), "0.2.0");
  assert(!run.actions.some((entry) => entry.startsWith("publish")));
});

test("distinguishes HTTP status, transport failure, and missing versions in readable metadata", async () => {
  for (const [status, reason] of [[401, /authentication/], [403, /access denied/], [502, /request failed/]]) {
    const packages = packageRegistry({ fetcher: async () => new Response(null, { status }) });
    await assert.rejects(packages.metadata(core.name), reason);
  }
  const absent = packageRegistry({ fetcher: async () => new Response(null, { status: 404 }) });
  assert.equal(await absent.metadata(cli.name), undefined);
  const disconnected = packageRegistry({ fetcher: async () => { throw new Error("offline"); } });
  await assert.rejects(disconnected.metadata(core.name), /communication failed/);
  const document = { name: core.name, versions: {}, "dist-tags": {} };
  const packages = packageRegistry({ fetcher: async () => Response.json(document) });
  assert.equal(packages.lookup(await packages.metadata(core.name), core.name, "0.1.0"), undefined);
  await assert.rejects(packages.verifyDownload({ tarball: "https://example.invalid/tgz" }, core.name),
    /Unexpected tarball registry/);
});

test("reads and downloads anonymously and delegates write operations to npm", async () => {
  const spec = `${core.name}@0.1.1`;
  const tarball = `${registry}/@starbiel/frontend-core/-/frontend-core-0.1.1.tgz`;
  const commands = [];
  const packages = packageRegistry({
    fetcher: async (url, { headers, redirect }) => {
      assert.equal(new Headers(headers).get("Authorization"), null);
      assert.equal(redirect, "error");
      if (String(url) === tarball) return new Response("verified");
      assert.equal(String(url), `${registry}/@starbiel%2ffrontend-core`);
      return Response.json({
        name: core.name, "dist-tags": { latest: "0.1.1" },
        versions: { "0.1.1": { name: core.name, version: "0.1.1", dist: { integrity: digest, tarball } } },
      });
    },
    npm: (args) => commands.push(args),
  });
  const dist = await packages.waitForVersion(core.name, "0.1.1");
  await packages.verifyDownload(dist, spec);
  assert.equal(await packages.waitForLatest(core.name, "0.1.1"), "0.1.1");
  packages.publish("verified.tgz", "release-0.1.1");
  packages.setLatest(spec);
  assert.deepEqual(commands, [
    ["publish", "verified.tgz", "--access", "public", "--tag", "release-0.1.1", "--ignore-scripts"],
    ["dist-tag", "add", spec, "latest"],
  ]);
});
