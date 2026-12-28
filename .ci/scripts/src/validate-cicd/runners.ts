import { isMap, isNode, isScalar, isSeq, type Node, type YAMLMap } from "yaml";

import type { Violation } from "./types";
import type { YamlFile } from "./yaml";

const WORKFLOW_FILE = /^\.github\/workflows\/[^/]+\.ya?ml$/i;
const RUNNER_VARIABLE = /^\$\{\{\s*vars\.\w+\s*\}\}$/;
const MATRIX_REFERENCE = /^\$\{\{\s*matrix\.([\w-]+)\s*\}\}$/;
const MESSAGE =
  "runs-on must use an organization runner variable such as ${{ vars.UBUNTU_RUNNER }}, not a hardcoded runner label.";

export function validateRunners(yamlFiles: YamlFile[]): Violation[] {
  return yamlFiles.filter(({ file }) => WORKFLOW_FILE.test(file)).flatMap(validateWorkflow);
}

function validateWorkflow({ file, document, lineAt }: YamlFile): Violation[] {
  const jobs = document.get("jobs", true);
  if (!isMap(jobs)) {
    return [];
  }

  return jobs.items.flatMap(({ value: job }) => {
    // Jobs that call a reusable workflow have no runs-on.
    if (!isMap(job) || !job.has("runs-on")) {
      return [];
    }

    return findHardcodedRunners(job).map((node) => ({
      file,
      line: lineAt(node.range?.[0]),
      message: MESSAGE,
    }));
  });
}

function findHardcodedRunners(job: YAMLMap): Node[] {
  const runsOn = job.get("runs-on", true);
  if (!isScalar(runsOn)) {
    return isNode(runsOn) ? [runsOn] : [];
  }

  const value = String(runsOn.value);
  if (RUNNER_VARIABLE.test(value)) {
    return [];
  }

  const matrixKey = MATRIX_REFERENCE.exec(value)?.[1];
  const matrixValues = matrixKey ? findMatrixValues(job, matrixKey) : [];
  if (!matrixValues.length) {
    return [runsOn];
  }

  return matrixValues.filter(
    (node) => !isScalar(node) || !RUNNER_VARIABLE.test(String(node.value)),
  );
}

function findMatrixValues(job: YAMLMap, key: string): Node[] {
  const matrix = job.getIn(["strategy", "matrix"], true);
  if (!isMap(matrix)) {
    return [];
  }

  const values = matrix.get(key, true);
  const include = matrix.get("include", true);
  const includedValues = isSeq(include)
    ? include.items.flatMap((entry) =>
        isMap(entry) && entry.has(key) ? [entry.get(key, true)] : [],
      )
    : [];

  return [...(isSeq(values) ? values.items : [values]), ...includedValues].filter(isNode);
}
