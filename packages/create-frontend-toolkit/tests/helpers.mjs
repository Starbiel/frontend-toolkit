import { mkdtemp, lstat, rm } from "node:fs/promises";

import { tmpdir } from "node:os";
import { join } from "node:path";

export async function createTempDirectory(t) {
  const directory = await mkdtemp(join(tmpdir(), "frontend-toolkit-test-"));

  t.after(async () => {
    await rm(directory, {
      recursive: true,
      force: true,
    });
  });

  return directory;
}

export async function exists(path) {
  try {
    await lstat(path);
    return true;
  } catch (error) {
    if (error.code === "ENOENT") {
      return false;
    }

    throw error;
  }
}

export function createManifest(files) {
  return {
    id: "react-ts",
    files,
  };
}

export function createTemplateFile(path, content = "") {
  return {
    path,
    content: Buffer.from(content).toString("base64"),
  };
}
