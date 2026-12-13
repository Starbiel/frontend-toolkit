import assert from "node:assert/strict";
import test from "node:test";

import { cp, readFile, writeFile } from "node:fs/promises";

import { join } from "node:path";
import { pathToFileURL } from "node:url";

import {
  getTemplate,
  isProjectTemplate,
  listTemplates,
  DEFAULT_TEMPLATE,
} from "../dist/templates/registry.js";

import { loadTemplate } from "../dist/templates/loader.js";
import { customizeTemplate } from "../dist/templates/customizer.js";

import { createTempDirectory } from "./helpers.mjs";

const options = {
  name: "my-app",
  template: "react-ts",
  includeExample: true,
};

function getTextFile(manifest, path) {
  const file = manifest.files.find((entry) => entry.path === path);

  assert.ok(file, `Missing template file: ${path}`);

  return Buffer.from(file.content, "base64").toString("utf8");
}

test("registers the default template", () => {
  assert.equal(DEFAULT_TEMPLATE, "react-ts");

  assert.equal(isProjectTemplate(DEFAULT_TEMPLATE), true);

  assert.equal(getTemplate(DEFAULT_TEMPLATE).id, "react-ts");

  assert.ok(
    listTemplates().some((template) => template.id === DEFAULT_TEMPLATE),
  );
});

test("rejects invalid template identifiers", () => {
  for (const value of [
    null,
    undefined,
    123,
    "angular",
    "constructor",
    "toString",
    "__proto__",
  ]) {
    assert.equal(isProjectTemplate(value), false);
  }
});

test("loads the generated template manifest", async () => {
  const manifest = await loadTemplate("react-ts");

  assert.equal(manifest.id, "react-ts");
  assert.ok(manifest.files.length > 0);

  const paths = manifest.files.map((file) => file.path);

  assert.equal(
    new Set(paths).size,
    paths.length,
    "Template paths must be unique",
  );

  for (const path of [
    "package.json",
    "index.html",
    "LICENSE",
    ".gitignore",
    ".env.example",
    "src/core/routes/HomePage.tsx",
    "tests/App.test.tsx",
    "tests/Example.test.tsx",
  ]) {
    assert.ok(paths.includes(path), `Missing required file: ${path}`);
  }
  assert(!paths.some((path) => path.toLowerCase().split("/").includes(".npmrc")));
});

test("preserves the original template file bytes", async () => {
  const manifest = await loadTemplate("react-ts");

  const templateDirectory = new URL(
    "../../../templates/react-ts/",
    import.meta.url,
  );

  for (const file of manifest.files) {
    const original = await readFile(new URL(file.path, templateDirectory));

    const decoded = Buffer.from(file.content, "base64");

    assert.deepEqual(decoded, original, `File contents differ: ${file.path}`);
  }
});

test("rejects missing, malformed and invalid manifests", async (t) => {
  const directory = await createTempDirectory(t);

  await cp(new URL("../dist/", import.meta.url), join(directory, "dist"), {
    recursive: true,
  });

  await writeFile(
    join(directory, "package.json"),
    JSON.stringify({ type: "module" }),
  );

  const loaderPath = pathToFileURL(
    join(directory, "dist/templates/loader.js"),
  ).href;

  const isolated = await import(loaderPath);

  const manifestPath = join(directory, "dist/assets/templates/react-ts.json");

  await writeFile(manifestPath, "invalid-json");

  await assert.rejects(
    isolated.loadTemplate("react-ts"),
    /Failed to load template/,
  );

  const invalidManifests = [
    null,
    {},
    { id: "other", files: [] },
    { id: "react-ts", files: [] },
    {
      id: "react-ts",
      files: [{ path: "", content: "" }],
    },
    {
      id: "react-ts",
      files: [{ path: "file.txt", content: 123 }],
    },
  ];

  for (const manifest of invalidManifests) {
    await writeFile(manifestPath, JSON.stringify(manifest));

    await assert.rejects(isolated.loadTemplate("react-ts"), /Invalid manifest/);
  }

  const { unlink } = await import("node:fs/promises");

  await unlink(manifestPath);

  await assert.rejects(
    isolated.loadTemplate("react-ts"),
    /Failed to load template/,
  );
});

test("customizes the project identity", async () => {
  const manifest = await loadTemplate("react-ts");

  const customized = customizeTemplate(manifest, options);

  const originalPackage = JSON.parse(getTextFile(manifest, "package.json"));

  const customizedPackage = JSON.parse(getTextFile(customized, "package.json"));

  assert.deepEqual(customizedPackage, {
    ...originalPackage,
    name: options.name,
  });

  assert.ok(
    getTextFile(customized, "index.html").includes("<title>my-app</title>"),
  );

  assert.ok(
    getTextFile(customized, "src/core/layouts/RootLayout.tsx").includes(
      "my-app",
    ),
  );
});

test("preserves the example when requested", async () => {
  const manifest = await loadTemplate("react-ts");

  const customized = customizeTemplate(manifest, options);

  assert.equal(customized.files.length, manifest.files.length);

  assert.ok(
    customized.files.some((file) =>
      file.path.startsWith("src/features/exemplo/"),
    ),
  );

  assert.ok(
    customized.files.some((file) => file.path === "tests/Example.test.tsx"),
  );
});

test("removes the example and updates the initial route", async () => {
  const manifest = await loadTemplate("react-ts");

  const customized = customizeTemplate(manifest, {
    ...options,
    includeExample: false,
  });

  const paths = customized.files.map((file) => file.path);

  assert.equal(
    paths.some((path) => path.startsWith("src/features/exemplo/")),
    false,
  );

  assert.equal(paths.includes("tests/Example.test.tsx"), false);

  assert.ok(paths.includes("tests/App.test.tsx"));

  const routes = getTextFile(customized, "src/core/routes/AppRoutes.tsx");

  assert.ok(routes.includes("<HomePage />"));
  assert.equal(routes.includes("ExemploPage"), false);
});

test("does not mutate the original manifest", async () => {
  const manifest = await loadTemplate("react-ts");

  const snapshot = structuredClone(manifest);

  customizeTemplate(manifest, {
    ...options,
    includeExample: false,
  });

  assert.deepEqual(manifest, snapshot);
});

test("fails when required template files are missing", async () => {
  const manifest = await loadTemplate("react-ts");

  const incompleteManifest = {
    ...manifest,
    files: manifest.files.filter((file) => file.path !== "package.json"),
  };

  assert.throws(
    () => customizeTemplate(incompleteManifest, options),
    /Expected exactly one template file/,
  );
});

test("fails when the template structure changes unexpectedly", async () => {
  const manifest = await loadTemplate("react-ts");

  const modifiedManifest = {
    ...manifest,
    files: manifest.files.map((file) => {
      if (file.path !== "index.html") {
        return file;
      }

      return {
        ...file,
        content: Buffer.from("<title>Changed title</title>").toString("base64"),
      };
    }),
  };

  assert.throws(
    () => customizeTemplate(modifiedManifest, options),
    /Unexpected template content/,
  );
});
