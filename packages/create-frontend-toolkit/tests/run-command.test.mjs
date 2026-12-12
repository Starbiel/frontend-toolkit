import assert from "node:assert/strict";
import test from "node:test";

import { readFile, realpath } from "node:fs/promises";

import { join } from "node:path";

import { runCommand } from "../dist/utils/run-command.js";

import { createTempDirectory } from "./helpers.mjs";

test("resolves when a child process exits successfully", async (t) => {
  const cwd = await createTempDirectory(t);

  await runCommand(process.execPath, ["-e", "process.exit(0)"], cwd);
});

test("rejects when a child process exits with an error", async (t) => {
  const cwd = await createTempDirectory(t);

  await assert.rejects(
    runCommand(process.execPath, ["-e", "process.exit(7)"], cwd),
    /failed with exit code 7/,
  );
});

test("rejects when the executable does not exist", async (t) => {
  const cwd = await createTempDirectory(t);

  await assert.rejects(
    runCommand(join(cwd, "missing-executable"), [], cwd),
    /Failed to start/,
  );
});

test("runs the child process in the requested directory", async (t) => {
  const cwd = await createTempDirectory(t);

  await runCommand(
    process.execPath,
    [
      "-e",
      `
        require("node:fs").writeFileSync(
          "cwd.txt",
          process.cwd()
        );
      `,
    ],
    cwd,
  );

  const actual = await readFile(join(cwd, "cwd.txt"), "utf8");

  assert.equal(await realpath(actual), await realpath(cwd));
});
