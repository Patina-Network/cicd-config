import { type Document, isMap, isScalar, type Scalar, visit } from "yaml";

import type { Violation } from "./types";
import type { YamlFile } from "./yaml";

type SetupCall = {
  uses: Scalar;
  scriptsDir?: Scalar;
};

const SETUP_ACTION = /^tahminator\/pipeline\/actions\/setup@/i;
const SCRIPTS_DIR_INPUT = "GITHUB_SCRIPTS_DIR";
// The prefix allows workflows that check a repository out into a subdirectory.
const SCRIPTS_DIR = /^(?:.+\/)?\.ci\/scripts\/?$/;

export function validateSetupCalls(yamlFiles: YamlFile[]): Violation[] {
  return yamlFiles.flatMap(validateFile);
}

function validateFile({ file, document, lineAt }: YamlFile): Violation[] {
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
