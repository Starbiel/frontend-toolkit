import assert from "node:assert/strict";
import test from "node:test";

import { spawnSync } from "node:child_process";

import { mkdir, readFile, writeFile, readdir } from "node:fs/promises";

import { delimiter, join } from "node:path";

import { fileURLToPath } from "node:url";

import { createTempDirectory, exists } from "./helpers.mjs";

const cliPath = fileURLToPath(new URL("../dist/cli.js", import.meta.url));

async function createFakePnpm(cwd, exitCode = 0) {
  const binDirectory = join(cwd, "fake-bin");

  await mkdir(binDirectory);

  if (process.platform === "win32") {
    await writeFile(
      join(binDirectory, "pnpm.cmd"),
      [
        "@echo off",
        ">install-args.txt echo %*",
        `exit /b ${exitCode}`,
        "",
      ].join("\r\n"),
    );
  } else {
    await writeFile(
      join(binDirectory, "pnpm"),
      [
        "#!/bin/sh",
        'printf "%s\\n" "$*" > install-args.txt',
        `exit ${exitCode}`,
        "",
      ].join("\n"),
      { mode: 0o755 },
    );
  }

  return binDirectory;
}

function runCli(args, cwd, binDirectory) {
  const env = Object.fromEntries(
    Object.entries(process.env).filter(
      ([key]) => !key.toUpperCase().startsWith("GIT_"),
    ),
  );

  env.GIT_CONFIG_NOSYSTEM = "1";
  env.GIT_CONFIG_GLOBAL = join(cwd, "empty-gitconfig");

  if (binDirectory) {
    const pathKeys = Object.keys(env).filter(
      (key) => key.toUpperCase() === "PATH",
    );

    const currentPath = env[pathKeys[0]] ?? "";

    for (const key of pathKeys) {
      delete env[key];
    }

    env.PATH = [binDirectory, currentPath].join(delimiter);
  }

  const result = spawnSync(process.execPath, [cliPath, ...args], {
    cwd,
    env,
    encoding: "utf8",
    timeout: 30_000,
  });

  if (result.error) {
    throw result.error;
  }

  return {
    ...result,
    output: result.stdout + result.stderr,
  };
}

test("displays help without creating files", async (t) => {
  const cwd = await createTempDirectory(t);

  const result = runCli(["--help"], cwd);

  assert.equal(result.status, 0);
  assert.match(result.output, /Usage:/);
  assert.match(result.output, /--template/);

  assert.deepEqual(await readdir(cwd), []);
});

test("requires project arguments in non-interactive environments", async (t) => {
  const cwd = await createTempDirectory(t);

  const result = runCli([], cwd);

  assert.equal(result.status, 1);

  assert.match(result.output, /Provide project arguments/);
});

test("generates a customized project with the example", async (t) => {
  const cwd = await createTempDirectory(t);

  const result = runCli(
    ["my-app", "--example", "--no-git", "--no-install"],
    cwd,
  );

  assert.equal(result.status, 0, result.output);

  const directory = join(cwd, "my-app");

  const packageJson = JSON.parse(
    await readFile(join(directory, "package.json"), "utf8"),
  );

  assert.equal(packageJson.name, "my-app");

  assert.equal(await exists(join(directory, "src/features/exemplo")), true);

  assert.equal(await exists(join(directory, ".git")), false);

  assert.equal(await exists(join(directory, "node_modules")), false);

  assert.equal(await exists(join(directory, ".npmrc")), false);
  assert.equal(packageJson.license, "MIT");
  assert.match(await readFile(join(directory, "LICENSE"), "utf8"), /^MIT License/);
});

test("generates a customized project without the example", async (t) => {
  const cwd = await createTempDirectory(t);

  const result = runCli(
    ["my-app", "--no-example", "--no-git", "--no-install"],
    cwd,
  );

  assert.equal(result.status, 0, result.output);

  const directory = join(cwd, "my-app");

  assert.equal(await exists(join(directory, "src/features/exemplo")), false);

  assert.equal(await exists(join(directory, "tests/Example.test.tsx")), false);

  const routes = await readFile(
    join(directory, "src/core/routes/AppRoutes.tsx"),
    "utf8",
  );

  assert.match(routes, /<HomePage \/>/);

  assert.doesNotMatch(routes, /ExemploPage/);
});

test("initializes a Git repository when requested", async (t) => {
  const cwd = await createTempDirectory(t);

  const result = runCli(["my-app", "--git", "--no-install"], cwd);

  assert.equal(result.status, 0, result.output);

  assert.equal(await exists(join(cwd, "my-app/.git/HEAD")), true);
});

test("runs dependency installation in the generated project", async (t) => {
  const cwd = await createTempDirectory(t);

  const binDirectory = await createFakePnpm(cwd);

  const result = runCli(["my-app", "--no-git", "--install"], cwd, binDirectory);

  assert.equal(result.status, 0, result.output);

  const argumentsReceived = await readFile(
    join(cwd, "my-app/install-args.txt"),
    "utf8",
  );

  assert.equal(argumentsReceived.trim(), "install --no-frozen-lockfile");
});

test("does not run PNPM when installation is disabled", async (t) => {
  const cwd = await createTempDirectory(t);

  const binDirectory = await createFakePnpm(cwd, 7);

  const result = runCli(
    ["my-app", "--no-git", "--no-install"],
    cwd,
    binDirectory,
  );

  assert.equal(result.status, 0, result.output);

  assert.equal(await exists(join(cwd, "my-app/install-args.txt")), false);
});

test("preserves generated files when installation fails", async (t) => {
  const cwd = await createTempDirectory(t);

  const binDirectory = await createFakePnpm(cwd, 7);

  const result = runCli(["my-app", "--no-git", "--install"], cwd, binDirectory);

  assert.equal(result.status, 1);

  assert.match(result.output, /Post-creation setup failed/);

  assert.match(result.output, /exit code 7/);

  assert.equal(await exists(join(cwd, "my-app/package.json")), true);

  assert.equal(await exists(join(cwd, "my-app/src")), true);

  assert.equal(await exists(join(cwd, "my-app/install-args.txt")), true);
});

test("blocks installation inside parent PNPM workspaces", async (t) => {
  const cwd = await createTempDirectory(t);

  const binDirectory = await createFakePnpm(cwd);

  await writeFile(join(cwd, "pnpm-workspace.yaml"), 'packages: ["*"]\n');

  const result = runCli(["my-app", "--no-git", "--install"], cwd, binDirectory);

  assert.equal(result.status, 1);

  assert.match(result.output, /Parent PNPM workspace detected/);

  assert.equal(await exists(join(cwd, "my-app/package.json")), true);

  assert.equal(await exists(join(cwd, "my-app/install-args.txt")), false);
});

test("rejects existing projects with a non-zero exit code", async (t) => {
  const cwd = await createTempDirectory(t);

  const args = ["my-app", "--no-git", "--no-install"];

  const first = runCli(args, cwd);

  assert.equal(first.status, 0, first.output);

  const second = runCli(args, cwd);

  assert.equal(second.status, 1);

  assert.match(second.output, /Destination already exists/);
});

test("rejects invalid arguments without generating a project", async (t) => {
  const cwd = await createTempDirectory(t);

  const result = runCli(["my-app", "--template", "angular"], cwd);

  assert.equal(result.status, 1);

  assert.match(result.output, /Unknown template/);

  assert.deepEqual(await readdir(cwd), []);
});
