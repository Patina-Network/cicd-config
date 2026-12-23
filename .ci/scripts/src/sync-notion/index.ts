import { NotionClient } from "@tahminator/pipeline";
import yargs from "yargs";
import { hideBin } from "yargs/helpers";

import { BOARDS } from "./boards";
import { addTicketLinks, getPullRequest, type Ticket } from "./pull-request";
import { addPrLink, findTicketIds, formatTicketId, type TicketId } from "./tickets";

const { repository, prId } = await yargs(hideBin(process.argv))
  .option("repository", {
    type: "string",
    describe: "Repository of the pull request, as owner/name",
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
  const { title, head, html_url: prUrl } = await getPullRequest(repository, prId);
  const ticketIds = findTicketIds(title, head.ref);
  if (!ticketIds.length) {
    console.log("No ticket ID in the PR title or branch name, skipping");
    return true;
  }

  const results = await Promise.allSettled(ticketIds.map((id) => syncTicket(id, prUrl)));

  const tickets = results.flatMap((result) =>
    result.status === "fulfilled" && result.value ? [result.value] : [],
  );
  if (tickets.length) {
    const updated = await addTicketLinks(repository, prId, tickets);
    console.log(updated ? "Added ticket links to the PR" : "PR already links to its tickets");
  }

  const errors = results.flatMap((result) => (result.status === "rejected" ? [result.reason] : []));
  errors.forEach((error) => console.error(error));
  return !errors.length;
}

async function syncTicket(id: TicketId, prUrl: string): Promise<Ticket | null> {
  const name = formatTicketId(id);
  const board = BOARDS[id.prefix];

  const tokenName = `${id.prefix}_NOTION_TOKEN`;
  const token = process.env[tokenName];
  if (!token) {
    console.log(`${tokenName} is not available (e.g. PRs from forks), skipping ${name}`);
    return null;
  }

  const notion = new NotionClient({ auth: { token }, databaseId: board.databaseId });
  const page = await notion.getPageByUniqueId(id.number);
  if (!page) {
    console.log(`${name} does not exist, skipping`);
    return null;
  }

  const updated = await addPrLink(page, board.prField, prUrl);
  console.log(updated ? `Added PR link to ${name}` : `${name} already links to the PR`);

  return { id, page };
}

main()
  .then((success) => {
    process.exit(success ? 0 : 1);
  })
  .catch((e) => {
    console.error(e);
    process.exit(1);
  });
