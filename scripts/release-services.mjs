import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { setTimeout as delay } from "node:timers/promises";
import { compareVersions, registry, repository, sha512 } from "./release-policy.mjs";

const retryIntervals = [0, 1_000, 2_000, 4_000, 8_000];

export function integrity(bytes) {
  return `sha512-${createHash("sha512").update(bytes).digest("base64")}`;
}

async function request(url, options, description, fetcher) {
  try {
    return await fetcher(url, {
      ...options,
      redirect: "error",
      signal: AbortSignal.timeout(30_000),
    });
  } catch (error) {
    throw new Error(`${description}: communication failed.`, { cause: error });
  }
}

function httpError(description, status) {
  const reason = {
    401: "authentication failed",
    403: "access denied or rate limited",
    404: "resource missing or access denied",
  }[status] ?? "request failed";
  return new Error(`${description}: ${reason} (HTTP ${status}).`);
}

export function githubApi(token, fetcher = fetch) {
  assert(token, "Missing GitHub API token.");
  return async (path, { method = "GET", body, optional = false } = {}) => {
    const response = await request(`https://api.github.com/repos/${repository}/${path}`, {
      method,
      body: body === undefined ? undefined : JSON.stringify(body),
      headers: {
        Accept: "application/vnd.github+json",
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
    }, `GitHub API ${path}`, fetcher);
    if (response.status === 404 && optional) return undefined;
    if (!response.ok) throw httpError(`GitHub API ${path}`, response.status);
    return response.json();
  };
}

export function packageRegistry(token, { fetcher = fetch, npm = runNpm, wait = delay } = {}) {
  assert(token, "Missing GitHub Packages token.");
  const headers = {
    Accept: "application/json",
    Authorization: `Bearer ${token}`,
    "Cache-Control": "no-cache",
  };

  async function metadata(name, { allowUnreadable = false } = {}) {
    const escapedName = name.replace("/", "%2f");
    const response = await request(`${registry}/${escapedName}`, { headers }, name, fetcher);
    if (response.status === 404 && allowUnreadable) return undefined;
    if (!response.ok) throw httpError(name, response.status);
    const result = await response.json();
    assert.equal(result.name, name, "Unexpected registry package.");
    for (const field of ["versions", "dist-tags"]) {
      assert(result[field] && typeof result[field] === "object" && !Array.isArray(result[field]),
        `Invalid ${field} in registry metadata for ${name}.`);
    }
    return result;
  }

  function lookup(document, name, version) {
    const entry = document?.versions[version];
    if (entry === undefined) return undefined;
    assert.equal(entry.name, name);
    assert.equal(entry.version, version);
    assert.match(entry.dist?.integrity ?? "", sha512, `Missing SHA-512 for ${name}@${version}.`);
    return entry.dist;
  }

  async function verifyDownload(dist, spec) {
    const url = new URL(dist.tarball);
    assert.equal(url.origin, registry, `Unexpected tarball registry for ${spec}.`);
    assert(!url.username && !url.password, `Unexpected tarball credentials for ${spec}.`);
    const response = await request(url, { headers }, spec, fetcher);
    if (!response.ok) throw httpError(spec, response.status);
    assert.equal(integrity(Buffer.from(await response.arrayBuffer())), dist.integrity,
      `Downloaded tarball integrity mismatch: ${spec}.`);
  }

  async function waitForVersion(name, version) {
    for (const interval of retryIntervals) {
      if (interval) await wait(interval);
      const document = await metadata(name, { allowUnreadable: true });
      const dist = lookup(document, name, version);
      if (dist) return dist;
    }
    throw new Error(`Unable to confirm ${name}@${version} in the registry. Check package access and publication status.`);
  }

  async function waitForLatest(name, version) {
    for (const interval of retryIntervals) {
      if (interval) await wait(interval);
      const latest = (await metadata(name))["dist-tags"].latest;
      if (latest !== undefined && compareVersions(latest, version) >= 0) return latest;
    }
    throw new Error(`Could not confirm latest for ${name}@${version}.`);
  }

  return {
    metadata,
    lookup,
    verifyDownload,
    waitForVersion,
    waitForLatest,
    publish(tarball, tag) {
      npm(["publish", tarball, "--access", "restricted", "--tag", tag, "--ignore-scripts"]);
    },
    setLatest(spec) {
      npm(["dist-tag", "add", spec, "latest"]);
    },
  };
}

function runNpm(args) {
  execFileSync("npm", [...args, "--registry", registry, "--fetch-retries=0"], { stdio: "inherit" });
}
