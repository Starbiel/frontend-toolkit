import assert from "node:assert/strict";

import { execFileSync } from "node:child_process";

import {
  access,
  copyFile,
  mkdir,
  mkdtemp,
  readFile,
  readdir,
  realpath,
  rm,
  writeFile,
} from "node:fs/promises";

import { createHash } from "node:crypto";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { runPnpm } from "./run-pnpm.mjs";
import { assertPublicPackage, distributionLicense } from "./release-policy.mjs";

const workspace = fileURLToPath(new URL("../", import.meta.url));

const packageDirectory = join(workspace, "packages/create-frontend-toolkit");

const packageName = "@starbiel/create-frontend-toolkit";

const binaryName = "create-frontend-toolkit";

const templateAsset = "dist/assets/templates/react-ts.json";

const expectedFiles = [
  "package.json",
  "LICENSE",
  "README.md",
  "dist/cli.js",
  templateAsset,
  "dist/commands/create.command.js",
  "dist/generators/project.generator.js",
  "dist/prompts/project.prompt.js",
  "dist/services/post-create.js",
  "dist/templates/customizer.js",
  "dist/templates/loader.js",
  "dist/templates/registry.js",
  "dist/types/project.js",
  "dist/types/template.js",
  "dist/utils/parse-args.js",
  "dist/utils/run-command.js",
  "dist/utils/validation.js",
  "CHANGELOG.md",
];

async function readJson(path) {
  return JSON.parse(await readFile(path, "utf8"));
}

async function assertMissing(path) {
  await assert.rejects(access(path), { code: "ENOENT" });
}

function readTarEntry(tarball, path) {
  return execFileSync("tar", ["-xOf", tarball, `package/${path}`], {
    maxBuffer: 16 * 1024 * 1024,
  });
}

function listTarFiles(tarball) {
  const output = execFileSync("tar", ["-tzf", tarball], {
    encoding: "utf8",
  });

  return output
    .split(/\r?\n/)
    .filter(Boolean)
    .filter((path) => !path.endsWith("/"));
}

async function listFiles(directory, prefix = "") {
  const entries = await readdir(directory, {
    withFileTypes: true,
  });

  const files = [];

  for (const entry of entries) {
    const path = prefix ? `${prefix}/${entry.name}` : entry.name;

    const absolutePath = join(directory, entry.name);

    if (entry.isDirectory()) {
      files.push(...(await listFiles(absolutePath, path)));
    } else {
      assert.ok(entry.isFile(), `Unexpected filesystem entry: ${path}`);

      files.push(path);
    }
  }

  return files.sort();
}

