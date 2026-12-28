const DEPENDABOT_DOCS =
  "https://docs.github.com/en/code-security/reference/supply-chain-security/dependabot-options-reference";

const EXAMPLE_CONFIG = `version: 2

multi-ecosystem-groups:
  main:
    schedule: { interval: weekly }
    commit-message: { prefix: "deps(main)" }
  cicd:
    schedule: { interval: weekly }
    commit-message: { prefix: "deps(ci)" }

updates:
  # main: replace with the ecosystems this repository uses (npm, bun, cargo, gomod, maven, docker, ...)
  - package-ecosystem: docker
    directory: /
    patterns: ["*"]
    cooldown: { default-days: 7 }
    multi-ecosystem-group: main
  # cicd
  - package-ecosystem: github-actions
    directories:
      - /
      - "/.github/composite/**"
    patterns: ["*"]
    cooldown: { default-days: 7 }
    multi-ecosystem-group: cicd
  - package-ecosystem: bun
    directory: /.ci/scripts
    patterns: ["*"]
    cooldown: { default-days: 7 }
    multi-ecosystem-group: cicd`;

const AGENT_PROMPT = `Add a \`.github/dependabot.yml\` to this repository. Start from the example config in this PR comment and keep its \`main\` and \`cicd\` multi-ecosystem groups, \`patterns: ["*"]\` and 7-day cooldown. Find every package manifest and lockfile in the repository (package.json, bun.lock, Cargo.toml, go.mod, pom.xml, build.gradle, Dockerfile, ...) and add one \`updates\` entry per ecosystem and directory: app dependencies in \`main\`, GitHub Actions, composite actions and \`.ci/scripts\` in \`cicd\`. Remove example entries this repository does not use. Check every key against ${DEPENDABOT_DOCS}.`;

export const MISSING_CONFIG_MESSAGE = `### Dependabot config missing

This repository has no \`.github/dependabot.yml\`. Every Patina-Network repository must define one so its dependencies stay up to date. This check passes once the file exists.

See the [Dependabot options reference](${DEPENDABOT_DOCS}).

<details>
<summary>Example base config</summary>

\`\`\`yaml
${EXAMPLE_CONFIG}
\`\`\`

</details>

<details>
<summary>Prompt for an agent</summary>

\`\`\`text
${AGENT_PROMPT}
\`\`\`

</details>`;

export const CONFIG_FOUND_MESSAGE = `### Dependabot config found

\`.github/dependabot.yml\` now exists.`;
