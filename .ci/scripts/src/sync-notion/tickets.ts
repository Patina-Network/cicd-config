import type { NotionClient } from "@tahminator/pipeline";

import { type BoardPrefix, BOARDS } from "./boards";

export type TicketId = {
  prefix: BoardPrefix;
  number: number;
};

export type NotionPage = NonNullable<Awaited<ReturnType<NotionClient["getPageByUniqueId"]>>>;

/** Finds the ticket IDs in the PR title, or in the branch name if the title has none. */
export function findTicketIds(title: string, branch: string): TicketId[] {
  const fromTitle = parseTicketIds(title);
  return fromTitle.length ? fromTitle : parseTicketIds(branch);
}

function parseTicketIds(text: string): TicketId[] {
  const pattern = new RegExp(`(?<![a-z0-9])(${Object.keys(BOARDS).join("|")})-(\\d+)`, "gi");
  const ids = [...text.matchAll(pattern)].map(([, prefix = "", number]) => ({
    prefix: prefix.toUpperCase() as BoardPrefix,
    number: Number(number),
  }));

  return [...new Map(ids.map((id) => [formatTicketId(id), id])).values()];
}

export function formatTicketId({ prefix, number }: TicketId) {
  return `${prefix}-${number}`;
}

/** Adds the PR link to the ticket, keeping the links that are already there. */
export async function addPrLink(page: NotionPage, fieldName: string, prUrl: string) {
  const field = page.properties[fieldName];
  if (field?.type !== "rich_text") {
    throw new Error(`Expected "${fieldName}" to be a text field, got ${field?.type ?? "no field"}`);
  }

  const links = field.rich_text.map(({ plain_text }) => plain_text).join("");
  if (links.split(/\s+/).includes(prUrl)) {
    return false;
  }

  await page.saveField(fieldName, {
    rich_text: [
      ...field.rich_text.map(({ plain_text, href }) => ({
        text: { content: plain_text, link: href ? { url: href } : null },
      })),
      ...(links.trim() ? [{ text: { content: "\n" } }] : []),
      { text: { content: prUrl, link: { url: prUrl } } },
    ],
  });

  return true;
}
