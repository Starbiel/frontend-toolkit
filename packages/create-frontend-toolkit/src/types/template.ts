import type { ProjectTemplate } from "./project.js";

export type TemplateDefinition = {
  id: ProjectTemplate;
  label: string;
  description: string;
  source: URL;
};

export type TemplateFile = {
  path: string;
  content: string;
};

export type TemplateManifest = {
  id: ProjectTemplate;
  files: TemplateFile[];
};
