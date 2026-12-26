"use client";

import Link from "next/link";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Maximize, Minus, Plus, Search, type LucideIcon } from "lucide-react";
import { PersonPanel } from "@/components/person-panel";
import { usePanZoom } from "@/components/use-pan-zoom";
import { useI18n } from "@/i18n/client";
import { fmt } from "@/i18n/format";
import { fold } from "@/lib/fold";
import { cn } from "@/lib/utils";
import { couplesOf } from "@/modules/people/kinship";
import { CARD, layoutTree, type TreeLayout } from "@/modules/people/tree-layout";
import type { TreeCard } from "@/modules/people/tree-view";

const PAD = 28;
/** Hai bên chừa chỗ cho nhãn đời (trái) và nút phóng to (phải); điện thoại hẹp thì chừa ít hơn. */
const sideRoom = () => (window.innerWidth < DESKTOP ? 24 : 60);
const DESKTOP = 768;
const PANEL_W = 352;
/** Phần chiều cao màn hình mà bảng chi tiết được chiếm trên điện thoại (khớp max-h của PersonPanel). */
const SHEET = 0.52;

const FINDER_FROM = 10;
/** Khoảng trống phía trên đời 1: nút "Đời trên", và ô tìm người nếu nó nằm ngang cả khung (điện thoại). */
const topRoom = (count: number) => (count >= FINDER_FROM && window.innerWidth < DESKTOP ? 104 : 50);

/** Đường vuông góc bo tròn từ cha mẹ xuống con. */
function elbow({ from, to, busY }: TreeLayout["links"][number]): string {
  const dx = to.x - from.x;
  const r = Math.min(12, Math.abs(dx) / 2, to.y - busY);
  if (Math.abs(dx) < 1) return `M${from.x} ${from.y}V${to.y}`;
  const dir = Math.sign(dx);
  return (
    `M${from.x} ${from.y}V${busY - r}Q${from.x} ${busY} ${from.x + dir * r} ${busY}` +
    `H${to.x - dir * r}Q${to.x} ${busY} ${to.x} ${busY + r}V${to.y}`
  );
}

/** Tổ tiên, con cháu và vợ chồng của những người đó: phần sáng lên khi chọn một người. */
function lineageOf(id: string, people: TreeCard[]): { blood: Set<string>; all: Set<string> } {
  const byId = new Map(people.map((p) => [p.id, p]));
  const blood = new Set([id]);
  const climb = [id];
  for (let x = climb.pop(); x; x = climb.pop()) {
    const p = byId.get(x);
    for (const up of [p?.fatherId, p?.motherId])
      if (up && byId.has(up) && !blood.has(up)) {
        blood.add(up);
        climb.push(up);
      }
  }
  const fall = [id];
  const below = new Set([id]);
  for (let x = fall.pop(); x; x = fall.pop())
    for (const p of people)
      if ((p.fatherId === x || p.motherId === x) && !below.has(p.id)) {
        below.add(p.id);
        blood.add(p.id);
        fall.push(p.id);
      }
  const all = new Set(blood);
  for (const [a, b] of couplesOf(people)) {
    if (below.has(a)) all.add(b);
    if (below.has(b)) all.add(a);
  }
  return { blood, all };
}

