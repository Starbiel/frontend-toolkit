import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";

export function runPnpm(args, cwd) {
  const cli = process.env.npm_execpath;
  assert(cli, "Execute este script por meio do comando pnpm correspondente.");
  const isScript = /\.[cm]?js$/i.test(cli);
  const result = spawnSync(isScript ? process.execPath : cli, isScript ? [cli, ...args] : args, {
    cwd,
    stdio: "inherit",
  });
  if (result.error) throw result.error;
  assert.equal(result.status, 0, `pnpm ${args.join(" ")} falhou.`);
}
