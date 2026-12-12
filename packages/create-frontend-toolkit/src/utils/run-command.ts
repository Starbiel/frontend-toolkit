import { spawn } from "node:child_process";

export function runCommand(
  command: string,
  args: string[],
  cwd: string,
  displayName = [command, ...args].join(" "),
): Promise<void> {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, {
      cwd,
      stdio: "inherit",
      shell: false,
    });

    child.once("error", (error) => {
      reject(
        new Error(`Failed to start "${displayName}": ${error.message}`, {
          cause: error,
        }),
      );
    });

    child.once("close", (code, signal) => {
      if (code === 0 && signal === null) {
        resolve();
        return;
      }

      if (signal !== null) {
        reject(
          new Error(`"${displayName}" was terminated by signal ${signal}.`),
        );

        return;
      }

      reject(new Error(`"${displayName}" failed with exit code ${code}.`));
    });
  });
}
