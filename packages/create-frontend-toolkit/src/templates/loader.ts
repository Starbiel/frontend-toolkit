import { readFile } from "node:fs/promises";

import type { ProjectTemplate } from "../types/project.js";
import type { TemplateManifest } from "../types/template.js";

import { getTemplate } from "./registry.js";

function isTemplateManifest(
  value: unknown,
  expectedId: ProjectTemplate,
): value is TemplateManifest {
  if (typeof value !== "object" || value === null) {
    return false;
  }

  if (!("id" in value) || value.id !== expectedId) {
    return false;
  }

  if (
    !("files" in value) ||
    !Array.isArray(value.files) ||
    value.files.length === 0
  ) {
    return false;
  }

  return value.files.every((file: unknown) => {
    return (
      typeof file === "object" &&
      file !== null &&
      "path" in file &&
      typeof file.path === "string" &&
      file.path.length > 0 &&
      "content" in file &&
      typeof file.content === "string"
    );
  });
}

export async function loadTemplate(
  id: ProjectTemplate,
): Promise<TemplateManifest> {
  const template = getTemplate(id);

  let manifest: unknown;

  try {
    const content = await readFile(template.source, "utf8");

    manifest = JSON.parse(content);
  } catch (error) {
    throw new Error(`Failed to load template "${id}".`, {
      cause: error,
    });
  }

  if (!isTemplateManifest(manifest, id)) {
    throw new Error(`Invalid manifest for template "${id}".`);
  }

  return manifest;
}
