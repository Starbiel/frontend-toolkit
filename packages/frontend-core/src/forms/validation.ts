import type { ZodError } from "zod";

export function extractFieldErrors(error: ZodError): Record<string, string> {
  const errors = new Map<string, string>();

  for (const { path, message } of error.issues) {
    if (!path.length) continue;
    const root = String(path[0]);
    const fullPath = path.map(String).join(".");
    if (!errors.has(root)) errors.set(root, message);
    if (!errors.has(fullPath)) errors.set(fullPath, message);
  }

  return Object.fromEntries(errors);
}
