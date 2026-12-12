import { mkdir, open, realpath, rmdir, unlink } from "node:fs/promises";

import { join } from "node:path";

import type { ProjectOptions } from "../types/project.js";
import type { TemplateManifest } from "../types/template.js";

import { validateProjectName } from "../utils/validation.js";

export type GenerationResult = {
  directory: string;
  filesWritten: number;
};

type PlannedFile = {
  path: string;
  content: Buffer;
};

type PathEntry = {
  path: string;
  kind: "file" | "directory";
};

function validateTemplatePath(path: string): string[] {
  const segments = path.split("/");
  const reserved = /^(con|prn|aux|nul|com[0-9]|lpt[0-9])(?:\.|$)/i;

  for (const segment of segments) {
    if (
      !/^[A-Za-z0-9._-]+$/.test(segment) ||
      segment.endsWith(".") ||
      segment.toLowerCase() === ".git" ||
      reserved.test(segment)
    ) {
      throw new Error(`Invalid template path: ${JSON.stringify(path)}`);
    }
  }

  return segments;
}

function decodeContent(content: string, path: string): Buffer {
  const buffer = Buffer.from(content, "base64");

  if (buffer.toString("base64") !== content) {
    throw new Error(`Invalid Base64 content: ${path}`);
  }

  return buffer;
}

function createGenerationPlan(manifest: TemplateManifest) {
  const entries = new Map<string, PathEntry>();
  const directories: string[] = [];
  const files: PlannedFile[] = [];

  if (manifest.files.length === 0) {
    throw new Error("Template manifest is empty.");
  }

  for (const file of manifest.files) {
    const segments = validateTemplatePath(file.path);

    for (let index = 0; index < segments.length; index++) {
      const path = segments.slice(0, index + 1).join("/");
      const key = path.toLowerCase();

      const kind = index === segments.length - 1 ? "file" : "directory";

      const existing = entries.get(key);

      if (existing) {
        if (
          kind === "directory" &&
          existing.kind === "directory" &&
          existing.path === path
        ) {
          continue;
        }

        throw new Error(`Conflicting template path: ${path}`);
      }

      entries.set(key, { path, kind });

      if (kind === "directory") {
        directories.push(path);
      }
    }

    files.push({
      path: file.path,
      content: decodeContent(file.content, file.path),
    });
  }

  return { directories, files };
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

function hasErrorCode(error: unknown, code: string): boolean {
  return error instanceof Error && "code" in error && error.code === code;
}

export async function generateProject(
  options: Pick<ProjectOptions, "name" | "template">,
  manifest: TemplateManifest,
  cwd: string = process.cwd(),
): Promise<GenerationResult> {
  const validationError = validateProjectName(options.name);

  if (validationError) {
    throw new Error(validationError);
  }

  if (manifest.id !== options.template) {
    throw new Error("Template manifest does not match the selected template.");
  }

  const plan = createGenerationPlan(manifest);

  const directory = join(await realpath(cwd), options.name);

  try {
    await mkdir(directory);
  } catch (error) {
    if (hasErrorCode(error, "EEXIST")) {
      throw new Error(`Destination already exists: ${directory}`, {
        cause: error,
      });
    }

    throw error;
  }

  const createdDirectories = [directory];
  const createdFiles: string[] = [];

  try {
    for (const path of plan.directories) {
      const target = join(directory, ...path.split("/"));

      await mkdir(target);

      createdDirectories.push(target);
    }

    for (const file of plan.files) {
      const target = join(directory, ...file.path.split("/"));

      const handle = await open(target, "wx");

      createdFiles.push(target);

      try {
        await handle.writeFile(Uint8Array.from(file.content));
      } finally {
        await handle.close();
      }
    }
  } catch (error) {
    const cleanupErrors: string[] = [];

    for (const path of createdFiles.reverse()) {
      try {
        await unlink(path);
      } catch (cleanupError) {
        cleanupErrors.push(errorMessage(cleanupError));
      }
    }

    for (const path of createdDirectories.reverse()) {
      try {
        await rmdir(path);
      } catch (cleanupError) {
        cleanupErrors.push(errorMessage(cleanupError));
      }
    }

    if (cleanupErrors.length > 0) {
      throw new Error(
        `Generation failed: ${errorMessage(error)}. ` +
          `Rollback incomplete. Inspect ${directory}. ` +
          cleanupErrors.join("; "),
        { cause: error },
      );
    }

    throw new Error(`Generation failed: ${errorMessage(error)}`, {
      cause: error,
    });
  }

  return {
    directory,
    filesWritten: plan.files.length,
  };
}
