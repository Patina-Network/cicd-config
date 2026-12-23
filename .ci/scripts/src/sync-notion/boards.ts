export type Board = {
  /** ID or URL of the Notion database. The integration behind `<PREFIX>_NOTION_TOKEN` must be connected to it. */
  databaseId: string;
  /** Text field on the ticket that PR links are added to. */
  prField: string;
};

/** Notion boards, keyed by the prefix of their ticket IDs (e.g. `DINO` for `DINO-1210`). */
export const BOARDS = {
  DINO: {
    databaseId: "1717c85563aa81e1b23cf2cbea8c7b7c",
    prField: "PRs (AUTO)",
  },
} as const satisfies Record<string, Board>;

export type BoardPrefix = keyof typeof BOARDS;
