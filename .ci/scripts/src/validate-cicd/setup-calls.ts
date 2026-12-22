import path from "node:path";
import { isMap, isScalar, LineCounter, parseDocument, visit } from "yaml";

import type { Violation } from "./types";

const SETUP_ACTION = /^tahminator\/pipeline\/actions\/setup@/i;
const SCRIPTS_DIR_INPUT = "GITHUB_SCRIPTS_DIR";
// The prefix allows workflows that check a repository out into a subdirectory.
const SCRIPTS_DIR = /^(?:.+\/)?\.ci\/scripts\/?$/;

/** Every pipeline setup call in a workflow or composite action must point at `.ci/scripts`. */
export async function validateSetupCalls(
  repositoryDir: string,
  files: string[],
): Promise<Violation[]> {
  const yamlFiles = files.filter((file) => /^\.github\/.*\.ya?ml$/i.test(file));

  const violations = await Promise.all(
    yamlFiles.map(async (file) =>
      validateFile(file, await Bun.file(path.join(repositoryDir, file)).text()),
    ),
  );

  return violations.flat();
}

function validateFile(file: string, content: string): Violation[] {
  const lineCounter = new LineCounter();
  const document = parseDocument(content, { lineCounter, prettyErrors: false });

  if (document.errors.length) {
    return document.errors.map(({ message, pos }) => ({
      file,
      line: lineCounter.linePos(pos[0]).line,
      message,
    }));
  }

  const violations: Violation[] = [];

  visit(document, {
    Map(_, step) {
      const uses = step.get("uses", true);
      if (!isScalar(uses) || !SETUP_ACTION.test(String(uses.value))) {
        return;
      }

      const inputs = step.get("with", true);
      const scriptsDir = isMap(inputs) ? inputs.get(SCRIPTS_DIR_INPUT, true) : undefined;
      if (isScalar(scriptsDir) && SCRIPTS_DIR.test(String(scriptsDir.value))) {
        return;
      }

      const offset = (isScalar(scriptsDir) ? scriptsDir : uses).range?.[0] ?? 0;
      const problem = isScalar(scriptsDir) ? `is "${String(scriptsDir.value)}"` : "is missing";
      violations.push({
        file,
        line: lineCounter.linePos(offset).line,
        message: `${SCRIPTS_DIR_INPUT} ${problem}. Set it to ./.ci/scripts on tahminator/pipeline/actions/setup.`,
      });
    },
  });

  return violations;
}
