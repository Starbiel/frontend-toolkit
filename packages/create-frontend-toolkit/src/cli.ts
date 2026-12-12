#!/usr/bin/env node

import * as p from "@clack/prompts";

import { projectPrompt } from "./prompts/project.prompt.js";
import { createCommand } from "./commands/create.command.js";
import { parseArguments } from "./utils/parse-args.js";

function showHelp(): void {
  console.log(`
Create Frontend Toolkit

Usage:
  create-frontend-toolkit [project-name] [options]

Options:
  -t, --template <name>   Project template
  --example              Include example feature
  --no-example           Remove example feature
  --git                  Initialize Git repository
  --no-git               Skip Git initialization
  --install              Install dependencies
  --no-install           Skip dependency installation
  -h, --help             Display help

Examples:
  create-frontend-toolkit
  create-frontend-toolkit my-app
  create-frontend-toolkit my-app --no-example --install
`);
}

async function main(): Promise<void> {
  const parsed = parseArguments(process.argv.slice(2));

  if (parsed.mode === "help") {
    showHelp();
    return;
  }

  if (parsed.mode === "non-interactive") {
    await createCommand(parsed.options);
    return;
  }

  if (!process.stdin.isTTY || !process.stdout.isTTY) {
    throw new Error(
      "Provide project arguments in a non-interactive environment.",
    );
  }

  p.intro("Create Frontend Toolkit");

  const options = await projectPrompt();

  if (!options) {
    p.cancel("Operation cancelled.");
    process.exitCode = 130;
    return;
  }

  await createCommand(options);
}

main().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : String(error);

  p.log.error(message);

  process.exitCode = 1;
});
