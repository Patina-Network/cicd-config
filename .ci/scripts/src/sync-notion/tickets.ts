import { NotionClient, type NotionPageObject } from "@tahminator/pipeline";

import { type BoardPrefix, BOARDS } from "./boards";
import { parseTicketId } from "./ticket-id";

export type Ticket = {
  id: string;
  board: (typeof BOARDS)[BoardPrefix];
  page: NotionPageObject;
};

export async function findTicket(id: string): Promise<Ticket | null> {
  const { prefix, number } = parseTicketId(id);
  const board = BOARDS[prefix];

  const tokenName = `${prefix}_NOTION_TOKEN`;
  const token = process.env[tokenName];

  if (!token) {
    console.log(`${tokenName} is not available (e.g. PRs from forks), skipping ${id}`);
    return null;
  }

  const notion = new NotionClient({ auth: { token }, databaseId: board.databaseId });
  const page = await notion.getPageByUniqueId(number);

  if (!page) {
    console.log(`${id} does not exist, skipping`);
    return null;
  }

  return { id, board, page };
}

export async function addPullRequestLink({ id, board, page }: Ticket, prUrl: string) {
  const existingText = getTextField(page, board.prField);
  const existingLinks = existingText
    .map(({ plain_text }) => plain_text)
    .join("")
    .split(/\s+/)
    .filter(Boolean);

  if (existingLinks.includes(prUrl)) {
    console.log(`${id} already links to the PR`);
    return;
  }

  const separator = existingLinks.length ? [toText("\n")] : [];

  await page.saveField(board.prField, {
    rich_text: [
      ...existingText.map(({ plain_text, href }) => toText(plain_text, href)),
      ...separator,
      toText(prUrl, prUrl),
    ],
  });

  console.log(`Added PR link to ${id}`);
}

function getTextField(page: NotionPageObject, name: string) {
  const field = page.properties[name];

  if (field?.type !== "rich_text") {
    throw new Error(`Expected "${name}" to be a text field, got ${field?.type ?? "no field"}`);
  }

  return field.rich_text;
}

function toText(content: string, url: string | null = null) {
  return { text: { content, link: url ? { url } : null } };
}