export function FamilyTree({
  people,
  canEdit,
  initialId,
}: {
  people: TreeCard[];
  canEdit: boolean;
  initialId: string | null;
}) {
  const { t } = useI18n();
  const layout = useMemo(() => layoutTree(people), [people]);
  const byId = useMemo(() => new Map(people.map((p) => [p.id, p])), [people]);
  const [selectedId, setSelected] = useState(initialId);
  const selected = selectedId ? (byId.get(selectedId) ?? null) : null;
  const lit = useMemo(
    () => (selected && layout.links.length ? lineageOf(selected.id, people) : null),
    [selected, layout, people],
  );
  const { frameRef, viewRef, apply, zoomBy } = usePanZoom(layout);

  /** Đưa một người vào giữa phần khung không bị bảng chi tiết che. */
  const centerOn = useCallback(
    (id: string, smooth = true, zoom?: number) => {
      const el = frameRef.current;
      const c = layout.cards.get(id);
      if (!el || !c) return;
      const wide = window.innerWidth >= DESKTOP;
      const s = zoom ?? Math.max(viewRef.current.s, 0.75);
      const w = el.clientWidth - (wide ? PANEL_W : 0);
      // Điện thoại: bảng chi tiết trượt lên che nửa dưới màn hình.
      const sheet = window.innerHeight * (1 - SHEET) - el.getBoundingClientRect().top;
      const h = wide ? el.clientHeight : Math.min(el.clientHeight, Math.max(sheet, 140));
      apply({ s, x: w / 2 - (c.x + CARD.w / 2) * s, y: h / 2 - (c.y + CARD.h / 2) * s }, smooth);
    },
    [apply, layout, frameRef, viewRef],
  );

  const fit = useCallback(
    (smooth = true, height = layout.height) => {
      const el = frameRef.current;
      if (!el) return;
      const { clientWidth: w, clientHeight: h } = el;
      const top = topRoom(people.length);
      const s = Math.min(
        1,
        (w - sideRoom() * 2) / Math.max(layout.width, 1),
        (h - top - PAD) / Math.max(height, 1),
      );
      apply({ s, x: (w - layout.width * s) / 2, y: Math.max(top, (h - height * s) / 2) }, smooth);
    },
    [apply, layout, people.length, frameRef],
  );

  const placed = useRef(false);
  useLayoutEffect(() => {
    if (placed.current) return;
    placed.current = true;
    if (initialId && layout.cards.has(initialId)) return centerOn(initialId, false, 0.9);
    // Lần đầu chỉ canh theo cây; người chưa nối nằm bên dưới, kéo xuống là thấy.
    fit(false, layout.loose && layout.rows.length ? layout.loose.y - 60 : layout.height);
    // Họ lớn mà thu cho vừa thì không đọc được chữ: bắt đầu từ cụ tổ, phóng vừa mắt.
    const readable = window.innerWidth >= DESKTOP ? 0.55 : 0.5;
    if (viewRef.current.s >= readable) return;
    const root = [...layout.cards].find(([, c]) => c.generation === 1);
    const el = frameRef.current;
    if (!root || !el) return;
    const s = 0.72;
    apply({ s, x: el.clientWidth / 2 - (root[1].x + CARD.w / 2) * s, y: topRoom(people.length) });
  }, [apply, centerOn, fit, initialId, layout, people.length, frameRef, viewRef]);

  // Xoay máy, đổi cỡ cửa sổ: giữ nguyên chỗ đang xem, chỉ kéo về nếu đã lọt ra ngoài.
  useEffect(() => {
    const el = frameRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => apply(viewRef.current));
    ro.observe(el);
    return () => ro.disconnect();
  }, [apply, frameRef, viewRef]);

  const select = useCallback(
    (id: string | null) => {
      setSelected(id);
      // Ghi vào địa chỉ để sửa xong quay lại vẫn đứng ở người này.
      const url = new URL(window.location.href);
      if (id) url.searchParams.set("p", id);
      else url.searchParams.delete("p");
      window.history.replaceState(null, "", url);
      if (id) centerOn(id);
    },
    [centerOn],
  );

  return (
    <div className="relative">
      <div
        ref={frameRef}
        role="group"
        aria-label={t.tree.canvas}
        className="tree-canvas relative h-[calc(100dvh-10.5rem)] min-h-[22rem] overflow-hidden rounded-2xl border border-line select-none md:h-[calc(100dvh-8.75rem)]"
        onClick={(e) => {
          if (selected && !(e.target as Element).closest("button, a")) select(null);
        }}
      >
        {layout.rows.map((r) => (
          <div
            key={r.generation}
            className="tree-row pointer-events-none"
            style={{ "--row-y": r.y - 14, "--row-h": CARD.h + 28 } as React.CSSProperties}
          />
        ))}
        <div className="tree-world" style={{ width: layout.width, height: layout.height }}>
          <svg
            className="tree-lines absolute inset-0 overflow-visible"
            width={layout.width}
            height={layout.height}
            aria-hidden
          >
            {/* Nhánh sáng vẽ sau để nằm trên. */}
            {[...layout.links]
              .map((l) => ({
                l,
                on: Boolean(lit?.blood.has(l.child) && l.parents.some((p) => lit.blood.has(p))),
              }))
              .sort((a, b) => Number(a.on) - Number(b.on))
              .map(({ l, on }) => (
                <path
                  key={l.child}
                  d={elbow(l)}
                  data-lit={on || undefined}
                  className={cn("tree-line", lit && !on && "tree-dim")}
                />
              ))}
            {layout.couples.map((c) => {
              const on = Boolean(lit && lit.all.has(c.a) && lit.all.has(c.b));
              return (
                <g key={`${c.a}|${c.b}`} className={cn(lit && !on && "tree-dim")}>
                  <path
                    d={`M${c.from.x} ${c.from.y}H${c.to.x}`}
                    data-lit={on || undefined}
                    className="tree-line"
                  />
                  <circle
                    cx={c.knot.x}
                    cy={c.knot.y}
                    r={5}
                    fill="var(--paper)"
                    stroke="var(--kim)"
                    strokeWidth={2}
                  />
                </g>
              );
            })}
          </svg>
          {layout.loose ? (
            <p
              className="absolute left-0 text-sm text-muted"
              style={{ top: layout.loose.y - 46, width: Math.max(layout.width, 320) }}
            >
              {t.tree.loose}
            </p>
          ) : null}
          {people.map((p) => {
            const c = layout.cards.get(p.id)!;
            const older =
              canEdit &&
              c.generation === 1 &&
              !(p.fatherId && byId.has(p.fatherId)) &&
              !(p.motherId && byId.has(p.motherId));
            return (
              <div key={p.id}>
                {older ? (
                  <Link
                    href={`/people/new?rel=father&of=${p.id}`}
                    aria-label={fmt(t.tree.olderOf, { name: p.fullName })}
                    draggable={false}
                    className={cn(
                      "absolute inline-flex h-7 items-center justify-center gap-1 rounded-full border border-dashed border-kim/50 bg-paper/70 text-xs font-medium whitespace-nowrap text-kim hover:border-kim hover:bg-kim-soft",
                      lit && !lit.all.has(p.id) && "tree-dim",
                    )}
                    style={{ left: c.x + CARD.w / 2 - 48, top: c.y - 37, width: 96 }}
                  >
                    <Plus className="size-3.5" aria-hidden />
                    {t.tree.older}
                  </Link>
                ) : null}
                <button
                  type="button"
                  data-person={p.id}
                  data-deceased={p.deceased || undefined}
                  aria-pressed={selected?.id === p.id}
                  onClick={() => select(p.id)}
                  onFocus={(e) => {
                    // Đi bằng phím Tab: kéo cây theo nếu thẻ đang ở ngoài khung.
                    if (!e.currentTarget.matches(":focus-visible")) return;
                    const box = frameRef.current!.getBoundingClientRect();
                    const r = e.currentTarget.getBoundingClientRect();
                    if (
                      r.left < box.left ||
                      r.right > box.right ||
                      r.top < box.top ||
                      r.bottom > box.bottom
                    )
                      centerOn(p.id);
                  }}
                  className={cn("tree-card", lit && !lit.all.has(p.id) && "tree-dim")}
                  style={{ left: c.x, top: c.y, width: CARD.w, height: CARD.h }}
                >
                  <span
                    className="tree-avatar size-13 text-xl"
                    data-gender={p.gender ?? undefined}
                    aria-hidden
                  >
                    {p.initial}
                  </span>
                  <span className="mt-2 line-clamp-2 text-[0.9rem] leading-tight font-semibold">
                    {p.fullName}
                  </span>
                  <span
                    className={cn(
                      "mt-1 text-xs leading-snug whitespace-nowrap",
                      p.deceased ? "text-kim" : "text-muted",
                    )}
                  >
                    {p.line}
                  </span>
                </button>
              </div>
            );
          })}
        </div>
        {/* Nhãn đời đứng yên bên trái dù kéo cây đi đâu. */}
        {layout.rows.map((r) => (
          <span
            key={r.generation}
            className="pointer-events-none absolute left-2 -translate-y-1/2 rounded-full bg-paper/80 px-2 py-0.5 text-[0.7rem] font-semibold text-kim"
            style={{
              top: `calc(var(--ty) * 1px + ${r.y - 14} * var(--s) * 1px)`,
            }}
          >
            {fmt(t.tree.generation, { n: r.generation })}
          </span>
        ))}
      </div>

      <div
        className={cn(
          "absolute bottom-3 flex flex-col overflow-hidden rounded-xl border border-line bg-surface-2/95 shadow-lg shadow-black/40",
          selected ? "right-3 max-md:hidden md:right-[22.75rem]" : "right-3",
        )}
      >
        <ZoomButton
          label={t.tree.zoomIn}
          icon={Plus}
          onClick={() => zoomBy(1.35, undefined, true)}
        />
        <ZoomButton
          label={t.tree.zoomOut}
          icon={Minus}
          onClick={() => zoomBy(1 / 1.35, undefined, true)}
        />
        <ZoomButton label={t.tree.fit} icon={Maximize} onClick={() => fit()} />
      </div>

      {people.length >= FINDER_FROM ? (
        <Finder people={people} onPick={select} className={selected ? "max-md:hidden" : ""} />
      ) : null}

      {selected ? (
        <PersonPanel
          key={selected.id}
          person={selected}
          people={people}
          canEdit={canEdit}
          onSelect={select}
          onClose={() => select(null)}
        />
      ) : null}
    </div>
  );
}

