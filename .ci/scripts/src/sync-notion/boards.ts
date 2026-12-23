type Board = {
  databaseId: string;
  prField: string;
};

export const BOARDS = {
  DINO: {
    databaseId: "1717c85563aa81e1b23cf2cbea8c7b7c",
    prField: "PRs (AUTO)",
  },
} as const satisfies Record<string, Board>;

export type BoardPrefix = keyof typeof BOARDS;
