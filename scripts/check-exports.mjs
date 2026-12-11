import assert from "node:assert/strict";
import { access, readFile } from "node:fs/promises";

const core = new URL("../packages/frontend-core/", import.meta.url);
const manifest = JSON.parse(await readFile(new URL("package.json", core), "utf8"));

assert.deepEqual(Object.keys(manifest.exports).sort(), ["./crud", "./forms", "./ui"]);

for (const area of ["ui", "forms", "crud"]) {
  const entry = manifest.exports[`./${area}`];
  assert.equal(entry.types, `./dist/${area}/index.d.ts`);
  assert.equal(entry.import, `./dist/${area}/index.js`);
  await access(new URL(entry.types, core));
  await import(new URL(entry.import, core));
}

console.log("The three public ESM entries and declarations resolve.");
