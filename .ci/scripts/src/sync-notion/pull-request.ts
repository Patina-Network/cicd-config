import type { GitHubClient } from "@tahminator/pipeline";

import type { Ticket } from "./tickets";

export async function addTicketLinks(github: GitHubClient, prId: number, tickets: Ticket[]) {
  // Fetched again so that edits made while Notion was being updated are not overwritten.
  const { body } = await github.getPr({ prId });
  const missingTickets = tickets.filter((ticket) => !hasLinkTo(ticket, body));

  if (!missingTickets.length) {
    console.log("PR already links to its tickets");
    return;
  }

  const links = missingTickets.map(formatTicketLink).join("\n");
  await github.editPr({ prId, body: body ? `${links}\n\n${body}` : links });

  console.log("Added ticket links to the PR");
}

function hasLinkTo({ page }: Ticket, body: string | null) {
  // Notion links always end with the page ID, while the rest changes when a ticket is renamed or published.
  const pageId = page.id.replaceAll("-", "");

  return body?.includes(pageId) ?? false;
}

function formatTicketLink({ id, page }: Ticket) {
  return `## [${id}](${page.publicUrl ?? page.url})`;
}
