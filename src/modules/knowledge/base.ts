// Kho tri thức trong bộ nhớ: gộp các gói, kiểm trùng, chọn phiên bản mới nhất, tra cứu và trích nguồn.

import {
  compareVersion,
  type KnowledgeEntry,
  type KnowledgePack,
  type KnowledgeSource,
} from "./schema";
import { buildIndex, type SearchHit, type SearchIndex } from "./search";

export interface Citation {
  source: KnowledgeSource;
  locator?: string;
  /** Dòng trích dẫn dạng chữ, vd "Bộ luật Lao động 2019, Điều 112". */
  text: string;
}

export interface PackInfo {
  id: string;
  version: string;
  domain: string;
  title: string;
  entries: number;
  lines: number;
  tables: string[];
  origin: string;
}

export class KnowledgeBase {
  readonly packs = new Map<string, KnowledgePack>();
  private origins = new Map<string, string>();
  private entries = new Map<string, { entry: KnowledgeEntry; pack: KnowledgePack }>();
  private index: SearchIndex | null = null;
  readonly warnings: string[] = [];

  /**
   * Thêm gói. Cùng id thì giữ phiên bản cao hơn (gói ngoài có thể nâng cấp gói có sẵn).
   * Trùng id mục giữa hai gói khác nhau thì bỏ gói đến sau và ghi cảnh báo.
   */
  add(pack: KnowledgePack, origin = "built-in") {
    const existing = this.packs.get(pack.id);
    if (existing) {
      if (compareVersion(pack.version, existing.version) <= 0) {
        this.warnings.push(
          `Bỏ ${pack.id}@${pack.version} (${origin}): đã có ${existing.version} mới hơn hoặc bằng.`,
        );
        return;
      }
      for (const e of existing.entries) this.entries.delete(e.id);
    }
    const clash = pack.entries.find((e) => {
      const other = this.entries.get(e.id);
      return other && other.pack.id !== pack.id;
    });
    if (clash) {
      this.warnings.push(`Bỏ ${pack.id} (${origin}): id "${clash.id}" đã có trong gói khác.`);
      if (existing)
        for (const e of existing.entries) this.entries.set(e.id, { entry: e, pack: existing });
      return;
    }
    this.packs.set(pack.id, pack);
    this.origins.set(pack.id, origin);
    for (const e of pack.entries) this.entries.set(e.id, { entry: e, pack });
    this.index = null;
  }

  list(): PackInfo[] {
    return [...this.packs.values()]
      .sort((a, b) => a.id.localeCompare(b.id))
      .map((p) => ({
        id: p.id,
        version: p.version,
        domain: p.domain,
        title: p.title,
        entries: p.entries.length,
        lines: p.texts.reduce((n, t) => n + t.lines.length, 0),
        tables: Object.keys(p.tables),
        origin: this.origins.get(p.id) ?? "",
      }));
  }

  entry(id: string): KnowledgeEntry | null {
    return this.entries.get(id)?.entry ?? null;
  }

  packOf(entryId: string): KnowledgePack | null {
    return this.entries.get(entryId)?.pack ?? null;
  }

  allEntries(): KnowledgeEntry[] {
    return [...this.entries.values()].map((x) => x.entry);
  }

  /** Tra bảng quy tắc: table("k03-tu-vi", "trang-sinh-start"). */
  table<T = unknown>(packId: string, name: string): T | null {
    const p = this.packs.get(packId);
    return p && name in p.tables ? (p.tables[name] as T) : null;
  }

  /** Tra một giá trị theo đường dẫn "gói/bảng/khóa/khóa…". */
  lookup<T = unknown>(path: string): T | null {
    const [packId, table, ...keys] = path.split("/");
    let cur: unknown = this.table(packId, table);
    for (const k of keys) {
      if (cur === null || typeof cur !== "object") return null;
      cur = (cur as Record<string, unknown>)[k];
    }
    return (cur ?? null) as T | null;
  }

  text(packId: string, textId: string) {
    return this.packs.get(packId)?.texts.find((t) => t.id === textId) ?? null;
  }

  search(query: string, opts?: Parameters<SearchIndex["search"]>[1]): SearchHit[] {
    this.index ??= buildIndex([...this.packs.values()]);
    return this.index.search(query, opts);
  }

  /** Nguồn của một mục hoặc một dòng văn bản ("gói.văn-bản:số dòng"). */
  cite(id: string): Citation[] {
    const line = /^(k\d\d-[a-z0-9-]+)\.([a-z0-9-]+):(\d+)$/.exec(id);
    if (line) {
      const p = this.packs.get(line[1]);
      const t = p?.texts.find((x) => x.id === line[2]);
      const s = p?.sources.find((x) => x.id === t?.source);
      return s
        ? [{ source: s, locator: `câu ${line[3]}`, text: formatCitation(s, `câu ${line[3]}`) }]
        : [];
    }
    const hit = this.entries.get(id);
    if (!hit) return [];
    if (hit.entry.authored === "compiled" && hit.entry.sources.length === 0) {
      const own = hit.pack.sources.find((s) => s.kind === "compiled");
      return own ? [{ source: own, text: formatCitation(own) }] : [];
    }
    return hit.entry.sources.flatMap((r) => {
      const s = hit.pack.sources.find((x) => x.id === r.ref);
      return s ? [{ source: s, locator: r.locator, text: formatCitation(s, r.locator) }] : [];
    });
  }
}

export function formatCitation(s: KnowledgeSource, locator?: string): string {
  return [s.author, s.title, s.publisher, s.year ? String(s.year) : null, locator]
    .filter(Boolean)
    .join(", ");
}
