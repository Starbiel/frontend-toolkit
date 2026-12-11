import { fileURLToPath } from "node:url";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

export default defineConfig(({ command, mode }) => ({
  plugins: [react(), tailwindcss()],
  resolve: {
    dedupe: ["react", "react-dom"],
    alias: command === "serve" && mode !== "test" ? Object.fromEntries(
      ["ui", "crud", "forms"].map((area) => [
        `@starbiel/frontend-core/${area}`,
        fileURLToPath(new URL(`../../packages/frontend-core/src/${area}/index.ts`, import.meta.url)),
      ]),
    ) : {},
  },
  test: { environment: "jsdom", globals: true },
}));
