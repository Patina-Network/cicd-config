# cicd-config

Shared CI/CD script configuration files (linting, formating, tsc, etc.)

# how to use

install it as a specific github SHA value like so:

```sh
bun add -D '@Patina-Network/cicd-config@github:Patina-Network/cicd-config#<full-commit-sha>'
```

Replace <full-commit-sha> with the latest commit on `main` branch.

### TSConfig: .ci/scripts/tsconfig.json

```json
{
  "extends": "@Patina-Network/cicd-config/tsconfig",
  "compilerOptions": {
    "paths": {
      "@/*": ["./src/*"]
    }
  },
  "include": ["./src/**/*", "oxfmt.config.ts", "oxlint.config.ts"]
}
```

### Formatter: .ci/scripts/oxfmt.config.ts

```ts
import shared from "@Patina-Network/cicd-config/oxfmt";

export default {
  ...shared,
};
```

### Linter: .ci/scripts/oxlint.config.ts

```ts
import shared from "@Patina-Network/cicd-config/oxlint";

export default {
  ...shared,
};
```

## Org-wide checks

[`ruleset.yaml`](./.github/workflows/ruleset.yaml) runs on every pull request in the org, through the organization ruleset in `platform-infra`. To add a check, add a job to it. This does not need a `platform-infra` change.

Every job in `ruleset.yaml` must pass before a pull request can merge, in every repository.

The version on `main` always runs, so a change to `ruleset.yaml` cannot be tested on its own pull request.

### Validate CI/CD

Fails if:

- a script is committed under `.github/`. Scripts must live in `.ci/`.
- a script under `.ci/` is not TypeScript (`.js`, `.sh`, `.py`, etc.).
- a `tahminator/pipeline/actions/setup` call in a workflow or composite action does not set `GITHUB_SCRIPTS_DIR` to `./.ci/scripts`. A longer path ending in `.ci/scripts` is allowed for repositories checked out into a subdirectory.
- a workflow job's `runs-on` is a hardcoded runner label. Use an organization runner variable such as `${{ vars.UBUNTU_RUNNER }}`, either directly or through a matrix value.
- a YAML file under `.github/` cannot be parsed.

### Check Dependabot config

Fails if the repository has no `.github/dependabot.yml` (or `.yaml`). It then comments on the PR with an example config, a link to the [Dependabot options reference](https://docs.github.com/en/code-security/reference/supply-chain-security/dependabot-options-reference) and a prompt for an agent to write the config. Re-runs edit that one comment instead of posting new ones, and it is marked resolved once the file exists.

Repositories with nothing for Dependabot to update are exempt and listed in [`check-dependabot/index.ts`](./.ci/scripts/src/check-dependabot/index.ts). Only `.github` is, since it holds just the org profile README.

### Sync Notion

Links pull requests and Notion tickets to each other. It looks for a ticket ID (e.g. `DINO-1210`) in the PR title, or in the branch name if the title has none, then:

- adds the PR link to the ticket.
- adds the ticket link to the top of the PR description.

It is optional: PRs without a ticket ID are skipped, and errors only show up in the job log. It does not run when only the title is edited, so push a commit or re-run the job after adding an ID.

To add a team's board:

1. Create a Notion integration that can read and update content, and connect it to the board.
2. Add its token to the org secrets in `platform-infra` as `<PREFIX>_NOTION_TOKEN` (e.g. `DINO_NOTION_TOKEN`).
3. Add the board to [`boards.ts`](./.ci/scripts/src/sync-notion/boards.ts), and the token to the `env` of the job in `ruleset.yaml`.
