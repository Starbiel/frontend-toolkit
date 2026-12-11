import assert from "node:assert/strict";

export function isReleaseMerge(event, repository, sha) {
  const pull = event.pull_request;
  return event.action === "closed"
    && pull?.merged === true
    && pull.base?.ref === "main"
    && pull.head?.ref === "changeset-release/main"
    && typeof repository === "string"
    && pull.head.repo?.full_name?.toLowerCase() === repository.toLowerCase()
    && typeof sha === "string"
    && pull.merge_commit_sha === sha;
}

export function shouldPublish(publishedIntegrity, localIntegrity) {
  if (publishedIntegrity === undefined) return true;
  assert.equal(publishedIntegrity, localIntegrity,
    "A versão no registro tem integridade diferente do tarball verificado.");
  return false;
}

export function notesForVersion(changelog, version) {
  const lines = changelog.split(/\r?\n/);
  const start = lines.findIndex((line) => line.trim() === `## ${version}`);
  assert(start >= 0, `A versão ${version} precisa de uma entrada no changelog.`);
  const end = lines.findIndex((line, index) => index > start && /^## /.test(line));
  const notes = lines.slice(start + 1, end < 0 ? undefined : end).join("\n").trim();
  assert(notes, `A versão ${version} precisa de notas de release.`);
  return `${notes}\n`;
}
