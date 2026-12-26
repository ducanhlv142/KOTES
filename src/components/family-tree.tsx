"use client";

import "@fontsource/charm/latin-700.css";
import "@fontsource/charm/vietnamese-700.css";
import "@fontsource/alegreya/latin-700.css";
import "@fontsource/alegreya/vietnamese-700.css";
import Link from "next/link";
import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Maximize, Minus, Palette, Plus, Search, type LucideIcon } from "lucide-react";
import { saveTreeLookAction } from "@/app/(app)/people/actions";
import { PersonPanel } from "@/components/person-panel";
import { LEAF } from "@/components/tree-art";
import { TreeLookPanel } from "@/components/tree-look-panel";
import { TreePoster, type PosterText } from "@/components/tree-poster";
import { usePanZoom } from "@/components/use-pan-zoom";
import { useI18n } from "@/i18n/client";
import { fmt } from "@/i18n/format";
import { fold } from "@/lib/fold";
import { cn } from "@/lib/utils";
import { couplesOf } from "@/modules/people/kinship";
import { growUp, growsUp, posterBox, type TreeLook } from "@/modules/people/looks";
import { CARD, layoutTree, type TreeLayout } from "@/modules/people/tree-layout";
import type { TreeCard } from "@/modules/people/tree-view";

/** Khoảng hở giữa bức tranh và mép khung. */
const EDGE = 12;
const DESKTOP = 768;
const PANEL_W = 352;
/** Phần chiều cao màn hình mà bảng chi tiết được chiếm trên điện thoại (khớp max-h của PersonPanel). */
const SHEET = 0.52;

const FINDER_FROM = 10;
/** Điện thoại: ô tìm người nằm ngang cả khung nên tranh phải bắt đầu bên dưới nó. */
const topRoom = (count: number) =>
  count >= FINDER_FROM && window.innerWidth < DESKTOP ? 70 : EDGE;

/** Giữa đôi (hoặc người) đời 1 của cây lớn nhất: chỗ mở mắt nhìn đầu tiên, và chỗ thân đa mọc lên. */
function rootOf(layout: TreeLayout): { x: number; y: number } | null {
  const first = [...layout.cards].filter(([, c]) => c.generation === 1);
  if (!first.length) return null;
  const [id, c] = first.reduce((a, b) => (b[1].x < a[1].x ? b : a));
  const pair = layout.couples.find((k) => k.a === id || k.b === id);
  return { x: pair ? pair.knot.x : c.x + CARD.w / 2, y: c.y + CARD.h };
}

