import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { fileURLToPath, pathToFileURL } from "node:url";
import { changesBetween, git, manifestsAt } from "./release-git.mjs";
import { cli, isReleaseMerge, repository, validateVersionCommit } from "./release-policy.mjs";
import { githubApi } from "./release-services.mjs";

const cwd = fileURLToPath(new URL("../", import.meta.url));

export async function resolveReleaseContext(env, api, root = cwd) {
  assert.equal(env.GITHUB_ACTIONS, "true");
  assert.equal(env.GITHUB_REPOSITORY?.toLowerCase(), repository.toLowerCase());
  const event = JSON.parse(await readFile(env.GITHUB_EVENT_PATH, "utf8"));
  let number;
  if (env.GITHUB_EVENT_NAME === "workflow_dispatch") {
    assert.equal(env.GITHUB_REF, "refs/heads/main", "Manual releases must run from main.");
    number = event.inputs?.release_pr;
  } else {
    assert.equal(env.GITHUB_EVENT_NAME, "pull_request");
    assert(isReleaseMerge(event, event.pull_request?.merge_commit_sha), "Invalid release PR event.");
    number = String(event.pull_request.number);
  }
  assert.match(number ?? "", /^[1-9]\d*$/, "Invalid pull request number.");

  const pull = await api(`pulls/${number}`);
  const sha = pull.merge_commit_sha;
  assert.equal(String(pull.number), number);
  assert(isReleaseMerge({ action: "closed", pull_request: pull }, sha), "Invalid merged release PR.");
  if (env.GITHUB_EVENT_NAME === "pull_request") assert.equal(sha, event.pull_request.merge_commit_sha);
  git(["merge-base", "--is-ancestor", sha, "refs/remotes/origin/main"], root);

  // Changesets produces one version commit. Its net change after a merge, squash, or
  // single-commit rebase is the difference from the first parent of the merge SHA.
  const parent = git(["rev-parse", `${sha}^1`], root).trim();
  const packages = validateVersionCommit({
    before: manifestsAt(parent, root),
    after: manifestsAt(sha, root),
    changes: changesBetween(parent, sha, root),
    author: pull.user?.login,
  });
  return { sha, packages };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { sha, packages } = await resolveReleaseContext(process.env, githubApi(process.env.GH_TOKEN));
  const os = packages.some(({ id }) => id === cli.id) ? ["ubuntu-latest", "windows-latest"] : ["ubuntu-latest"];
  console.log(`sha=${sha}\npackages=${JSON.stringify(packages)}\nos=${JSON.stringify(os)}`);
}
