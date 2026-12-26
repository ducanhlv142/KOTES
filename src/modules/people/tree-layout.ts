// Xếp chỗ cho cây gia phả: mỗi người một thẻ, mỗi đời một hàng, vợ chồng đứng cạnh nhau, con nằm giữa
// dưới cha mẹ. Hiện được cả bên nội và bên ngoại trong cùng một cây. Hàm thuần, không đụng DOM.
//
// Cách làm: gộp vợ chồng thành "nhà", tính đời cho từng nhà, xếp thứ tự trái phải bằng cách đi từ gốc xuống
// (nhà nào nối sang bên thông gia thì đứng cuối hàng anh em để đường nối không cắt nhau), rồi kéo cha mẹ
// và con về giữa nhau nhiều lượt, mỗi lượt giữ đúng khoảng cách tối thiểu.

import { couplesOf, type Kin } from "./kinship";

export interface TreePerson extends Kin {
  birthYear: number | null;
  fullName: string;
}

export interface Point {
  x: number;
  y: number;
}

export interface TreeLayout {
  /** Góc trên trái của từng thẻ. */
  cards: Map<string, Point & { generation: number }>;
  /** Đường nối vợ chồng: hai đầu nằm sau hai thẻ. */
  couples: { a: string; b: string; from: Point; to: Point; knot: Point }[];
  /** Đường từ cha mẹ xuống từng con. */
  links: { parents: string[]; child: string; from: Point; to: Point; busY: number }[];
  /** Vị trí từng hàng đời, đời 1 ở trên cùng. */
  rows: { generation: number; y: number }[];
  /** Người chưa nối với ai, xếp riêng bên dưới cây. */
  loose: { ids: string[]; y: number } | null;
  width: number;
  height: number;
}

export const CARD = { w: 136, h: 138 };
const COUPLE_GAP = 26;
const SIBLING_GAP = 24;
const FAMILY_GAP = 52;
const TREE_GAP = 96;
const ROW_GAP = 88;
const LANE = 12;
const LOOSE_PER_ROW = 6;
const ROW_H = CARD.h + ROW_GAP;

interface Unit {
  id: number;
  members: string[];
  gen: number;
  x: number;
  w: number;
}

const bySenior = (a: TreePerson, b: TreePerson) =>
  (a.birthYear ?? 9999) - (b.birthYear ?? 9999) || a.fullName.localeCompare(b.fullName, "vi");

