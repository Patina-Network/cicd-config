import { $ } from "bun";

import { formatTicketId, type NotionPage, type TicketId } from "./tickets";

export type PullRequest = {
  title: string;
  body: string | null;
  html_url: string;
  head: { ref: string };
};

export type Ticket = {
  id: TicketId;
  page: NotionPage;
};

export async function getPullRequest(repository: string, prId: number): Promise<PullRequest> {
  return $`gh api repos/${repository}/pulls/${prId}`.json();
}

/** Adds links to the tickets at the top of the PR description, unless it already links to them. */
export async function addTicketLinks(repository: string, prId: number, tickets: Ticket[]) {
  // Fetched again so that edits made while Notion was being updated are not overwritten.
  const { body } = await getPullRequest(repository, prId);

  const missing = tickets.filter(({ page }) => !body?.includes(page.id.replaceAll("-", "")));
  if (!missing.length) {
    return false;
  }

  const links = missing.map(
    ({ id, page }) => `## [${formatTicketId(id)}](${page.publicUrl ?? page.url})`,
  );
  const newBody = [...links, ...(body ? ["", body] : [])].join("\n");
  await $`gh api --method PATCH repos/${repository}/pulls/${prId} --input - < ${Buffer.from(JSON.stringify({ body: newBody }))}`.quiet();

  return true;
}
