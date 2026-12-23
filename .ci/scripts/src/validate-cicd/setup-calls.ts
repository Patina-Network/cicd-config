import path from "node:path";
import {
  type Document,
  isMap,
  isScalar,
  LineCounter,
  parseDocument,
  type Scalar,
  visit,
} from "yaml";

import type { Violation } from "./types";

type SetupCall = {
  uses: Scalar;
  scriptsDir?: Scalar;
};

const SETUP_ACTION = /^tahminator\/pipeline\/actions\/setup@/i;
const SCRIPTS_DIR_INPUT = "GITHUB_SCRIPTS_DIR";
// The prefix allows workflows that check a repository out into a subdirectory.
const SCRIPTS_DIR = /^(?:.+\/)?\.ci\/scripts\/?$/;

export async function validateSetupCalls(
  repositoryDir: string,
  files: string[],
): Promise<Violation[]> {
  const yamlFiles = files.filter((file) => /^\.github\/.*\.ya?ml$/i.test(file));

  const violations = await Promise.all(
    yamlFiles.map(async (file) => {
      const content = await Bun.file(path.join(repositoryDir, file)).text();
      return validateFile(file, content);
    }),
  );

  return violations.flat();
}

function validateFile(file: string, content: string): Violation[] {
  const lineCounter = new LineCounter();
  const lineAt = (offset = 0) => lineCounter.linePos(offset).line;
  const document = parseDocument(content, { lineCounter, prettyErrors: false });

  if (document.errors.length) {
    return document.errors.map(({ message, pos }) => ({ file, line: lineAt(pos[0]), message }));
  }

  return findSetupCalls(document)
    .filter((call) => !hasValidScriptsDir(call))
    .map((call) => ({
      file,
      line: lineAt((call.scriptsDir ?? call.uses).range?.[0]),
      message: describeProblem(call),
    }));
}

function findSetupCalls(document: Document.Parsed): SetupCall[] {
  const calls: SetupCall[] = [];

  visit(document, {
    Map(_, step) {
      const uses = step.get("uses", true);
      if (!isScalar(uses) || !SETUP_ACTION.test(String(uses.value))) {
        return;
      }

      const inputs = step.get("with", true);
      const scriptsDir = isMap(inputs) ? inputs.get(SCRIPTS_DIR_INPUT, true) : undefined;

      calls.push({ uses, scriptsDir: isScalar(scriptsDir) ? scriptsDir : undefined });
    },
  });

  return calls;
}

function hasValidScriptsDir({ scriptsDir }: SetupCall) {
  return scriptsDir !== undefined && SCRIPTS_DIR.test(String(scriptsDir.value));
}

function describeProblem({ scriptsDir }: SetupCall) {
  const problem = scriptsDir ? `is "${String(scriptsDir.value)}"` : "is missing";

  return `${SCRIPTS_DIR_INPUT} ${problem}. Set it to ./.ci/scripts on tahminator/pipeline/actions/setup.`;
}
