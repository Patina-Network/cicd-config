import { GitHubClient } from "@tahminator/pipeline";
import yargs from "yargs";
import { hideBin } from "yargs/helpers";

import { addTicketLinks } from "./pull-request";
import { findTicketIds } from "./ticket-id";
import { addPullRequestLink, findTicket, type Ticket } from "./tickets";

const { prId } = await yargs(hideBin(process.argv))
  .option("prId", {
    type: "number",
    describe: "Pull request number",
    demandOption: true,
  })
  .strict()
  .parse();

async function main() {
  const github = await GitHubClient.createWithDefaultCiToken();
  const pullRequest = await github.getPr({ prId });
  const ticketIds = findTicketIds(pullRequest.title, pullRequest.head.ref);

  if (!ticketIds.length) {
    console.log("No ticket ID in the PR title or branch name, skipping");
    return true;
  }

  const { tickets, errors } = await linkTicketsToPullRequest(ticketIds, pullRequest.html_url);

  if (tickets.length) {
    await addTicketLinks(github, prId, tickets);
  }

  errors.forEach((error) => console.error(error));
  return !errors.length;
}

async function linkTicketsToPullRequest(ticketIds: string[], prUrl: string) {
  const tickets: Ticket[] = [];
  const errors: unknown[] = [];

  for (const ticketId of ticketIds) {
    try {
      const ticket = await findTicket(ticketId);

      if (ticket) {
        await addPullRequestLink(ticket, prUrl);
        tickets.push(ticket);
      }
    } catch (error) {
      errors.push(error);
    }
  }

  return { tickets, errors };
}

main()
  .then((success) => {
    process.exit(success ? 0 : 1);
  })
  .catch((e) => {
    console.error(e);
    process.exit(1);
  });
