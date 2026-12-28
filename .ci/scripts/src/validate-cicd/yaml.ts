import path from "node:path";
import { type Document, LineCounter, parseDocument } from "yaml";

import type { Violation } from "./types";

export type YamlFile = {
  file: string;
  document: Document.Parsed;
  lineAt: (offset?: number) => number;
};

export async function loadYamlFiles(repositoryDir: string, files: string[]): Promise<YamlFile[]> {
  const yamlFiles = files.filter((file) => /^\.github\/.*\.ya?ml$/i.test(file));

  return Promise.all(
    yamlFiles.map(async (file) => {
      const content = await Bun.file(path.join(repositoryDir, file)).text();
      const lineCounter = new LineCounter();
      const document = parseDocument(content, { lineCounter, prettyErrors: false });

      return { file, document, lineAt: (offset = 0) => lineCounter.linePos(offset).line };
    }),
  );
}

export function validateYamlSyntax(yamlFiles: YamlFile[]): Violation[] {
  return yamlFiles.flatMap(({ file, document, lineAt }) =>
    document.errors.map(({ message, pos }) => ({ file, line: lineAt(pos[0]), message })),
  );
}
