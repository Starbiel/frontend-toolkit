import * as p from "@clack/prompts";

import type { ProjectOptions } from "../types/project.js";

import { loadTemplate } from "../templates/loader.js";
import { customizeTemplate } from "../templates/customizer.js";
import { generateProject } from "../generators/project.generator.js";

export async function createCommand(options: ProjectOptions): Promise<void> {
  p.note(JSON.stringify(options, null, 2), "Project configuration");

  const manifest = await loadTemplate(options.template);

  const customizedManifest = customizeTemplate(manifest, options);

  const result = await generateProject(options, customizedManifest);

  p.note(
    [
      `Project: ${options.name}`,
      `Template: ${manifest.id}`,
      `Directory: ${result.directory}`,
      `Files created: ${result.filesWritten}`,
      `Example included: ${options.includeExample ? "Yes" : "No"}`,
    ].join("\n"),
    "Generation result",
  );

  p.outro("Project scaffolded successfully!");
}
