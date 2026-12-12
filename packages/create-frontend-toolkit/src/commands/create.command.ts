import * as p from "@clack/prompts";

import type { ProjectOptions } from "../types/project.js";

import { loadTemplate } from "../templates/loader.js";
import { generateProject } from "../generators/project.generator.js";

export async function createCommand(options: ProjectOptions): Promise<void> {
  p.note(JSON.stringify(options, null, 2), "Project configuration");

  const manifest = await loadTemplate(options.template);

  const result = await generateProject(options, manifest);

  p.note(
    [
      `Project: ${options.name}`,
      `Template: ${manifest.id}`,
      `Directory: ${result.directory}`,
      `Files created: ${result.filesWritten}`,
    ].join("\n"),
    "Generation result",
  );

  p.outro("Project scaffolded successfully!");
}
