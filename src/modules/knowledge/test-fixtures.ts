// Gói mẫu cho test.

import { packSchema, type KnowledgePack } from "./schema";

export function rawPack(over: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    format: "kotes-knowledge-pack",
    schemaVersion: 1,
    id: "k02-thu",
    version: "1.0.0",
    domain: "K02",
    title: "Thử",
    description: "",
    language: "vi",
    license: "Thử",
    sources: [
      {
        id: "s",
        title: "S",
        license: "compiled-kotes",
        kind: "compiled",
        distributable: true,
        authority: "compiled",
        status: "not-applicable",
      },
    ],
    entries: [
      {
        id: "k02-thu.a",
        title: "A",
        summary: "aa",
        nature: "custom",
        authored: "compiled",
        confidence: "unverified",
        review: "unreviewed",
      },
    ],
    ...over,
  };
}

export const testPack = (over: Record<string, unknown> = {}): KnowledgePack =>
  packSchema.parse(rawPack(over));
