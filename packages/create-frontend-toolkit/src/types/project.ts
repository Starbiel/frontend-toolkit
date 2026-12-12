export type ProjectTemplate = "react-ts";

export type ProjectOptions = {
  name: string;
  template: ProjectTemplate;
  includeExample: boolean;
  initializeGit: boolean;
  installDependencies: boolean;
};
