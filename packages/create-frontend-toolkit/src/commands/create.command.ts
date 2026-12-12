import * as p from "@clack/prompts";

import type { ProjectOptions } from "../types/project.js";

export async function createCommand(options: ProjectOptions): Promise<void> {
  p.note(JSON.stringify(options, null, 2), "Project configuration");

  p.outro("Configuration completed!");
}
