import * as p from "@clack/prompts";

import type { ProjectOptions } from "../types/project.js";

import { loadTemplate } from "../templates/loader.js";

export async function createCommand(options: ProjectOptions): Promise<void> {
  p.note(JSON.stringify(options, null, 2), "Project configuration");

  const manifest = await loadTemplate(options.template);

  p.note(
    [
      `Template: ${manifest.id}`,
      `Files: ${manifest.files.length}`,
      "",
      ...manifest.files.map((file) => file.path),
    ].join("\n"),
    "Template manifest",
  );

  p.outro("Template loaded successfully!");
}
