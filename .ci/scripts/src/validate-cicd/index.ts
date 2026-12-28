import { $ } from "bun";
import yargs from "yargs";
import { hideBin } from "yargs/helpers";

import type { Violation } from "./types";

import { validateRunners } from "./runners";
import { validateScripts } from "./scripts";
import { validateSetupCalls } from "./setup-calls";
import { loadYamlFiles, validateYamlSyntax } from "./yaml";

const { repositoryDir } = await yargs(hideBin(process.argv))
  .option("repositoryDir", {
    type: "string",
    describe: "Path to the checked-out repository to validate",
    demandOption: true,
  })
  .strict()
  .parse();

async function main() {
  const files = await listCicdFiles();
  const yamlFiles = await loadYamlFiles(repositoryDir, files);
  const parsedYamlFiles = yamlFiles.filter(({ document }) => !document.errors.length);

  const violations = [
    ...validateScripts(files),
    ...validateYamlSyntax(yamlFiles),
    ...validateSetupCalls(parsedYamlFiles),
    ...validateRunners(parsedYamlFiles),
  ];

  if (!violations.length) {
    console.log("CI/CD is valid");
    return true;
  }

  printViolations(violations);
  return false;
}

async function listCicdFiles() {
  const output = await $`git -C ${repositoryDir} ls-files -z -- .github .ci`.text();

  return output.split("\0").filter(Boolean);
}

function printViolations(violations: Violation[]) {
  console.error(`Found ${violations.length} CI/CD violation(s):\n`);

  for (const { file, line, message } of violations) {
    const location = line ? `${file}:${line}` : file;
    console.error(`${location}: ${message}`);
  }
}

main()
  .then((valid) => {
    process.exit(valid ? 0 : 1);
  })
  .catch((e) => {
    console.error(e);
    process.exit(1);
  });
