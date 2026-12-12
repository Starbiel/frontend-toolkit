import type { ProjectTemplate } from "../types/project.js";
import type { TemplateDefinition } from "../types/template.js";

export const DEFAULT_TEMPLATE: ProjectTemplate = "react-ts";

const templates: Record<ProjectTemplate, TemplateDefinition> = {
  "react-ts": {
    id: "react-ts",
    label: "React + TypeScript",
    description: "Vite",
    source: new URL(
      "../../dist/assets/templates/react-ts.json",
      import.meta.url,
    ),
  },
};

export function isProjectTemplate(value: unknown): value is ProjectTemplate {
  return typeof value === "string" && Object.hasOwn(templates, value);
}

export function getTemplate(id: ProjectTemplate): TemplateDefinition {
  return templates[id];
}

export function listTemplates(): TemplateDefinition[] {
  return Object.values(templates);
}
