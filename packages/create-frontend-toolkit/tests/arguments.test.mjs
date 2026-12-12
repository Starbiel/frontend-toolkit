import assert from "node:assert/strict";
import test from "node:test";

import { validateProjectName } from "../dist/utils/validation.js";
import { parseArguments } from "../dist/utils/parse-args.js";

test("accepts valid project names", () => {
  const names = ["my-app", "frontend", "app123", "my-app-2", "a".repeat(100)];

  for (const name of names) {
    assert.equal(
      validateProjectName(name),
      undefined,
      `Expected "${name}" to be valid`,
    );
  }
});

test("rejects invalid project names", () => {
  const names = [
    "",
    " ",
    "MyApp",
    "my_app",
    "my app",
    "../app",
    "app/",
    "-app",
    "app-",
    "app--test",
    "con",
    "nul",
    "aux",
    "com1",
    "lpt1",
    "a".repeat(101),
  ];

  for (const name of names) {
    assert.equal(
      typeof validateProjectName(name),
      "string",
      `Expected "${name}" to be invalid`,
    );
  }
});

test("uses interactive mode when no arguments are provided", () => {
  assert.deepEqual(parseArguments([]), { mode: "interactive" });
});

test("recognizes help flags", () => {
  for (const flag of ["--help", "-h"]) {
    assert.deepEqual(parseArguments([flag]), { mode: "help" });
  }
});

test("applies the default project options", () => {
  assert.deepEqual(parseArguments(["my-app"]), {
    mode: "non-interactive",
    options: {
      name: "my-app",
      template: "react-ts",
      includeExample: true,
      initializeGit: true,
      installDependencies: false,
    },
  });
});

test("parses explicit project options", () => {
  assert.deepEqual(
    parseArguments([
      "my-app",
      "--template",
      "react-ts",
      "--no-example",
      "--no-git",
      "--install",
    ]),
    {
      mode: "non-interactive",
      options: {
        name: "my-app",
        template: "react-ts",
        includeExample: false,
        initializeGit: false,
        installDependencies: true,
      },
    },
  );
});

test("recognizes the short template flag", () => {
  const result = parseArguments(["my-app", "-t", "react-ts"]);

  assert.equal(result.options.template, "react-ts");
});

test("rejects unknown templates", () => {
  for (const template of ["angular", "constructor", "toString", "__proto__"]) {
    assert.throws(
      () => parseArguments(["my-app", "--template", template]),
      /Unknown template/,
    );
  }
});

test("rejects conflicting flags", () => {
  const conflicts = [
    ["--example", "--no-example"],
    ["--git", "--no-git"],
    ["--install", "--no-install"],
  ];

  for (const flags of conflicts) {
    assert.throws(() => parseArguments(["my-app", ...flags]), /Cannot use/);
  }
});

test("rejects invalid positional arguments", () => {
  assert.throws(
    () => parseArguments(["first", "second"]),
    /Provide exactly one project name/,
  );

  assert.throws(
    () => parseArguments(["--install"]),
    /Provide exactly one project name/,
  );

  assert.throws(() => parseArguments(["../outside"]), /Use lowercase letters/);
});

test("rejects unknown flags", () => {
  assert.throws(() => parseArguments(["my-app", "--unknown"]));
});
