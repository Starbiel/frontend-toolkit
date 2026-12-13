import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { loadArtifacts } from "./release-artifacts.mjs";
import { git } from "./release-git.mjs";
import {
  cli, compareVersions, core, notesForVersion, repository, shouldPromoteLatest, shouldPublish,
} from "./release-policy.mjs";
import { githubApi, packageRegistry } from "./release-services.mjs";

export async function checkReleaseTag(api, tag, sha) {
  const ref = await api(`git/ref/tags/${tag}`, { optional: true });
  if (!ref) return false;
  let object = ref.object;
  for (let depth = 0; object?.type === "tag" && depth < 5; depth++) {
    object = (await api(`git/tags/${object.sha}`)).object;
  }
  assert(object?.type === "commit" && object.sha === sha, `Conflicting release tag: ${tag}`);
  return true;
}

async function prepareRelease(target, sha, api, packages) {
  const tagExists = await checkReleaseTag(api, target.tag, sha);
  const release = await api(`releases/tags/${target.tag}`, { optional: true });
  assert(!release || (tagExists && release.tag_name === target.tag),
    `Existing release has no matching tag: ${target.tag}`);

  const document = await packages.metadata(target.name);
  assert(document, `No public npm metadata for ${target.name}. Confirm the npm scope and complete the first publication with an authorized maintainer.`);
  const dist = packages.lookup(document, target.name, target.version);
  const spec = `${target.name}@${target.version}`;
  const needsPublish = shouldPublish(dist?.integrity, target.digest);
  if (dist) await packages.verifyDownload(dist, spec);
  const latest = document["dist-tags"].latest;
  if (latest !== undefined) compareVersions(target.version, latest);
  return { ...target, tagExists, release, spec, needsPublish };
}

async function ensureGithubRelease(target, sha, api, isLatest) {
  if (target.release) return;
  if (!target.tagExists) {
    await api("git/refs", {
      method: "POST",
      body: { ref: `refs/tags/${target.tag}`, sha },
    });
  }
  assert(await checkReleaseTag(api, target.tag, sha), `Missing release tag: ${target.tag}`);
  await api("releases", {
    method: "POST",
    body: {
      tag_name: target.tag,
      target_commitish: sha,
      name: target.id === core.id ? target.tag : target.spec,
      body: target.notes,
      make_latest: String(target.id === core.id && isLatest),
    },
  });
}

export async function publishPackages({ artifacts, sha, coreVersion, api, packages }) {
  const prepared = [];
  for (const target of artifacts) {
    prepared.push(await prepareRelease(target, sha, api, packages));
  }
  const selectedCore = prepared.find(({ id }) => id === core.id);
  if (prepared.some(({ id }) => id === cli.id) && !selectedCore) {
    const document = await packages.metadata(core.name);
    const dist = packages.lookup(document, core.name, coreVersion);
    assert(dist, `Required frontend-core version is unavailable: ${coreVersion}`);
    await packages.verifyDownload(dist, `${core.name}@${coreVersion}`);
  }

  // Sort explicitly: the Core is confirmed in the registry before the CLI is uploaded.
  prepared.sort((a, b) => Number(a.id !== core.id) - Number(b.id !== core.id));
  for (const target of prepared) {
    if (target.needsPublish) {
      await packages.publish(target.tarball, `release-${target.version}`);
    }
    const dist = await packages.waitForVersion(target.name, target.version);
    assert.equal(dist.integrity, target.digest, `Registry integrity mismatch: ${target.spec}`);
    await packages.verifyDownload(dist, target.spec);

    const document = await packages.metadata(target.name);
    assert(document, `Unable to read public npm metadata for ${target.name}.`);
    let latest = document["dist-tags"].latest;
    if (shouldPromoteLatest(target.version, latest)) {
      await packages.setLatest(target.spec);
      latest = await packages.waitForLatest(target.name, target.version);
    }

    await ensureGithubRelease(target, sha, api, latest === target.version);
    console.log(`Verified release: ${target.spec}`);
  }
}

async function publishRelease() {
  const env = process.env;
  assert.equal(env.GITHUB_ACTIONS, "true");
  assert.equal(env.GITHUB_REPOSITORY?.toLowerCase(), repository.toLowerCase());
  const sha = env.RELEASE_SHA;
  assert.match(sha ?? "", /^[a-f0-9]{40}$/);
  const [sourceDirectory, artifactDirectory] = process.argv.slice(2).map((path) => resolve(path));
  assert.equal(git(["rev-parse", "HEAD"], sourceDirectory).trim(), sha);
  const targets = JSON.parse(env.RELEASE_PACKAGES);
  const manifest = JSON.parse(await readFile(join(sourceDirectory, core.directory, "package.json"), "utf8"));
  const artifacts = await loadArtifacts(artifactDirectory, targets, sha, manifest.version);
  for (const target of artifacts) {
    const changelog = await readFile(join(sourceDirectory, target.directory, "CHANGELOG.md"), "utf8");
    target.notes = notesForVersion(changelog, target.version);
  }
  await publishPackages({
    artifacts, sha, coreVersion: manifest.version,
    api: githubApi(env.GH_TOKEN),
    packages: packageRegistry(),
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  await publishRelease();
}