/** Cành cây: cong mềm từ chỗ cha mẹ lên con. */
function branch({ from, to, busY }: TreeLayout["links"][number]): string {
  const dir = Math.sign(to.y - from.y) || 1;
  const e = busY - dir * 30;
  const rise = to.y - e;
  return `M${from.x} ${from.y}V${e}C${from.x} ${e + rise * 0.62} ${to.x} ${e + rise * 0.38} ${to.x} ${to.y}`;
}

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
  initialLook,
  text,
  customTitle,
  familyId,
}: {
  people: TreeCard[];
  canEdit: boolean;
  initialId: string | null;
  initialLook: TreeLook;
  text: PosterText;
  customTitle: string | null;
  familyId: string | null;
}) {
  const { t } = useI18n();
  const [look, setLook] = useState(initialLook);
  const [choosing, setChoosing] = useState(false);
  const posterId = useId();
  const up = growsUp(look);
  const layout = useMemo(() => {
    const l = layoutTree(people);
    return up ? growUp(l, CARD.h) : l;
  }, [people, up]);
  const box = useMemo(() => posterBox(layout, look), [layout, look]);
  const root = useMemo(() => rootOf(layout), [layout]);
  const byId = useMemo(() => new Map(people.map((p) => [p.id, p])), [people]);
  const [selectedId, setSelected] = useState(initialId);
  const selected = selectedId ? (byId.get(selectedId) ?? null) : null;
  const lit = useMemo(
    () => (selected && layout.links.length ? lineageOf(selected.id, people) : null),
    [selected, layout, people],
  );
  const { frameRef, viewRef, apply, zoomBy } = usePanZoom(box);

  /** Phần khung còn nhìn thấy khi bảng bên cạnh (hoặc bảng trượt từ đáy) đang mở. */
  const room = useCallback(
    (panel: boolean) => {
      const el = frameRef.current!;
      const { clientWidth: w, clientHeight: h } = el;
      if (!panel) return { w, h };
      if (window.innerWidth >= DESKTOP) return { w: w - PANEL_W, h };
      const sheet = window.innerHeight * (1 - SHEET) - el.getBoundingClientRect().top;
      return { w, h: Math.min(h, Math.max(sheet, 140)) };
    },
    [frameRef],
  );

  /** Đưa một người vào giữa phần khung nhìn thấy được. */
  const centerOn = useCallback(
    (id: string, smooth = true, zoom?: number) => {
      const c = layout.cards.get(id);
      if (!frameRef.current || !c) return;
      const s = zoom ?? Math.max(viewRef.current.s, 0.75);
      const { w, h } = room(true);
      apply({ s, x: w / 2 - (c.x + CARD.w / 2) * s, y: h / 2 - (c.y + CARD.h / 2) * s }, smooth);
    },
    [apply, layout, room, frameRef, viewRef],
  );

  /** Thu cho vừa cả bức tranh. */
  const fit = useCallback(
    (smooth = true, panel = false) => {
      if (!frameRef.current) return;
      const { w, h } = room(panel);
      const top = panel ? EDGE : topRoom(people.length);
      const s = Math.min(1, (w - EDGE * 2) / box.width, (h - top - EDGE) / box.height);
      apply(
        {
          s,
          x: (w - box.width * s) / 2 - box.x * s,
          y: Math.max(top, (h + top - EDGE - box.height * s) / 2) - box.y * s,
        },
        smooth,
      );
    },
    [apply, box, people.length, room, frameRef],
  );

  const placed = useRef(false);
  useLayoutEffect(() => {
    if (placed.current) return;
    placed.current = true;
    if (initialId && layout.cards.has(initialId)) return centerOn(initialId, false, 0.9);
    fit(false);
    // Thu cho vừa mà không đọc được chữ thì bắt đầu từ cụ tổ, phóng vừa mắt, vẫn thấy tên dòng họ.
    const wide = window.innerWidth >= DESKTOP;
    if (viewRef.current.s >= (wide ? 0.55 : 0.5) || !root) return;
    const { w, h } = room(false);
    const s = wide ? 0.72 : 0.56;
    apply({
      s,
      x: w / 2 - root.x * s,
      y: up ? h - EDGE - (box.y + box.height) * s : topRoom(people.length) - box.y * s,
    });
  }, [
    apply,
    box,
    centerOn,
    fit,
    initialId,
    layout,
    people.length,
    room,
    root,
    up,
    frameRef,
    viewRef,
  ]);

  // Vừa đổi kiểu: thu lại cho thấy cả bức tranh mới.
  const shownLook = useRef(initialLook);
  useEffect(() => {
    if (shownLook.current === look) return;
    shownLook.current = look;
    fit(false, true);
  }, [look, fit]);
  const pickLook = useCallback((next: TreeLook) => {
    setLook(next);
    // Lưu không được thì lần này vẫn xem được, chỉ là lần sau về kiểu cũ.
    void saveTreeLookAction(next).catch(() => {});
  }, []);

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
      setChoosing(false);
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
        data-look={look}
        className="tree-canvas tree-skin relative h-[calc(100dvh-10.5rem)] min-h-[22rem] overflow-hidden rounded-2xl border border-line select-none md:h-[calc(100dvh-8.75rem)]"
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
            className="tree-poster pointer-events-none absolute overflow-visible"
            style={{ left: box.x, top: box.y }}
            width={box.width}
            height={box.height}
            viewBox={`${box.x} ${box.y} ${box.width} ${box.height}`}
            aria-hidden
          >
            <TreePoster
              look={look}
              box={box}
              text={text}
              root={root ?? { x: layout.width / 2, y: layout.height }}
              id={posterId}
            />
          </svg>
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
                <g key={l.child} className={cn(lit && !on && "tree-dim")}>
                  <path
                    d={up ? branch(l) : elbow(l)}
                    data-lit={on || undefined}
                    className="tree-line"
                    style={
                      up
                        ? ({
                            "--lw": Math.max(3.5, 13 - 2.4 * layout.cards.get(l.child)!.generation),
                          } as React.CSSProperties)
                        : undefined
                    }
                  />
                  {up ? (
                    <path
                      d={`${LEAF}`}
                      className="tree-leaf"
                      transform={`translate(${l.to.x} ${l.to.y + 20}) rotate(${l.to.x < l.from.x ? -58 : 58})`}
                    />
                  ) : null}
                </g>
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
                    fill="var(--knot)"
                    stroke="var(--tlit)"
                    strokeWidth={2}
                  />
                </g>
              );
            })}
          </svg>
          {layout.loose ? (
            <p
              className="absolute left-0 text-sm font-medium text-(--tnote)"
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
                      "absolute inline-flex h-7 items-center justify-center gap-1 rounded-full border border-dashed border-kim/60 bg-paper/85 text-xs font-medium whitespace-nowrap text-kim hover:border-kim hover:bg-kim-soft",
                      lit && !lit.all.has(p.id) && "tree-dim",
                    )}
                    style={{
                      left: c.x + CARD.w / 2 - 48,
                      top: up ? c.y + CARD.h + 9 : c.y - 37,
                      width: 96,
                    }}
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
                  <span className="tree-name mt-1.5 line-clamp-2 pb-0.5 leading-[1.22]">
                    {p.fullName}
                  </span>
                  <span className="tree-sub mt-1 text-xs leading-snug whitespace-nowrap">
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
          selected || choosing ? "right-3 max-md:hidden md:right-[22.75rem]" : "right-3",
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
        <Finder
          people={people}
          onPick={select}
          className={selected || choosing ? "max-md:hidden" : ""}
        />
      ) : null}

      {selected || choosing ? null : (
        <button
          type="button"
          data-look-button
          onClick={() => {
            setChoosing(true);
            fit(true, true);
          }}
          className="absolute bottom-3 left-3 inline-flex h-11 items-center gap-2 rounded-xl border border-line bg-surface-2/95 px-3.5 text-sm font-semibold shadow-lg shadow-black/40 hover:border-kim hover:text-kim md:top-3 md:right-3 md:bottom-auto md:left-auto md:h-10"
        >
          <Palette className="size-4 text-kim" aria-hidden />
          {t.tree.look}
        </button>
      )}
      {choosing ? (
        <TreeLookPanel
          look={look}
          text={text}
          customTitle={customTitle}
          familyId={familyId}
          canRename={canEdit}
          onPick={pickLook}
          onClose={() => setChoosing(false)}
        />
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
        "absolute top-3 right-3 left-3 md:top-auto md:right-auto md:bottom-3 md:flex md:w-44 md:flex-col-reverse md:focus-within:w-72",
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
