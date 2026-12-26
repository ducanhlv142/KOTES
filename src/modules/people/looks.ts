// Các kiểu trình bày cây gia phả và khung tranh quanh cây. Màu của thẻ, đường nối nằm trong globals.css.

import type { TreeLayout } from "./tree-layout";

export const TREE_LOOKS = ["lacquer", "paper", "lotus", "banyan", "moon"] as const;
export type TreeLook = (typeof TREE_LOOKS)[number];
export const DEFAULT_LOOK: TreeLook = "lacquer";
export const asLook = (v: unknown): TreeLook =>
  TREE_LOOKS.includes(v as TreeLook) ? (v as TreeLook) : DEFAULT_LOOK;

/** Cội đa mọc từ gốc lên: cụ tổ ở dưới cùng. */
export const growsUp = (look: TreeLook) => look === "banyan";

export interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
}

const FRAME: Record<
  TreeLook,
  { top: number; side: number; bottom: number; minW: number; minH: number }
> = {
  lacquer: { top: 346, side: 196, bottom: 110, minW: 1180, minH: 900 },
  paper: { top: 292, side: 96, bottom: 104, minW: 980, minH: 740 },
  lotus: { top: 250, side: 90, bottom: 250, minW: 980, minH: 740 },
  banyan: { top: 130, side: 110, bottom: 330, minW: 980, minH: 740 },
  moon: { top: 190, side: 70, bottom: 70, minW: 720, minH: 480 },
};

/** Khung tranh bao quanh cây, cùng hệ toạ độ với các thẻ. */
export function posterBox(layout: Pick<TreeLayout, "width" | "height">, look: TreeLook): Box {
  const f = FRAME[look];
  const width = Math.max(f.minW, layout.width + f.side * 2);
  const height = Math.max(f.minH, layout.height + f.top + f.bottom);
  // Cây nhỏ hơn khung: canh giữa theo chiều ngang, dọc thì sát tựa đề (hoặc sát gốc nếu cây mọc lên).
  const spare = height - layout.height - f.top - f.bottom;
  return {
    x: Math.round((layout.width - width) / 2),
    y: -f.top - (growsUp(look) ? spare : Math.round(spare * 0.3)),
    width: Math.round(width),
    height: Math.round(height),
  };
}

/** Nửa bề ngang phần tựa đề (rồng, hoành phi, cuốn thư). */
const TITLE_HALF: Record<TreeLook, number> = {
  lacquer: 400,
  paper: 420,
  lotus: 370,
  banyan: 240,
  moon: 200,
};

/** Tựa đề đứng ngay trên đầu người đời 1, nhưng không lấn ra ngoài khung. */
export function titleX(box: Box, look: TreeLook, rootX: number): number {
  const room = Math.max(0, box.width / 2 - TITLE_HALF[look] - 60);
  const middle = box.x + box.width / 2;
  return Math.min(middle + room, Math.max(middle - room, rootX));
}

/** Lật cây cho cụ tổ xuống gốc. */
export function growUp(l: TreeLayout, cardH: number): TreeLayout {
  const y = (v: number) => l.height - v;
  return {
    ...l,
    cards: new Map([...l.cards].map(([id, c]) => [id, { ...c, y: y(c.y) - cardH }])),
    couples: l.couples.map((c) => ({
      ...c,
      from: { ...c.from, y: y(c.from.y) },
      to: { ...c.to, y: y(c.to.y) },
      knot: { ...c.knot, y: y(c.knot.y) },
    })),
    links: l.links.map((k) => ({
      ...k,
      from: { ...k.from, y: y(k.from.y) },
      to: { ...k.to, y: y(k.to.y) },
      busY: y(k.busY),
    })),
    rows: l.rows.map((r) => ({ ...r, y: y(r.y) - cardH })),
    loose: l.loose && { ...l.loose, y: 0 },
  };
}

interface Named {
  fullName: string;
  gender: string | null;
}

/**
 * Họ của người đứng đầu cây, để ghi lên hoành phi khi chưa đặt tên riêng. Tên Việt, Hoa, Nhật, Hàn thì họ
 * đứng trước; tên phương Tây họ đứng sau, nhận ra nhờ chữ chung với con cháu.
 */
export function clanName(elders: Named[], everyone: Named[]): string | null {
  const head = elders.find((p) => p.gender === "male") ?? elders[0];
  if (!head) return null;
  const words = head.fullName.trim().split(/\s+/);
  if (words.length === 1)
    return /[\p{Script=Han}\p{Script=Hangul}]/u.test(words[0]) ? [...words[0]][0] : null;
  const share = (pick: (w: string[]) => string | undefined) =>
    everyone.filter((p) => pick(p.fullName.trim().split(/\s+/)) === pick(words)).length;
  const first = share((w) => w[0]);
  const last = share((w) => w.at(-1));
  return last > first ? words.at(-1)! : words[0];
}
