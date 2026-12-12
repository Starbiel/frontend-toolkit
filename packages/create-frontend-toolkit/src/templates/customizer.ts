import type { ProjectOptions } from "../types/project.js";
import type { TemplateFile, TemplateManifest } from "../types/template.js";

import { validateProjectName } from "../utils/validation.js";

type CustomizationOptions = Pick<
  ProjectOptions,
  "name" | "template" | "includeExample"
>;

function requireFile(files: TemplateFile[], path: string): TemplateFile {
  const matches = files.filter((file) => file.path === path);

  if (matches.length !== 1) {
    throw new Error(`Expected exactly one template file: ${path}`);
  }

  return matches[0]!;
}

function decodeTextFile(file: TemplateFile): string {
  const buffer = Buffer.from(file.content, "base64");

  if (buffer.toString("base64") !== file.content) {
    throw new Error(`Invalid Base64 content: ${file.path}`);
  }

  return new TextDecoder("utf-8", {
    fatal: true,
    ignoreBOM: true,
  }).decode(buffer);
}

function updateTextFile(
  files: TemplateFile[],
  path: string,
  transform: (content: string) => string,
): TemplateFile[] {
  const file = requireFile(files, path);

  const originalContent = decodeTextFile(file);
  const updatedContent = transform(originalContent);

  return files.map((entry) => {
    if (entry.path !== path) {
      return entry;
    }

    return {
      ...entry,
      content: Buffer.from(updatedContent, "utf8").toString("base64"),
    };
  });
}

function replaceOnce(
  content: string,
  search: string,
  replacement: string,
  path: string,
): string {
  const index = content.indexOf(search);

  if (index === -1 || content.indexOf(search, index + search.length) !== -1) {
    throw new Error(`Unexpected template content: ${path}`);
  }

  return (
    content.slice(0, index) + replacement + content.slice(index + search.length)
  );
}

function customizePackageJson(content: string, projectName: string): string {
  const packageJson: unknown = JSON.parse(content);

  if (
    typeof packageJson !== "object" ||
    packageJson === null ||
    Array.isArray(packageJson) ||
    !("name" in packageJson) ||
    typeof packageJson.name !== "string"
  ) {
    throw new Error("Invalid template package.json.");
  }

  return (
    JSON.stringify(
      {
        ...packageJson,
        name: projectName,
      },
      null,
      2,
    ) + "\n"
  );
}

function customizeReactTs(
  manifest: TemplateManifest,
  options: CustomizationOptions,
): TemplateManifest {
  let files = [...manifest.files];

  files = updateTextFile(files, "package.json", (content) =>
    customizePackageJson(content, options.name),
  );

  files = updateTextFile(files, "index.html", (content) =>
    replaceOnce(
      content,
      "<title>Meu projeto</title>",
      `<title>${options.name}</title>`,
      "index.html",
    ),
  );

  const layoutPath = "src/core/layouts/RootLayout.tsx";

  files = updateTextFile(files, layoutPath, (content) =>
    replaceOnce(content, "Meu projeto", options.name, layoutPath),
  );

  if (!options.includeExample) {
    const routesPath = "src/core/routes/AppRoutes.tsx";

    requireFile(files, "src/core/routes/HomePage.tsx");

    requireFile(files, "src/features/exemplo/pages/ExemploPage.tsx");

    requireFile(files, "tests/Example.test.tsx");

    files = updateTextFile(files, routesPath, (content) => {
      const updatedImports = replaceOnce(
        content,
        'import { ExemploPage } from "../../features/exemplo/pages/ExemploPage";',
        'import { HomePage } from "./HomePage";',
        routesPath,
      );

      return replaceOnce(
        updatedImports,
        "<ExemploPage />",
        "<HomePage />",
        routesPath,
      );
    });

    files = files.filter(
      (file) =>
        !file.path.startsWith("src/features/exemplo/") &&
        file.path !== "tests/Example.test.tsx",
    );
  }

  return {
    ...manifest,
    files,
  };
}

export function customizeTemplate(
  manifest: TemplateManifest,
  options: CustomizationOptions,
): TemplateManifest {
  const validationError = validateProjectName(options.name);

  if (validationError) {
    throw new Error(validationError);
  }

  if (manifest.id !== options.template) {
    throw new Error("Template manifest does not match the selected template.");
  }

  switch (manifest.id) {
    case "react-ts":
      return customizeReactTs(manifest, options);

    default:
      throw new Error(`Unsupported template: ${manifest.id}`);
  }
}
