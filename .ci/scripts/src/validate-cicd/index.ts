import { $ } from "bun";
import yargs from "yargs";
import { hideBin } from "yargs/helpers";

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

  if (!violations.length) {
    console.log("CI/CD is valid");
    return true;
  }

  console.error(`Found ${violations.length} CI/CD violation(s):\n`);
  for (const { file, line, message } of violations) {
    console.error(`${line ? `${file}:${line}` : file}: ${message}`);
  }

  return false;
}

main()
  .then((valid) => {
    process.exit(valid ? 0 : 1);
  })
  .catch((e) => {
    console.error(e);
    process.exit(1);
  });
