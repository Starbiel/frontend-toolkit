import assert from "node:assert/strict";
import test from "node:test";
import * as policy from "./release-policy.mjs";

const repository = "Starbiel/frontend-toolkit";
const sha = "5938f36e125cd90e1479503d5799ed4bba463787";
const merged = {
  action: "closed",
  pull_request: {
    merged: true,
    base: { ref: "main" },
    head: { ref: "changeset-release/main", repo: { full_name: repository } },
    merge_commit_sha: sha,
  },
};

test("autoriza a publicação somente para o merge do release deste repositório", () => {
  assert.equal(policy.isReleaseMerge(merged, repository, sha), true);
  const nonReleaseEvents = [
    { ...merged, action: "opened" },
    { ...merged, pull_request: { ...merged.pull_request, merged: false } },
    { ...merged, pull_request: { ...merged.pull_request, base: { ref: "develop" } } },
    { ...merged, pull_request: { ...merged.pull_request, head: { ...merged.pull_request.head, ref: "feature" } } },
    { ...merged, pull_request: { ...merged.pull_request, head: { ...merged.pull_request.head, repo: { full_name: "outro/frontend-toolkit" } } } },
  ];
  for (const event of nonReleaseEvents) {
    assert.equal(policy.isReleaseMerge(event, repository, sha), false);
  }
  assert.equal(policy.isReleaseMerge(merged, repository, "outro-sha"), false);
});

test("repetir um release exige a identidade do tarball publicado", () => {
  assert.equal(policy.shouldPublish(undefined, "sha512-mesmo"), true);
  assert.equal(policy.shouldPublish("sha512-mesmo", "sha512-mesmo"), false);
  assert.throws(() => policy.shouldPublish("sha512-outro", "sha512-mesmo"), /integridade/);
});

test("as notas de release incluem apenas a entrada da versão publicada", () => {
  const changelog = "# Toolkit\n\n## 0.2.0\n\n### Minor Changes\n\n- Tabela.\n\n## 0.1.0\n\n- Catálogo.\n";
  assert.equal(policy.notesForVersion(changelog, "0.2.0"), "### Minor Changes\n\n- Tabela.\n");
  assert.throws(() => policy.notesForVersion(changelog, "0.3.0"), /0\.3\.0/);
});
