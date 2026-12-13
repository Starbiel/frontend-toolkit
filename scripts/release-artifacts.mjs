import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFile, readdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { assertPublicPackage, cli, core, distributionLicense, sha512 } from "./release-policy.mjs";
import { integrity } from "./release-services.mjs";

const tarballName = (target) => `starbiel-${target.id}-${target.version}.tgz`;
const proofName = (target) => `${tarballName(target)}.sha512`;

function entry(tarball, path) {
  return execFileSync("tar", ["-xOf", tarball, `package/${path}`], {
    encoding: "utf8",
    maxBuffer: 16 * 1024 * 1024,
  });
}

async function checkExactFiles(directory, expected) {
  const entries = await readdir(directory, { withFileTypes: true });
  assert(entries.every((file) => file.isFile()), "Unexpected release artifact entry type.");
  assert.deepEqual(entries.map((file) => file.name).sort(), [...expected].sort(),
    "Missing, duplicate, or unexpected release artifacts.");
}

export async function sealArtifact(directory, target, sha) {
  const file = tarballName(target);
  await checkExactFiles(directory, [file]);
  const digest = integrity(await readFile(join(directory, file)));
  await writeFile(join(directory, proofName(target)), `${sha} ${digest}\n`, { flag: "wx" });
}

export async function loadArtifacts(directory, targets, sha, coreVersion) {
  const expectedDirectories = targets.map(({ id }) => `verified-${id}`);
  const dirs = await readdir(directory, { withFileTypes: true });
  assert(dirs.every((dir) => dir.isDirectory()), "Unexpected release artifact entry.");
  assert.deepEqual(dirs.map((dir) => dir.name).sort(), expectedDirectories.sort(),
    "Missing, duplicate, or unexpected release artifact directories.");

  const artifacts = [];
  for (const target of targets) {
    const location = join(directory, `verified-${target.id}`);
    await checkExactFiles(location, [tarballName(target), proofName(target)]);
    const tarball = join(location, tarballName(target));
    const proof = (await readFile(join(location, proofName(target)), "utf8")).trim().split(" ");
    assert.equal(proof.length, 2, "Invalid artifact integrity record.");
    const [commit, digest] = proof;
    assert.equal(commit, sha, "The artifact was verified for a different commit.");
    assert.match(digest, sha512);
    assert.equal(integrity(await readFile(tarball)), digest, "Verified artifact integrity mismatch.");

    const manifest = JSON.parse(entry(tarball, "package.json"));
    assert.equal(manifest.name, target.name);
    assert.equal(manifest.version, target.version);
    assert.notEqual(manifest.version, "0.0.0", "Development versions cannot be published.");
    assertPublicPackage(manifest);
    assert.match(entry(tarball, "LICENSE"), /^MIT License\r?\n/);
    assert.equal(manifest.repository?.url, "git+https://github.com/Starbiel/frontend-toolkit.git");
    assert.equal(manifest.repository?.directory, target.directory);

    if (target.id === cli.id) {
      const template = JSON.parse(entry(tarball, "dist/assets/templates/react-ts.json"));
      assert(!template.files.some(({ path }) => path.toLowerCase().split("/").includes(".npmrc")),
        "Unexpected npm configuration in the bundled template.");
      const licenses = template.files.filter(({ path }) => path === "LICENSE");
      assert.equal(licenses.length, 1, "Expected one license in the bundled template.");
      assert.match(Buffer.from(licenses[0].content, "base64").toString("utf8"), /^MIT License\r?\n/);
      const files = template.files.filter((file) => file.path === "package.json");
      assert.equal(files.length, 1, "Expected one manifest in the bundled template.");
      const bundled = JSON.parse(Buffer.from(files[0].content, "base64").toString("utf8"));
      assert.equal(bundled.license, distributionLicense);
      assert.equal(bundled.dependencies?.[core.name], coreVersion,
        "The bundled template pins the wrong frontend-core version.");
    }
    artifacts.push({ ...target, tarball, digest });
  }
  return artifacts;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [directory, target, sha] = process.argv.slice(2);
  assert.match(sha ?? "", /^[a-f0-9]{40}$/);
  await sealArtifact(directory, JSON.parse(target), sha);
}
