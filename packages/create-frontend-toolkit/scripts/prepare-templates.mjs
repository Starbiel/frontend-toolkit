import { execFileSync } from "node:child_process";
import { lstatSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

const repositoryRoot = fileURLToPath(new URL("../../../", import.meta.url));

const outputDirectory = fileURLToPath(
  new URL("../dist/assets/templates/", import.meta.url),
);

const templates = ["react-ts"];

const excludedDirectories = new Set([
  "node_modules",
  "dist",
  "coverage",
  ".git",
  ".pnpm-store",
  ".superpowers",
]);

function shouldIncludeFile(relativePath) {
  const segments = relativePath.split("/");
  const fileName = segments.at(-1);

  if (segments.some((segment) => excludedDirectories.has(segment))) {
    return false;
  }

  if (fileName === ".env.example") {
    return true;
  }

  if (fileName === ".env" || fileName.startsWith(".env.")) {
    return false;
  }

  if (fileName.endsWith(".tsbuildinfo") || fileName.endsWith(".tgz")) {
    return false;
  }

  return true;
}

function validateNpmrc(content) {
  const lines = content
    .toString("utf8")
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  const allowedLine = "@starbiel:registry=https://npm.pkg.github.com";

  if (lines.length !== 1 || lines[0] !== allowedLine) {
    throw new Error(
      "Unsafe .npmrc: only the approved registry configuration is allowed.",
    );
  }
}

function getTrackedFiles(templateDirectory) {
  const output = execFileSync("git", ["ls-files", "--stage", "-z", "--", "."], {
    cwd: templateDirectory,
    encoding: "utf8",
  });

  return output
    .split("\0")
    .filter(Boolean)
    .map((entry) => {
      const separator = entry.indexOf("\t");

      const metadata = entry.slice(0, separator);
      const relativePath = entry.slice(separator + 1);

      const [mode, , stage] = metadata.split(" ");

      return { mode, stage, relativePath };
    });
}

function resolveRegularFile(templateDirectory, relativePath) {
  const segments = relativePath.split("/");

  if (
    segments.some(
      (segment) =>
        !segment ||
        segment === "." ||
        segment === ".." ||
        /[\\:\0]/.test(segment),
    )
  ) {
    throw new Error(`Invalid template path: ${relativePath}`);
  }

  let currentPath = templateDirectory;

  for (const [index, segment] of segments.entries()) {
    currentPath = resolve(currentPath, segment);

    const stats = lstatSync(currentPath);
    const isLastSegment = index === segments.length - 1;

    if (isLastSegment ? !stats.isFile() : !stats.isDirectory()) {
      throw new Error(`Unsupported template path: ${relativePath}`);
    }
  }

  return currentPath;
}

function prepareTemplate(templateId) {
  const templateDirectory = resolve(repositoryRoot, "templates", templateId);

  if (!lstatSync(templateDirectory).isDirectory()) {
    throw new Error(`Invalid template directory: ${templateId}`);
  }

  const trackedFiles = getTrackedFiles(templateDirectory);
  const files = [];

  for (const { mode, stage, relativePath } of trackedFiles) {
    if (!shouldIncludeFile(relativePath)) {
      continue;
    }

    if (stage !== "0" || !["100644", "100755"].includes(mode)) {
      throw new Error(`Unsupported Git entry: ${relativePath}`);
    }

    const absolutePath = resolveRegularFile(templateDirectory, relativePath);

    const content = readFileSync(absolutePath);

    if (relativePath.split("/").at(-1) === ".npmrc") {
      validateNpmrc(content);
    }

    files.push({
      path: relativePath,
      content: content.toString("base64"),
    });
  }

  if (files.length === 0) {
    throw new Error(`Template is empty: ${templateId}`);
  }

  const manifest = {
    id: templateId,
    files,
  };

  mkdirSync(outputDirectory, { recursive: true });

  const outputPath = resolve(outputDirectory, `${templateId}.json`);

  writeFileSync(outputPath, JSON.stringify(manifest, null, 2) + "\n", "utf8");

  console.log(`Prepared template "${templateId}" (${files.length} files).`);
}

for (const template of templates) {
  prepareTemplate(template);
}