async function inspectTarball(tarball, source) {
  const actualFiles = listTarFiles(tarball).sort();

  const allowedFiles = expectedFiles.map((path) => `package/${path}`).sort();

  assert.deepEqual(actualFiles, allowedFiles, "Unexpected package contents.");

  const manifest = JSON.parse(
    readTarEntry(tarball, "package.json").toString("utf8"),
  );

  assert.equal(manifest.name, packageName);
  assert.equal(manifest.version, source.version);
  assert.equal(manifest.type, "module");

  assert.equal(manifest.bin[binaryName].replace(/^\.\//, ""), "dist/cli.js");

  assert.deepEqual(manifest.dependencies, source.dependencies);

  for (const dependency of Object.values(manifest.dependencies ?? {})) {
    assert.doesNotMatch(dependency, /^(workspace:|file:|link:)/);
  }

  assertPublicPackage(manifest);
  assert.deepEqual(readTarEntry(tarball, "LICENSE"), await readFile(join(packageDirectory, "LICENSE")));

  for (const script of ["preinstall", "install", "postinstall"]) {
    assert.equal(
      manifest.scripts?.[script],
      undefined,
      `Unexpected installation script: ${script}`,
    );
  }

  const cli = readTarEntry(tarball, "dist/cli.js").toString("utf8");

  assert.match(
    cli,
    /^#!\/usr\/bin\/env node\r?\n/,
    "Missing executable shebang.",
  );

  const asset = readTarEntry(tarball, templateAsset);

  const builtAsset = await readFile(join(packageDirectory, templateAsset));

  assert.deepEqual(
    asset,
    builtAsset,
    "Packed template differs from the build.",
  );

  const template = JSON.parse(asset.toString("utf8"));

  assert.equal(template.id, "react-ts");

  assert.ok(template.files.length > 0, "Empty template manifest.");

  const paths = template.files.map((file) => file.path);

  assert.equal(new Set(paths).size, paths.length, "Duplicate template paths.");

  for (const required of [
    "package.json",
    "index.html",
    "LICENSE",
    ".gitignore",
    ".env.example",
    "src/core/routes/HomePage.tsx",
    "tests/App.test.tsx",
    "tests/Example.test.tsx",
  ]) {
    assert.ok(paths.includes(required), `Missing template file: ${required}`);
  }

  const bundledLicense = template.files.find((file) => file.path === "LICENSE");
  assert.deepEqual(Buffer.from(bundledLicense.content, "base64"),
    await readFile(join(workspace, "templates/react-ts/LICENSE")));

  for (const file of template.files) {
    const segments = file.path.split("/");

    assert.ok(
      segments.every(
        (segment) =>
          /^[A-Za-z0-9._-]+$/.test(segment) && !segment.endsWith("."),
      ),
      `Unsafe template path: ${file.path}`,
    );

    assert.ok(
      !segments.some((segment) =>
        ["node_modules", "dist", ".git", "coverage", ".pnpm-store", ".npmrc"].includes(
          segment.toLowerCase(),
        ),
      ),
      `Forbidden template path: ${file.path}`,
    );

    const fileName = segments.at(-1);

    if (/^\.env(?:\.|$)/i.test(fileName)) {
      assert.equal(
        fileName,
        ".env.example",
        `Unexpected environment file: ${file.path}`,
      );
    }

    const content = Buffer.from(file.content, "base64");

    assert.equal(content.toString("base64"), file.content);

  }

  console.log("PASS: package contents");
  console.log("PASS: package metadata");
  console.log("PASS: binary entrypoint");
  console.log("PASS: bundled template");

  return template;
}

async function verifyGeneratedProject(
  consumer,
  template,
  name,
  includeExample,
) {
  runPnpm(
    [
      "exec",
      binaryName,
      name,
      includeExample ? "--example" : "--no-example",
      "--no-git",
      "--no-install",
    ],
    consumer,
  );

  const directory = join(consumer, name);

  const expectedTemplateFiles = template.files.filter(
    (file) =>
      includeExample ||
      (!file.path.startsWith("src/features/exemplo/") &&
        file.path !== "tests/Example.test.tsx"),
  );

  assert.deepEqual(
    await listFiles(directory),
    expectedTemplateFiles.map((file) => file.path).sort(),
  );

  const packageJson = await readJson(join(directory, "package.json"));

  assert.equal(packageJson.name, name);
  assert.equal(packageJson.license, distributionLicense);
  await assertMissing(join(directory, ".npmrc"));

  const originalPackage = JSON.parse(
    Buffer.from(
      template.files.find((file) => file.path === "package.json").content,
      "base64",
    ).toString("utf8"),
  );

  assert.deepEqual(packageJson, {
    ...originalPackage,
    name,
  });

  const html = await readFile(join(directory, "index.html"), "utf8");

  assert.ok(html.includes(`<title>${name}</title>`));

  const layout = await readFile(
    join(directory, "src/core/layouts/RootLayout.tsx"),
    "utf8",
  );

  assert.ok(layout.includes(name));

  const routes = await readFile(
    join(directory, "src/core/routes/AppRoutes.tsx"),
    "utf8",
  );

  if (includeExample) {
    assert.match(routes, /<ExemploPage \/>/);
  } else {
    assert.match(routes, /<HomePage \/>/);
    assert.doesNotMatch(routes, /ExemploPage/);

    await assertMissing(join(directory, "src/features/exemplo"));

    await assertMissing(join(directory, "tests/Example.test.tsx"));
  }

  const customizedPaths = new Set([
    "package.json",
    "index.html",
    "src/core/layouts/RootLayout.tsx",
    ...(!includeExample ? ["src/core/routes/AppRoutes.tsx"] : []),
  ]);

  for (const file of expectedTemplateFiles) {
    if (customizedPaths.has(file.path)) {
      continue;
    }

    assert.deepEqual(
      await readFile(join(directory, file.path)),
      Buffer.from(file.content, "base64"),
      `Generated file differs: ${file.path}`,
    );
  }

  await assertMissing(join(directory, ".git"));

  await assertMissing(join(directory, "node_modules"));

  await assertMissing(join(directory, "pnpm-lock.yaml"));

  console.log(`PASS: generated ${name}`);
}

async function verifyCliPackage() {
  const args = process.argv.slice(2);

  assert.ok(
    args.length === 0 ||
      (args.length === 2 && args[0] === "--pack-destination" && args[1]),
    "Usage: pnpm verify:cli-package " + "[--pack-destination <directory>]",
  );

  const temporaryRoot = await realpath(tmpdir());

  const consumer = await mkdtemp(
    join(temporaryRoot, "frontend-toolkit-cli-consumer-"),
  );

  try {
    const destination = args[1]
      ? resolve(args[1])
      : await mkdtemp(join(temporaryRoot, "frontend-toolkit-cli-pack-"));

    await mkdir(destination, {
      recursive: true,
    });

    const source = await readJson(join(packageDirectory, "package.json"));

    assert.equal(source.name, packageName);

    const tarballName = `starbiel-create-frontend-toolkit-${source.version}.tgz`;

    const tarball = join(destination, tarballName);

    await assertMissing(tarball);

    console.log(`Packing ${source.name}@${source.version}`);

    runPnpm(["pack", "--pack-destination", destination], packageDirectory);

    await access(tarball);

    const template = await inspectTarball(tarball, source);

    const originalBytes = await readFile(tarball);

    await copyFile(tarball, join(consumer, tarballName));

    await writeFile(
      join(consumer, "package.json"),
      JSON.stringify(
        {
          name: "cli-package-consumer",
          version: "0.0.0",
          private: true,
          dependencies: {
            [packageName]: `file:./${tarballName}`,
          },
        },
        null,
        2,
      ) + "\n",
    );

    runPnpm(
      [
        "install",
        "--no-frozen-lockfile",
        "--ignore-scripts",
        "--prefer-offline",
      ],
      consumer,
    );

    const installedDirectory = join(
      consumer,
      "node_modules",
      ...packageName.split("/"),
    );

    const installedManifest = await readJson(
      join(installedDirectory, "package.json"),
    );

    assert.equal(installedManifest.name, source.name);

    assert.equal(installedManifest.version, source.version);

    assert.deepEqual(
      await readFile(join(installedDirectory, templateAsset)),
      readTarEntry(tarball, templateAsset),
    );

    const installedBin = join(
      consumer,
      "node_modules",
      ".bin",
      process.platform === "win32" ? `${binaryName}.cmd` : binaryName,
    );

    await access(installedBin);

    console.log("PASS: isolated package installation");

    runPnpm(["exec", binaryName, "--help"], consumer);

    console.log("PASS: installed binary execution");

    await verifyGeneratedProject(consumer, template, "app-with-example", true);

    await verifyGeneratedProject(
      consumer,
      template,
      "app-without-example",
      false,
    );

    const verifiedBytes = await readFile(tarball);

    assert.deepEqual(
      verifiedBytes,
      originalBytes,
      "Tarball changed during verification.",
    );

    const integrity = `sha512-${createHash("sha512")
      .update(verifiedBytes)
      .digest("base64")}`;

    console.log("");
    console.log("CLI package verified successfully.");
    console.log(`Tarball: ${tarball}`);
    console.log(`Size: ${verifiedBytes.length} bytes`);
    console.log(`Integrity: ${integrity}`);
  } finally {
    await rm(consumer, {
      recursive: true,
      force: true,
    });
  }
}

await verifyCliPackage();
