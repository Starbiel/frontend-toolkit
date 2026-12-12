import { parseArgs } from "node:util";

import type { ProjectOptions } from "../types/project.js";

import { DEFAULT_TEMPLATE, isProjectTemplate } from "../templates/registry.js";

import { validateProjectName } from "./validation.js";

export type ParsedArguments =
  | { mode: "help" }
  | { mode: "interactive" }
  | {
      mode: "non-interactive";
      options: ProjectOptions;
    };

export function parseArguments(args: string[]): ParsedArguments {
  if (args.length === 0) {
    return {
      mode: "interactive",
    };
  }

  const { values, positionals } = parseArgs({
    args,

    options: {
      template: {
        type: "string",
        short: "t",
        default: DEFAULT_TEMPLATE,
      },

      example: {
        type: "boolean",
      },

      "no-example": {
        type: "boolean",
      },

      git: {
        type: "boolean",
      },

      "no-git": {
        type: "boolean",
      },

      install: {
        type: "boolean",
      },

      "no-install": {
        type: "boolean",
      },

      help: {
        type: "boolean",
        short: "h",
      },
    },

    allowPositionals: true,
    strict: true,
  });

  if (values.help) {
    return {
      mode: "help",
    };
  }

  if (positionals.length !== 1) {
    throw new Error("Provide exactly one project name.");
  }

  const name = positionals[0]!;
  const validationError = validateProjectName(name);

  if (validationError) {
    throw new Error(validationError);
  }

  if (!isProjectTemplate(values.template)) {
    throw new Error(`Unknown template: ${values.template}`);
  }

  if (values.example && values["no-example"]) {
    throw new Error("Cannot use --example and --no-example together.");
  }

  if (values.git && values["no-git"]) {
    throw new Error("Cannot use --git and --no-git together.");
  }

  if (values.install && values["no-install"]) {
    throw new Error("Cannot use --install and --no-install together.");
  }

  return {
    mode: "non-interactive",

    options: {
      name,
      template: values.template,

      includeExample: values["no-example"] ? false : (values.example ?? true),

      initializeGit: values["no-git"] ? false : (values.git ?? true),

      installDependencies: values["no-install"]
        ? false
        : (values.install ?? false),
    },
  };
}
