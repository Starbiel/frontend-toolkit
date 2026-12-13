import assert from "node:assert/strict";
import test from "node:test";

import { spawnSync } from "node:child_process";

import { copyFile, mkdir, readFile, writeFile } from "node:fs/promises";

import { join } from "node:path";

import { createTempDirectory } from "./helpers.mjs";

function execute(command, args, cwd) {
  const env = Object.fromEntries(
    Object.entries(process.env).filter(
      ([key]) => !key.toUpperCase().startsWith("GIT_"),
    ),
  );

  const result = spawnSync(command, args, {
    cwd,
    encoding: "utf8",
    env,
  });

  if (result.error) {
    throw result.error;
  }

  return result;
}

async function createFixture(t) {
  const root = await createTempDirectory(t);

  const template = join(root, "templates/react-ts");

  const scripts = join(root, "packages/create-frontend-toolkit/scripts");

  await mkdir(template, { recursive: true });
  await mkdir(scripts, { recursive: true });

  const script = join(scripts, "prepare-templates.mjs");

  await copyFile(
    new URL("../scripts/prepare-templates.mjs", import.meta.url),
    script,
  );
  await copyFile(
    new URL("../scripts/template-files.mjs", import.meta.url),
    join(scripts, "template-files.mjs"),
  );

  const init = execute("git", ["init", "-q"], root);

  assert.equal(init.status, 0, init.stderr);

  return {
    root,
    template,
    script,
    output: join(
      root,
      "packages/create-frontend-toolkit/dist/assets/templates/react-ts.json",
    ),
  };
}

test("packages tracked files and excludes local artifacts", async (t) => {
  const fixture = await createFixture(t);

  const { template, root, script, output } = fixture;

  await mkdir(join(template, "node_modules"));
  await mkdir(join(template, "dist"));

  const files = {
    "package.json": '{"name":"fixture"}',
    ".gitignore": "node_modules/\n.env\n",
    ".npmrc": "registry=https://registry.npmjs.org\n",
    ".env.example": "VITE_API_URL=/api\n",
    ".env": "TEST_VALUE=not-a-real-secret",
    ".env.local": "TEST_VALUE=local",
    "node_modules/file.js": "excluded",
    "dist/file.js": "excluded",
    "cache.tsbuildinfo": "excluded",
  };

  for (const [path, content] of Object.entries(files)) {
    await writeFile(join(template, path), content);
  }

  const binary = Buffer.from([0, 255, 128, 10]);

  await writeFile(join(template, "image.bin"), binary);

  const staged = execute(
    "git",
    ["add", "-f", "--", "templates/react-ts"],
    root,
  );

  assert.equal(staged.status, 0, staged.stderr);

  await writeFile(join(template, "untracked.txt"), "not tracked");

  const result = execute(process.execPath, [script], root);

  assert.equal(result.status, 0, result.stderr);

  const manifest = JSON.parse(await readFile(output, "utf8"));

  const paths = manifest.files.map((file) => file.path).sort();

  assert.deepEqual(paths, [
    ".env.example",
    ".gitignore",
    "image.bin",
    "package.json",
  ]);

  const image = manifest.files.find((file) => file.path === "image.bin");

  assert.deepEqual(Buffer.from(image.content, "base64"), binary);
});

test("omits tracked npm configuration, including credentials and nested files", async (t) => {
  const fixture = await createFixture(t);
  await mkdir(join(fixture.template, "src"));
  await writeFile(join(fixture.template, "package.json"), '{"name":"fixture"}');
  await writeFile(join(fixture.template, ".npmrc"), "//registry.npmjs.org/:_authToken=FAKE_TEST_TOKEN\n");
  await writeFile(join(fixture.template, "src/.NPMRC"), "registry=https://example.invalid\n");

  const staged = execute(
    "git",
    ["add", "--", "templates/react-ts"],
    fixture.root,
  );

  assert.equal(staged.status, 0, staged.stderr);

  const result = execute(process.execPath, [fixture.script], fixture.root);

  assert.equal(result.status, 0, result.stderr);
  const bundled = JSON.parse(await readFile(fixture.output, "utf8"));
  assert.deepEqual(bundled.files.map(({ path }) => path), ["package.json"]);
});
