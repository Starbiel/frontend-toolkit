import assert from "node:assert/strict";
import test from "node:test";

import { mkdir, readFile, writeFile, readdir, symlink } from "node:fs/promises";

import { join } from "node:path";

import { generateProject } from "../dist/generators/project.generator.js";

import {
  createTempDirectory,
  createManifest,
  createTemplateFile,
  exists,
} from "./helpers.mjs";

const options = {
  name: "my-app",
  template: "react-ts",
};

test("generates text, binary, hidden and empty files", async (t) => {
  const cwd = await createTempDirectory(t);

  const binary = Buffer.from([0, 255, 128, 10]);

  const manifest = createManifest([
    createTemplateFile("package.json", "{}"),
    createTemplateFile(".gitignore", "node_modules/"),
    createTemplateFile(".env.example"),
    createTemplateFile("src/app.ts", "export {};"),
    createTemplateFile("assets/image.bin", binary),
  ]);

  const result = await generateProject(options, manifest, cwd);

  assert.equal(result.filesWritten, 5);

  for (const file of manifest.files) {
    const actual = await readFile(join(result.directory, file.path));

    assert.deepEqual(actual, Buffer.from(file.content, "base64"));
  }
});

test("does not overwrite existing directories", async (t) => {
  const cwd = await createTempDirectory(t);

  const destination = join(cwd, options.name);

  await mkdir(destination);

  await writeFile(join(destination, "existing.txt"), "original content");

  const manifest = createManifest([
    createTemplateFile("existing.txt", "new content"),
  ]);

  await assert.rejects(
    generateProject(options, manifest, cwd),
    /Destination already exists/,
  );

  assert.equal(
    await readFile(join(destination, "existing.txt"), "utf8"),
    "original content",
  );
});

test("rejects an existing file as the project destination", async (t) => {
  const cwd = await createTempDirectory(t);

  const destination = join(cwd, options.name);

  await writeFile(destination, "original content");

  const manifest = createManifest([createTemplateFile("package.json", "{}")]);

  await assert.rejects(
    generateProject(options, manifest, cwd),
    /Destination already exists/,
  );

  assert.equal(await readFile(destination, "utf8"), "original content");
});

test("rejects symbolic links at the destination", async (t) => {
  const cwd = await createTempDirectory(t);

  const existing = join(cwd, "existing");
  const destination = join(cwd, options.name);

  await mkdir(existing);

  await writeFile(join(existing, "protected.txt"), "original content");

  await symlink(
    existing,
    destination,
    process.platform === "win32" ? "junction" : "dir",
  );

  const manifest = createManifest([
    createTemplateFile("protected.txt", "modified"),
  ]);

  await assert.rejects(
    generateProject(options, manifest, cwd),
    /Destination already exists/,
  );

  assert.equal(
    await readFile(join(existing, "protected.txt"), "utf8"),
    "original content",
  );
});

test("rejects unsafe template paths before writing files", async (t) => {
  const cwd = await createTempDirectory(t);

  const invalidPaths = [
    "../outside.txt",
    "src/../../outside.txt",
    "/absolute.txt",
    "C:/outside.txt",
    "src\\outside.txt",
    "src//file.txt",
    "src/./file.txt",
    "src/../file.txt",
    ".git/config",
    "CON.txt",
    "folder/aux.txt",
    "folder/file.",
  ];

  for (const path of invalidPaths) {
    const manifest = createManifest([
      createTemplateFile("valid.txt", "valid"),
      createTemplateFile(path, "invalid"),
    ]);

    await assert.rejects(
      generateProject(options, manifest, cwd),
      /Invalid template path/,
    );
  }

  assert.deepEqual(await readdir(cwd), []);
});

test("rejects duplicate and conflicting paths", async (t) => {
  const cwd = await createTempDirectory(t);

  const conflicts = [
    ["file.txt", "file.txt"],
    ["src/App.tsx", "src/app.tsx"],
    ["src", "src/app.ts"],
    ["src/app.ts", "src"],
    ["Src/first.ts", "src/second.ts"],
  ];

  for (const paths of conflicts) {
    const manifest = createManifest(
      paths.map((path) => createTemplateFile(path)),
    );

    await assert.rejects(
      generateProject(options, manifest, cwd),
      /Conflicting template path/,
    );
  }

  assert.deepEqual(await readdir(cwd), []);
});

test("rejects invalid Base64 before creating the project", async (t) => {
  const cwd = await createTempDirectory(t);

  const manifest = createManifest([
    createTemplateFile("valid.txt", "valid"),
    {
      path: "invalid.txt",
      content: "invalid!",
    },
  ]);

  await assert.rejects(
    generateProject(options, manifest, cwd),
    /Invalid Base64 content/,
  );

  assert.deepEqual(await readdir(cwd), []);
});

test("rejects empty manifests", async (t) => {
  const cwd = await createTempDirectory(t);

  await assert.rejects(
    generateProject(options, createManifest([]), cwd),
    /Template manifest is empty/,
  );

  assert.deepEqual(await readdir(cwd), []);
});

test("rejects mismatched template identifiers", async (t) => {
  const cwd = await createTempDirectory(t);

  const manifest = {
    id: "other-template",
    files: [createTemplateFile("package.json", "{}")],
  };

  await assert.rejects(
    generateProject(options, manifest, cwd),
    /Template manifest does not match/,
  );

  assert.deepEqual(await readdir(cwd), []);
});

test("validates project names independently of the parser", async (t) => {
  const cwd = await createTempDirectory(t);

  const manifest = createManifest([createTemplateFile("package.json", "{}")]);

  await assert.rejects(
    generateProject(
      {
        ...options,
        name: "../outside",
      },
      manifest,
      cwd,
    ),
    /Use lowercase letters/,
  );

  assert.deepEqual(await readdir(cwd), []);
});

test("rolls back partially generated projects", async (t) => {
  const cwd = await createTempDirectory(t);

  const invalidName = `${"a".repeat(300)}.txt`;

  const manifest = createManifest([
    createTemplateFile("first.txt", "valid"),
    createTemplateFile("src/second.txt", "valid"),
    createTemplateFile(invalidName, "invalid"),
  ]);

  await assert.rejects(
    generateProject(options, manifest, cwd),
    /Generation failed/,
  );

  assert.equal(await exists(join(cwd, options.name)), false);

  assert.deepEqual(await readdir(cwd), []);
});
