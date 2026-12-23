import { type BoardPrefix, BOARDS } from "./boards";

const TICKET_ID = new RegExp(`(?<![a-z0-9])(?:${Object.keys(BOARDS).join("|")})-\\d+`, "gi");

export function findTicketIds(title: string, branch: string): string[] {
  const idsInTitle = extractTicketIds(title);

  return idsInTitle.length ? idsInTitle : extractTicketIds(branch);
}

function extractTicketIds(text: string): string[] {
  const ids = text.match(TICKET_ID) ?? [];

  return [...new Set(ids.map((id) => id.toUpperCase()))];
}

export function parseTicketId(ticketId: string) {
  const [prefix, number] = ticketId.split("-");

  return { prefix: prefix as BoardPrefix, number: Number(number) };
}
