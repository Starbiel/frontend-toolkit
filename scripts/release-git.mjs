import { execFileSync } from "node:child_process";

export function git(args, cwd) {
  return execFileSync("git", args, { cwd, encoding: "utf8", maxBuffer: 16 * 1024 * 1024 });
}

export function changesBetween(base, head, cwd) {
  // Disabling rename detection gives both paths when a file crosses a distribution boundary.
  const fields = git(["diff", "--name-status", "--no-renames", "-z", base, head], cwd)
    .split("\0").slice(0, -1);
  const changes = [];
  for (let index = 0; index < fields.length; index += 2) {
    changes.push({ status: fields[index], path: fields[index + 1] });
  }
  return changes;
}

export function manifestsAt(ref, cwd) {
  return (path) => {
    if (!git(["ls-tree", ref, "--", path], cwd)) return undefined;
    return JSON.parse(git(["show", `${ref}:${path}`], cwd));
  };
}