function ZoomButton({
  label,
  icon: Icon,
  onClick,
}: {
  label: string;
  icon: LucideIcon;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      onClick={onClick}
      className="grid size-11 place-items-center text-muted hover:bg-line/60 hover:text-ink [&+&]:border-t [&+&]:border-line"
    >
      <Icon className="size-4.5" aria-hidden />
    </button>
  );
}

/** Ô tìm người, gõ không cần dấu. */
function Finder({
  people,
  onPick,
  className,
}: {
  people: TreeCard[];
  onPick: (id: string) => void;
  className: string;
}) {
  const { t } = useI18n();
  const [q, setQ] = useState("");
  const needle = fold(q);
  const hits = needle
    ? people.filter((p) => fold(`${p.fullName} ${p.nickname ?? ""}`).includes(needle)).slice(0, 8)
    : [];
  const pick = (id: string) => {
    setQ("");
    onPick(id);
  };
  return (
    <form
      className={cn(
        "absolute top-3 right-3 left-3 md:top-auto md:right-auto md:bottom-3 md:flex md:w-72 md:flex-col-reverse",
        className,
      )}
      onSubmit={(e) => {
        e.preventDefault();
        if (hits[0]) pick(hits[0].id);
      }}
      onKeyDown={(e) => {
        if (e.key === "Escape") setQ("");
      }}
    >
      <label className="relative block">
        <Search
          className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted"
          aria-hidden
        />
        <input
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder={t.tree.find}
          aria-label={t.tree.find}
          className="w-full rounded-xl border border-line bg-surface-2/95 py-2 pr-3 pl-9 text-base shadow-lg shadow-black/40 md:text-sm"
        />
      </label>
      {needle ? (
        <ul className="my-1.5 overflow-hidden rounded-xl border border-line bg-surface-2 text-sm shadow-xl shadow-black/50">
          {hits.map((p) => (
            <li key={p.id}>
              <button
                type="button"
                onClick={() => pick(p.id)}
                className="block w-full px-3 py-2.5 text-left hover:bg-line/60"
              >
                <span className="font-medium">{p.fullName}</span>
                <span className="ml-2 text-xs text-muted">{p.nickname ?? p.line}</span>
              </button>
            </li>
          ))}
          {hits.length ? null : <li className="px-3 py-2.5 text-muted">{t.tree.notFound}</li>}
        </ul>
      ) : null}
    </form>
  );
}
