import { lstat } from "node:fs/promises";
import { dirname, join } from "node:path";

import { runCommand } from "../utils/run-command.js";

function isMissingFile(error: unknown): boolean {
  return error instanceof Error && "code" in error && error.code === "ENOENT";
}

async function ensureStandaloneProject(directory: string): Promise<void> {
  let parent = dirname(directory);

  while (true) {
    const workspaceFile = join(parent, "pnpm-workspace.yaml");

    let workspaceExists = false;

    try {
      await lstat(workspaceFile);
      workspaceExists = true;
    } catch (error) {
      if (!isMissingFile(error)) {
        throw error;
      }
    }

    if (workspaceExists) {
      throw new Error(
        `Parent PNPM workspace detected: ${workspaceFile}. ` +
          "Move the project outside the workspace before installing dependencies.",
      );
    }

    const nextParent = dirname(parent);

    if (nextParent === parent) {
      return;
    }

    parent = nextParent;
  }
}

export async function initializeGit(directory: string): Promise<void> {
  await runCommand("git", ["init"], directory);
}

export async function installDependencies(directory: string): Promise<void> {
  await ensureStandaloneProject(directory);

  const args = ["install", "--no-frozen-lockfile"];

  if (process.platform === "win32") {
    await runCommand(
      "cmd.exe",
      ["/d", "/s", "/c", "pnpm", ...args],
      directory,
      "pnpm install",
    );

    return;
  }

  await runCommand("pnpm", args, directory, "pnpm install");
}