export function layoutTree(people: TreePerson[]): TreeLayout {
  const byId = new Map(people.map((p) => [p.id, p]));
  const couples = couplesOf(people);
  const partners = new Map<string, string[]>();
  for (const [a, b] of couples) {
    partners.set(a, [...(partners.get(a) ?? []), b]);
    partners.set(b, [...(partners.get(b) ?? []), a]);
  }
  const parentsOf = (id: string) => {
    const p = byId.get(id)!;
    return [p.fatherId, p.motherId].filter((x): x is string => Boolean(x && byId.has(x)));
  };
  const childrenOf = new Map<string, string[]>();
  for (const p of [...people].sort(bySenior))
    for (const up of parentsOf(p.id)) childrenOf.set(up, [...(childrenOf.get(up) ?? []), p.id]);

  // ── Gộp vợ chồng thành nhà ──
  const units: Unit[] = [];
  const unitOf = new Map<string, Unit>();
  for (const p of people) {
    if (unitOf.has(p.id)) continue;
    const group = [p.id];
    for (let i = 0; i < group.length; i++)
      for (const q of partners.get(group[i]) ?? []) if (!group.includes(q)) group.push(q);
    const unit: Unit = { id: units.length, members: orderHouse(group), gen: 0, x: 0, w: 0 };
    unit.w = group.length * CARD.w + (group.length - 1) * COUPLE_GAP;
    units.push(unit);
    for (const id of group) unitOf.set(id, unit);
  }

  /** Người có nhiều vợ/chồng nhất đứng giữa; nam trái nữ phải, trừ khi chỉ một bên có cha mẹ trong cây. */
  function orderHouse(group: string[]): string[] {
    if (group.length === 1) return group;
    const deg = (id: string) => (partners.get(id) ?? []).length;
    if (group.length === 2) {
      const [a, b] = group.map((id) => byId.get(id)!);
      if (a.gender === "female" && b.gender !== "female") return [b.id, a.id];
      if (b.gender === "male" && a.gender !== "male") return [b.id, a.id];
      return [a.id, b.id];
    }
    const hub = [...group].sort((a, b) => deg(b) - deg(a))[0];
    const rest = (partners.get(hub) ?? [])
      .map((id) => byId.get(id)!)
      .sort(bySenior)
      .map((p) => p.id);
    const others = group.filter((id) => id !== hub && !rest.includes(id));
    return [rest[0], hub, ...rest.slice(1), ...others];
  }

  // ── Đời của từng nhà ──
  const down = new Map<Unit, Set<Unit>>();
  const up = new Map<Unit, Set<Unit>>();
  for (const u of units) {
    down.set(u, new Set());
    up.set(u, new Set());
  }
  for (const p of people)
    for (const q of parentsOf(p.id)) {
      const a = unitOf.get(q)!;
      const b = unitOf.get(p.id)!;
      if (a === b) continue;
      down.get(a)!.add(b);
      up.get(b)!.add(a);
    }
  const trees: Unit[][] = [];
  const reached = new Set<Unit>();
  for (const start of units) {
    if (reached.has(start)) continue;
    const tree = [start];
    reached.add(start);
    for (let i = 0; i < tree.length; i++)
      for (const [next, step] of [
        ...[...down.get(tree[i])!].map((u) => [u, 1] as const),
        ...[...up.get(tree[i])!].map((u) => [u, -1] as const),
      ])
        if (!reached.has(next)) {
          reached.add(next);
          next.gen = tree[i].gen + step;
          tree.push(next);
        }
    // Lấy nhau lệch đời: con luôn phải ở dưới cha mẹ. Giới hạn số lượt phòng dữ liệu vòng.
    for (let pass = 0; pass < tree.length; pass++) {
      let moved = false;
      for (const u of tree)
        for (const c of down.get(u)!)
          if (c.gen <= u.gen && u.gen + 1 < tree.length) {
            c.gen = u.gen + 1;
            moved = true;
          }
      if (!moved) break;
    }
    const top = Math.min(...tree.map((u) => u.gen));
    for (const u of tree) u.gen -= top;
    trees.push(tree);
  }

  const linked = trees.filter((t) => t.length > 1 || t[0].members.length > 1);
  const loose = trees
    .filter((t) => t.length === 1 && t[0].members.length === 1)
    .map((t) => byId.get(t[0].members[0])!)
    .sort(bySenior);
  linked.sort((a, b) => b.length - a.length);

  // ── Từng cây: thứ tự rồi toạ độ ngang ──
  let offset = 0;
  for (const tree of linked) {
    const rows = orderRows(tree);
    settle(rows);
    const left = Math.min(...tree.map((u) => u.x));
    const right = Math.max(...tree.map((u) => u.x + u.w));
    for (const u of tree) u.x += offset - left;
    offset += right - left + TREE_GAP;
  }

  /** Nhà này (hay con cháu của nó) có dâu/rể mà cha mẹ người đó cũng ở trong cây không. */
  function reachesInLaws(u: Unit, from: Unit | null, seen = new Set<Unit>()): boolean {
    if (seen.has(u)) return false;
    seen.add(u);
    if ([...up.get(u)!].some((p) => p !== from)) return true;
    return [...down.get(u)!].some((c) => reachesInLaws(c, u, seen));
  }

  /** Con của một nhà: con bà nào đứng phía bà đó, rồi theo tuổi, người nối sang thông gia đứng cuối. */
  function childUnits(u: Unit): Unit[] {
    const at = new Map<Unit, number>();
    for (const id of u.members.flatMap((m) => childrenOf.get(m) ?? [])) {
      const c = unitOf.get(id)!;
      if (c !== u && !at.has(c)) at.set(c, anchorX(u, parentsOf(id)));
    }
    const last = (c: Unit) => Number(reachesInLaws(c, u));
    return [...at.keys()].sort((a, b) => at.get(a)! - at.get(b)! || last(a) - last(b));
  }

  /** Nhiều vợ: bà có con nối sang thông gia đứng ngoài cùng bên phải, để nhánh đó không vắt qua bà khác. */
  function sortSpouses(u: Unit) {
    if (u.members.length < 3) return;
    const hub = u.members[1];
    const wives = u.members.filter((m) => m !== hub && partners.get(hub)!.includes(m));
    const others = u.members.filter((m) => m !== hub && !wives.includes(m));
    const linking = (w: string) =>
      Number(
        (childrenOf.get(w) ?? []).some(
          (k) => parentsOf(k).includes(hub) && reachesInLaws(unitOf.get(k)!, u),
        ),
      );
    wives.sort((a, b) => linking(a) - linking(b) || bySenior(byId.get(a)!, byId.get(b)!));
    u.members = [wives[0], hub, ...wives.slice(1), ...others];
  }

  function orderRows(tree: Unit[]): Unit[][] {
    const rows: Unit[][] = [];
    const placed = new Set<Unit>();
    const place = (u: Unit, from: Unit | null) => {
      if (placed.has(u)) return;
      placed.add(u);
      // Người có cha mẹ ở phía đang xét đứng gần phía đó: con trai/con gái ruột trước, dâu rể sau.
      if (from && u.members.length === 2) {
        const blood = u.members.findIndex((m) => parentsOf(m).some((p) => unitOf.get(p) === from));
        const inlaw = u.members[1 - blood];
        if (blood === 1 && parentsOf(inlaw).length) u.members.reverse();
      }
      sortSpouses(u);
      (rows[u.gen] ??= []).push(u);
      for (const c of childUnits(u)) place(c, u);
      // Bên thông gia: leo lên cụ tổ của họ rồi xếp cả nhánh đó sang bên phải.
      for (const p of up.get(u)!) if (!placed.has(p)) place(eldest(p, placed), null);
    };
    const roots = tree
      .filter((u) => up.get(u)!.size === 0)
      .sort((a, b) => a.gen - b.gen || size(b) - size(a));
    for (const r of roots.length ? roots : tree) place(r, null);
    for (const u of tree) place(u, null); // dữ liệu vòng: không bỏ sót ai
    return rows.map((r) => r ?? []);
  }

  function eldest(u: Unit, placed: Set<Unit>): Unit {
    const seen = new Set<Unit>();
    let top = u;
    while (!seen.has(top)) {
      seen.add(top);
      const next = [...up.get(top)!].find((p) => !placed.has(p) && !seen.has(p));
      if (!next) break;
      top = next;
    }
    return top;
  }

  function size(u: Unit, seen = new Set<Unit>()): number {
    if (seen.has(u)) return 0;
    seen.add(u);
    return 1 + [...down.get(u)!].reduce((n, c) => n + size(c, seen), 0);
  }

  // ── Kéo cha mẹ và con về giữa nhau ──
  function memberX(u: Unit, id: string): number {
    return u.members.indexOf(id) * (CARD.w + COUPLE_GAP) + CARD.w / 2;
  }

  /** Điểm giữa cha mẹ, tính từ mép trái nhà: giữa hai thẻ, hoặc giữa thẻ nếu chỉ biết một người. */
  function anchorX(u: Unit, parents: string[]): number {
    const at = parents
      .filter((p) => unitOf.get(p) === u)
      .map((p) => u.members.indexOf(p))
      .sort((a, b) => a - b);
    if (at.length < 2) return memberX(u, u.members[at[0] ?? 0]);
    // Vợ ba đứng xa chồng: nối ở khe ngay sát bà, đường ngang luồn sau thẻ ở giữa.
    const hub = u.members.reduce((h, m, i) => {
      const n = (partners.get(m) ?? []).length;
      return n > (partners.get(u.members[h]) ?? []).length ? i : h;
    }, 0);
    const [l, r] = at;
    const slot = l === hub ? r : l + 1;
    return slot * (CARD.w + COUPLE_GAP) - COUPLE_GAP / 2;
  }

  function settle(rows: Unit[][]) {
    const gapAfter = rows.map((row) =>
      row.map((u, i) => {
        const next = row[i + 1];
        if (!next) return 0;
        const shared = [...up.get(u)!].some((p) => up.get(next)!.has(p));
        return shared ? SIBLING_GAP : FAMILY_GAP;
      }),
    );
    rows.forEach((row, g) => {
      let x = 0;
      row.forEach((u, i) => {
        u.x = x;
        x += u.w + gapAfter[g][i];
      });
    });
    // Các nhóm con: cùng cha mẹ (từng cặp riêng nếu nhiều vợ).
    const groups = new Map<string, { parents: string[]; kids: string[] }>();
    const inTree = new Set(rows.flat());
    for (const p of people) {
      const parents = parentsOf(p.id);
      if (!parents.length || !inTree.has(unitOf.get(p.id)!)) continue;
      const key = parents.join("|");
      if (!groups.has(key)) groups.set(key, { parents, kids: [] });
      groups.get(key)!.kids.push(p.id);
    }
    const list = [...groups.values()].map((g) => {
      const parent = unitOf.get(g.parents[0])!;
      return { ...g, parent, anchor: anchorX(parent, g.parents) };
    });
    const kidX = (id: string) => {
      const u = unitOf.get(id)!;
      return u.x + memberX(u, id);
    };
    const middle = (kids: string[]) => {
      const xs = kids.map(kidX);
      return (Math.min(...xs) + Math.max(...xs)) / 2;
    };

    const pull = (row: number, dir: "up" | "down", gather = 0) => {
      const want = new Map<Unit, { sum: number; n: number }>();
      const ask = (u: Unit, shift: number, n: number) => {
        const w = want.get(u) ?? { sum: 0, n: 0 };
        want.set(u, { sum: w.sum + shift * n, n: w.n + n });
      };
      for (const g of list) {
        const shift = middle(g.kids) - (g.parent.x + g.anchor);
        if (dir === "up" && g.parent.gen === row) ask(g.parent, shift, 1);
        if (dir === "down")
          for (const k of g.kids)
            if (unitOf.get(k)!.gen === row)
              ask(unitOf.get(k)!, -shift + (g.parent.x + g.anchor - kidX(k)) * gather, 1);
      }
      spread(
        rows[row],
        gapAfter[row],
        rows[row].map((u) => {
          const w = want.get(u);
          return w ? { x: u.x + w.sum / w.n, weight: w.n } : { x: u.x, weight: 0.05 };
        }),
      );
    };
    const rounds = Math.min(80, 20 + rows.length * 8);
    for (let i = 0; i < rounds; i++) {
      for (let r = rows.length - 2; r >= 0; r--) pull(r, "up");
      // Nửa đầu kéo anh em sát lại quanh cha mẹ, nửa sau chỉ canh giữa cho cân.
      for (let r = 1; r < rows.length; r++) pull(r, "down", i < rounds / 2 ? 0.3 : 0);
    }
    for (let r = rows.length - 2; r >= 0; r--) pull(r, "up");
  }

  // ── Ghép kết quả ──
  const cards: TreeLayout["cards"] = new Map();
  for (const tree of linked)
    for (const u of tree)
      u.members.forEach((id, i) =>
        cards.set(id, {
          x: Math.round(u.x + i * (CARD.w + COUPLE_GAP)),
          y: u.gen * ROW_H,
          generation: u.gen + 1,
        }),
      );
  const depth = Math.max(0, ...linked.flat().map((u) => u.gen + 1));
  let height = depth ? depth * ROW_H - ROW_GAP : 0;
  let width = Math.max(0, offset - TREE_GAP);

  let looseBox: TreeLayout["loose"] = null;
  if (loose.length) {
    const top = height ? height + ROW_GAP : 0;
    const perRow = Math.max(LOOSE_PER_ROW, Math.floor(width / (CARD.w + SIBLING_GAP)));
    loose.forEach((p, i) =>
      cards.set(p.id, {
        x: (i % perRow) * (CARD.w + SIBLING_GAP),
        y: top + Math.floor(i / perRow) * (CARD.h + SIBLING_GAP),
        generation: 0,
      }),
    );
    const lines = Math.ceil(loose.length / perRow);
    height = top + lines * (CARD.h + SIBLING_GAP) - SIBLING_GAP;
    width = Math.max(width, Math.min(loose.length, perRow) * (CARD.w + SIBLING_GAP) - SIBLING_GAP);
    looseBox = { ids: loose.map((p) => p.id), y: top };
  }

  const midY = (id: string) => cards.get(id)!.y + CARD.h / 2;
  const couplesOut = couples.map(([a, b]) => {
    const u = unitOf.get(a)!;
    const from = { x: cards.get(a)!.x + CARD.w / 2, y: midY(a) };
    const to = { x: cards.get(b)!.x + CARD.w / 2, y: midY(b) };
    return { a, b, from, to, knot: { x: Math.round(u.x + anchorX(u, [a, b])), y: midY(a) } };
  });

  // Mỗi nhóm con một đường ngang; hai nhóm chồng khoảng nhau thì tách làn để không dính vào nhau.
  const byParents = new Map<string, { parents: string[]; kids: string[] }>();
  for (const p of people) {
    const parents = parentsOf(p.id);
    if (!parents.length) continue;
    const key = parents.join("|");
    if (!byParents.has(key)) byParents.set(key, { parents, kids: [] });
    byParents.get(key)!.kids.push(p.id);
  }
  const lanes = new Map<number, { from: number; to: number; lane: number }[]>();
  const links: TreeLayout["links"] = [];
  const spans = [...byParents.values()]
    .map((g) => {
      const u = unitOf.get(g.parents[0])!;
      const x = Math.round(u.x + anchorX(u, g.parents));
      const xs = [x, ...g.kids.map((k) => cards.get(k)!.x + CARD.w / 2)];
      return { ...g, u, x, from: Math.min(...xs), to: Math.max(...xs) };
    })
    .sort((a, b) => a.from - b.from);
  for (const g of spans) {
    const used = lanes.get(g.u.gen) ?? [];
    let lane = 0;
    while (used.some((o) => o.lane === lane && o.from < g.to + LANE && g.from < o.to + LANE))
      lane++;
    lanes.set(g.u.gen, [...used, { from: g.from, to: g.to, lane }]);
    const rowBottom = g.u.gen * ROW_H + CARD.h;
    const y = g.parents.length > 1 ? rowBottom - CARD.h / 2 : rowBottom;
    for (const k of g.kids)
      links.push({
        parents: g.parents,
        child: k,
        from: { x: g.x, y },
        to: { x: cards.get(k)!.x + CARD.w / 2, y: cards.get(k)!.y },
        busY: rowBottom + 34 + Math.min(lane, 3) * LANE,
      });
  }

  return {
    cards,
    couples: couplesOut,
    links,
    rows: Array.from({ length: depth }, (_, i) => ({ generation: i + 1, y: i * ROW_H })),
    loose: looseBox,
    width: Math.round(width),
    height: Math.round(height),
  };
}

/**
 * Đặt các nhà trong một hàng gần chỗ mong muốn nhất mà vẫn giữ thứ tự và khoảng cách tối thiểu
 * (hồi quy đơn điệu: nhà nào chen nhau thì gộp thành khối và lấy trung bình có trọng số).
 */
function spread(row: Unit[], gaps: number[], want: { x: number; weight: number }[]) {
  const blocks: { start: number; sum: number; weight: number }[] = [];
  const lead: number[] = [];
  let acc = 0;
  row.forEach((u, i) => {
    lead.push(acc);
    acc += u.w + gaps[i];
    blocks.push({ start: i, sum: (want[i].x - lead[i]) * want[i].weight, weight: want[i].weight });
    while (blocks.length > 1) {
      const b = blocks[blocks.length - 1];
      const a = blocks[blocks.length - 2];
      if (a.sum / a.weight <= b.sum / b.weight) break;
      a.sum += b.sum;
      a.weight += b.weight;
      blocks.pop();
    }
  });
  blocks.forEach((b, n) => {
    const end = blocks[n + 1]?.start ?? row.length;
    for (let i = b.start; i < end; i++) row[i].x = b.sum / b.weight + lead[i];
  });
}
