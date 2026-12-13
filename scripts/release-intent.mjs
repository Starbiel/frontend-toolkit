import { shouldIncludeFile, templates } from "../packages/create-frontend-toolkit/scripts/template-files.mjs";
import { cli, core } from "./release-policy.mjs";

export function requiredReleaseNames(changes) {
  const names = new Set();
  for (const { path } of changes) {
    for (const pkg of [cli, core]) {
      const relative = path.slice(pkg.directory.length + 1);
      if (path.startsWith(`${pkg.directory}/`) &&
        (relative.startsWith("src/") || ["LICENSE", "README.md", "package.json"].includes(relative))) {
        names.add(pkg.name);
      }
    }
    for (const template of templates) {
      const prefix = `templates/${template}/`;
      if (path.startsWith(prefix) && shouldIncludeFile(path.slice(prefix.length))) names.add(cli.name);
    }
  }
  return [...names];
}
