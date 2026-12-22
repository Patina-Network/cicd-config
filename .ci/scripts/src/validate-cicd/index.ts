import { $ } from "bun";
import yargs from "yargs";
import { hideBin } from "yargs/helpers";

import type { Violation } from "./types";

import { validateScripts } from "./scripts";
import { validateSetupCalls } from "./setup-calls";

const { repositoryDir } = await yargs(hideBin(process.argv))
  .option("repositoryDir", {
    type: "string",
    describe: "Path to the checked-out repository to validate",
    demandOption: true,
  })
  .strict()
  .parse();

async function main() {
  const trackedFiles = (await $`git -C ${repositoryDir} ls-files -z -- .github .ci`.text())
    .split("\0")
    .filter(Boolean);

  const violations = [
    ...validateScripts(trackedFiles),
    ...(await validateSetupCalls(repositoryDir, trackedFiles)),
  ];

  for (const violation of violations) {
    console.log(toAnnotation(violation));
  }

  if (violations.length) {
    throw new Error(`Found ${violations.length} CI/CD violation(s)`);
  }

  console.log("CI/CD is valid");
}

// https://github.com/actions/toolkit/blob/main/packages/core/src/command.ts
function toAnnotation({ file, line, message }: Violation) {
  const properties = `file=${escapeProperty(file)}${line ? `,line=${line}` : ""}`;
  // GitHub only uses the properties for annotations on the PR, the job log just shows the message.
  const location = line ? `${file}:${line}` : file;
  return `::error ${properties},title=Invalid CI/CD::${escapeData(`${location}: ${message}`)}`;
}

function escapeData(value: string) {
  return value.replaceAll("%", "%25").replaceAll("\r", "%0D").replaceAll("\n", "%0A");
}

function escapeProperty(value: string) {
  return escapeData(value).replaceAll(":", "%3A").replaceAll(",", "%2C");
}

main()
  .then(() => {
    process.exit(0);
  })
  .catch((e) => {
    console.error(e);
    process.exit(1);
  });
