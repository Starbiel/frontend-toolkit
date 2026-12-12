import * as p from "@clack/prompts";

import type { ProjectOptions, ProjectTemplate } from "../types/project.js";

import { validateProjectName } from "../utils/validation.js";
import { listTemplates } from "../templates/registry.js";

export async function projectPrompt(): Promise<ProjectOptions | undefined> {
  const name = await p.text({
    message: "What is your project name?",
    placeholder: "my-app",
    validate: (value) => validateProjectName(value ?? ""),
  });

  if (p.isCancel(name)) return undefined;

  const template = await p.select<ProjectTemplate>({
    message: "Select a project template",
    options: listTemplates().map((template) => ({
      value: template.id,
      label: template.label,
      hint: template.description,
    })),
  });

  if (p.isCancel(template)) return undefined;

  const includeExample = await p.confirm({
    message: "Include example feature?",
    initialValue: true,
  });

  if (p.isCancel(includeExample)) return undefined;

  const initializeGit = await p.confirm({
    message: "Initialize a Git repository?",
    initialValue: true,
  });

  if (p.isCancel(initializeGit)) return undefined;

  const installDependencies = await p.confirm({
    message: "Install dependencies?",
    initialValue: false,
  });

  if (p.isCancel(installDependencies)) return undefined;

  return {
    name,
    template,
    includeExample,
    initializeGit,
    installDependencies,
  };
}
