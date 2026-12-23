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

[`ruleset.yaml`](./.github/workflows/ruleset.yaml) runs on every pull request in the org, through the organization ruleset in `platform-infra`. It only calls other workflows, so adding a check does not need a `platform-infra` change:

1. Create `.github/workflows/ruleset-<name>.yaml` with a `workflow_call` trigger.
2. Add a job to `ruleset.yaml` that calls it with its full path (`Patina-Network/cicd-config/.github/workflows/ruleset-<name>.yaml@main`). `./` does not work, as it is looked up in the repository being checked.

Every job in `ruleset.yaml` must pass before a pull request can merge, in every repository.

### Validate CI/CD

[`ruleset-validate-cicd.yaml`](./.github/workflows/ruleset-validate-cicd.yaml) runs the CI/CD checks shared by every repository in the org. It fails if:

- a script is committed under `.github/`. Scripts must live in `.ci/`.
- a script under `.ci/` is not TypeScript (`.js`, `.sh`, `.py`, etc.).
- a `tahminator/pipeline/actions/setup` call in a workflow or composite action does not set `GITHUB_SCRIPTS_DIR` to `./.ci/scripts`. A longer path ending in `.ci/scripts` is allowed for repositories checked out into a subdirectory.
- a YAML file under `.github/` cannot be parsed.

It can also be called from a single repository:

```yaml
on:
  pull_request:

permissions:
  contents: read

jobs:
  validateCicd:
    name: Validate CI/CD
    uses: Patina-Network/cicd-config/.github/workflows/ruleset-validate-cicd.yaml@main
```
