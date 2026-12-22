import { $ } from "bun";
import path from "node:path";
import yargs from "yargs";
import { hideBin } from "yargs/helpers";

const SCRIPT_EXTENSIONS = new Set([
  ".js",
  ".cjs",
  ".mjs",
  ".jsx",
  ".ts",
  ".cts",
  ".mts",
  ".tsx",
  ".sh",
  ".bash",
  ".zsh",
  ".py",
  ".rb",
  ".pl",
]);

const { repositoryDir } = await yargs(hideBin(process.argv))
  .option("repositoryDir", {
    type: "string",
    describe: "Path to the checked-out repository to validate",
    demandOption: true,
  })
  .strict()
  .parse();

async function main() {
  const trackedFiles = await $`git -C ${repositoryDir} ls-files -z -- .github`.text();
  const misplacedScripts = trackedFiles
    .split("\0")
    .filter((file) => SCRIPT_EXTENSIONS.has(path.extname(file).toLowerCase()));

  if (!misplacedScripts.length) {
    console.log("No scripts found under .github/");
    return;
  }

  for (const file of misplacedScripts) {
    console.log(
      `::error file=${escapeProperty(file)},title=Script outside .ci/::CI/CD scripts must live in .ci/, not .github/`,
    );
  }

  throw new Error(
    `Found ${misplacedScripts.length} script(s) under .github/. Move them to .ci/scripts/ and set "GITHUB_SCRIPTS_DIR: ./.ci/scripts" on tahminator/pipeline/actions/setup.`,
  );
}

// https://github.com/actions/toolkit/blob/main/packages/core/src/command.ts
function escapeProperty(value: string) {
  return value
    .replaceAll("%", "%25")
    .replaceAll("\r", "%0D")
    .replaceAll("\n", "%0A")
    .replaceAll(":", "%3A")
    .replaceAll(",", "%2C");
}

main()
  .then(() => {
    process.exit(0);
  })
  .catch((e) => {
    console.error(e);
    process.exit(1);
  });
