import path from "node:path";

import type { Violation } from "./types";

const TYPESCRIPT_EXTENSIONS = new Set([".ts", ".cts", ".mts", ".tsx"]);
const OTHER_SCRIPT_EXTENSIONS = new Set([
  ".js",
  ".cjs",
  ".mjs",
  ".jsx",
  ".sh",
  ".bash",
  ".zsh",
  ".py",
  ".rb",
  ".pl",
]);

/** CI/CD scripts must be TypeScript files in `.ci/`. */
export function validateScripts(files: string[]): Violation[] {
  return files.flatMap((file) => {
    const extension = path.extname(file).toLowerCase();

    if (OTHER_SCRIPT_EXTENSIONS.has(extension)) {
      return [{ file, message: "CI/CD scripts must be written in TypeScript and live in .ci/" }];
    }

    if (TYPESCRIPT_EXTENSIONS.has(extension) && file.startsWith(".github/")) {
      return [{ file, message: "CI/CD scripts must live in .ci/, not .github/" }];
    }

    return [];
  });
}
