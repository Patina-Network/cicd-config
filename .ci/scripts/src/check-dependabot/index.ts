import { GitHubClient } from "@tahminator/pipeline";
import path from "node:path";
import yargs from "yargs";
import { hideBin } from "yargs/helpers";

import { CONFIG_FOUND_MESSAGE, MISSING_CONFIG_MESSAGE } from "./messages";

const CONFIG_FILES = [".github/dependabot.yml", ".github/dependabot.yaml"];
const MESSAGE_KEY = "check-dependabot";
// `.github` only holds the org profile README, so Dependabot has nothing to update.
const EXEMPT_REPOSITORIES = [".github"];

const { repositoryDir, prId } = await yargs(hideBin(process.argv))
  .option("repositoryDir", {
    type: "string",
    describe: "Path to the checked-out repository to check",
    demandOption: true,
  })
  .option("prId", {
    type: "number",
    describe: "Pull request number",
    demandOption: true,
  })
  .strict()
  .parse();

async function main() {
  const repository = process.env.GITHUB_REPOSITORY?.split("/")[1];
  if (repository && EXEMPT_REPOSITORIES.includes(repository)) {
    console.log(`${repository} is exempt from the Dependabot config check`);
    return true;
  }

  const github = await GitHubClient.createWithDefaultCiToken();
  const configExists = await Promise.all(
    CONFIG_FILES.map((file) => Bun.file(path.join(repositoryDir, file)).exists()),
  );

  if (configExists.includes(true)) {
    // Only an earlier warning is updated, so compliant PRs never get a comment.
    if (await github.getPrMessage({ prId, key: MESSAGE_KEY })) {
      await github.sendPrMessage({ prId, key: MESSAGE_KEY, message: CONFIG_FOUND_MESSAGE });
    }

    console.log("Dependabot config found");
    return true;
  }

  await github.sendPrMessage({ prId, key: MESSAGE_KEY, message: MISSING_CONFIG_MESSAGE });

  console.error(
    "No Dependabot config at .github/dependabot.yml. See the PR comment for an example config.",
  );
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
