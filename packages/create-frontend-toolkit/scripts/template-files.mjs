export const templates = ["react-ts"];

const excludedDirectories = new Set([
  "node_modules",
  "dist",
  "coverage",
  ".git",
  ".pnpm-store",
  ".superpowers",
]);

export function shouldIncludeFile(relativePath) {
  const segments = relativePath.toLowerCase().split("/");
  const fileName = segments.at(-1);

  if (segments.some((segment) => excludedDirectories.has(segment))) return false;
  if (segments.includes(".npmrc")) return false;
  if (relativePath.split("/").at(-1) === ".env.example") return true;
  if (fileName === ".env" || fileName.startsWith(".env.")) return false;
  return !fileName.endsWith(".tsbuildinfo") && !fileName.endsWith(".tgz");
}
