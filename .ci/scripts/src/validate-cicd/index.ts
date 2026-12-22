import { $ } from "bun";
import path from "node:path";
import yargs from "yargs";
import { hideBin } from "yargs/helpers";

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

const { repositoryDir } = await yargs(hideBin(process.argv))
  .option("repositoryDir", {
    type: "string",
    describe: "Path to the checked-out repository to validate",
    demandOption: true,
  })
  .strict()
  .parse();

async function main() {
  const trackedFiles = await $`git -C ${repositoryDir} ls-files -z -- .github .ci`.text();
  const violations = trackedFiles.split("\0").flatMap((file) => {
    const message = validateFile(file);
    return message ? [{ file, message }] : [];
  });

  if (!violations.length) {
    console.log("All CI/CD scripts are TypeScript files in .ci/");
    return;
  }

  for (const { file, message } of violations) {
    console.log(`::error file=${escapeProperty(file)},title=Invalid CI/CD script::${message}`);
  }

  throw new Error(
    `Found ${violations.length} invalid CI/CD script(s). Scripts must be TypeScript files in .ci/scripts/, with "GITHUB_SCRIPTS_DIR: ./.ci/scripts" set on tahminator/pipeline/actions/setup.`,
  );
}

function validateFile(file: string) {
  const extension = path.extname(file).toLowerCase();

  if (OTHER_SCRIPT_EXTENSIONS.has(extension)) {
    return "CI/CD scripts must be written in TypeScript and live in .ci/";
  }

  if (TYPESCRIPT_EXTENSIONS.has(extension) && file.startsWith(".github/")) {
    return "CI/CD scripts must live in .ci/, not .github/";
  }

  return undefined;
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
