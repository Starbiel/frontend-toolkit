import * as p from "@clack/prompts";

import type { ProjectOptions } from "../types/project.js";

import { loadTemplate } from "../templates/loader.js";
import { customizeTemplate } from "../templates/customizer.js";
import { generateProject } from "../generators/project.generator.js";

import { initializeGit, installDependencies } from "../services/post-create.js";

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

  try {
    if (options.initializeGit) {
      p.log.info("Initializing Git repository...");

      await initializeGit(result.directory);

      p.log.success("Git repository initialized successfully.");
    }

    if (options.installDependencies) {
      p.log.info("Installing dependencies...");

      await installDependencies(result.directory);

      p.log.success("Dependencies installed successfully.");
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);

    p.log.warn(
      "Project files were created successfully and have been preserved.",
    );

    p.note(
      [
        `Directory: ${result.directory}`,
        "",
        "Fix the reported error and complete the remaining setup manually.",
        "Do not run the scaffolding command again for this directory.",
      ].join("\n"),
      "Project setup incomplete",
    );

    throw new Error(`Post-creation setup failed: ${message}`, { cause: error });
  }

  const nextSteps = [`Open the project directory:`, result.directory, ""];

  if (!options.installDependencies) {
    nextSteps.push("pnpm install");
  }

  nextSteps.push("pnpm dev");

  p.note(nextSteps.join("\n"), "Next steps");

  p.outro("Project scaffolded successfully!");
}
