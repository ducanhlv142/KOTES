"use client";

import Link from "next/link";
import { useEffect, useRef, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { Pencil, Plus, X } from "lucide-react";
import { useI18n } from "@/i18n/client";
import { spousesOf, type Relation } from "@/modules/people/kinship";
import type { DateText, TreeCard } from "@/modules/people/tree-view";

/** Bảng chi tiết một người: bên phải trên máy tính, trượt từ dưới lên trên điện thoại. */
export function PersonPanel({
  person: p,
  people,
  canEdit,
  onSelect,
  onClose,
}: {
  person: TreeCard;
  people: TreeCard[];
  canEdit: boolean;
  onSelect: (id: string) => void;
  onClose: () => void;
}) {
  const { t } = useI18n();
  const phone = usePhone();
  const panel = useRef<HTMLElement>(null);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [onClose]);
  // Đóng bảng thì trả con trỏ bàn phím về thẻ vừa xem.
  useEffect(() => {
    const el = panel.current;
    return () => {
      if (el?.contains(document.activeElement))
        document.querySelector<HTMLElement>(`[data-person="${CSS.escape(p.id)}"]`)?.focus();
    };
  }, [p.id]);

  const byId = new Map(people.map((x) => [x.id, x]));
  const pick = (ids: (string | null)[]) =>
    ids.flatMap((id) => (id && byId.has(id) ? [byId.get(id)!] : []));
  const older = pick([p.fatherId, p.motherId]);
  const siblings = people.filter(
    (x) =>
      x.id !== p.id &&
      ((p.fatherId && x.fatherId === p.fatherId) || (p.motherId && x.motherId === p.motherId)),
  );
  const groups = [
    { label: t.tree.parents, list: older },
    { label: t.tree.spouses, list: pick(spousesOf(p.id, people)) },
    { label: t.tree.siblings, list: siblings },
    {
      label: t.tree.children,
      list: people.filter((x) => x.fatherId === p.id || x.motherId === p.id),
    },
  ].filter((g) => g.list.length);
  const adds: [Relation, string][] = [
    ...(!p.fatherId ? ([["father", t.tree.father]] as [Relation, string][]) : []),
    ...(!p.motherId ? ([["mother", t.tree.mother]] as [Relation, string][]) : []),
    ["spouse", t.tree.spouse],
    ["child", t.tree.child],
    ...(older.length ? ([["sibling", t.tree.sibling]] as [Relation, string][]) : []),
  ];

  const body = (
    <aside
      ref={panel}
      aria-label={p.fullName}
      className="tree-panel fixed inset-x-0 bottom-0 z-40 max-h-[52dvh] overflow-y-auto overscroll-contain rounded-t-3xl border border-line bg-surface p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] shadow-2xl shadow-black md:absolute md:inset-x-auto md:inset-y-2 md:right-2 md:z-10 md:max-h-none md:w-[21rem] md:rounded-2xl"
    >
      <div className="flex items-start gap-3.5">
        <span
          className="tree-avatar size-14 text-2xl"
          data-gender={p.gender ?? undefined}
          aria-hidden
        >
          {p.initial}
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="text-lg leading-snug font-bold">{p.fullName}</h2>
          {p.nickname ? <p className="text-sm text-muted">{p.nickname}</p> : null}
          <p className={p.deceased ? "mt-0.5 text-sm text-kim" : "mt-0.5 text-sm text-muted"}>
            {p.line}
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label={t.tree.close}
          className="-mt-1.5 -mr-2 grid size-10 shrink-0 place-items-center rounded-full text-muted hover:bg-surface-2 hover:text-ink"
        >
          <X className="size-5" aria-hidden />
        </button>
      </div>

      <dl className="mt-5 grid grid-cols-[auto_1fr] gap-x-4 gap-y-3 text-sm">
        {p.death ? <DateRow label={t.tree.death} value={p.death} /> : null}
        <DateRow label={t.tree.birth} value={p.birth} />
        {p.age ? <DateRow label={t.tree.age} value={{ main: p.age, sub: null }} /> : null}
        {p.next ? (
          <>
            <dt className="text-muted">{p.deceased ? t.tree.nextMemorial : t.tree.nextBirthday}</dt>
            <dd>
              <Link
                href={p.next.href}
                className="font-medium text-accent-ink underline underline-offset-4"
              >
                {p.next.date}
              </Link>
              <span className="block text-muted">{p.next.countdown}</span>
            </dd>
          </>
        ) : null}
      </dl>
      {p.needsDeathDate ? (
        <p className="mt-3 rounded-lg bg-kim-soft px-3 py-2 text-sm">{t.tree.deathMissing}</p>
      ) : null}

      {groups.map((g) => (
        <div key={g.label} className="mt-5">
          <h3 className="text-sm text-muted">{g.label}</h3>
          <div className="mt-1.5 flex flex-wrap gap-2">
            {g.list.map((x) => (
              <button
                key={x.id}
                type="button"
                onClick={() => onSelect(x.id)}
                className="inline-flex items-center gap-2 rounded-full bg-surface-2 py-1 pr-3 pl-1 text-left text-sm hover:bg-line"
              >
                <span
                  className="tree-avatar size-7 text-xs"
                  data-gender={x.gender ?? undefined}
                  aria-hidden
                >
                  {x.initial}
                </span>
                {x.fullName}
              </button>
            ))}
          </div>
        </div>
      ))}

      {canEdit ? (
        <>
          <h3 className="mt-6 text-sm text-muted">{t.tree.addTitle}</h3>
          <div className="mt-1.5 grid grid-cols-2 gap-2">
            {adds.map(([rel, label]) => (
              <Link
                key={rel}
                href={`/people/new?rel=${rel}&of=${p.id}`}
                className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-dashed border-line px-3 text-sm font-medium hover:border-kim hover:text-kim"
              >
                <Plus className="size-4 shrink-0" aria-hidden />
                {label}
              </Link>
            ))}
          </div>
          <Link
            href={`/people/${p.id}`}
            className="mt-4 flex items-center justify-center gap-2 rounded-lg bg-surface-2 py-2.5 text-sm font-semibold hover:bg-line"
          >
            <Pencil className="size-4" aria-hidden />
            {t.tree.edit}
          </Link>
        </>
      ) : null}
    </aside>
  );
  // Điện thoại: gắn thẳng vào <body>, vì khung trang có hiệu ứng nên "fixed" bên trong bị nhốt trong khung.
  return phone ? createPortal(body, document.body) : body;
}

const PHONE = "(max-width: 47.99rem)";
const watchPhone = (change: () => void) => {
  const m = window.matchMedia(PHONE);
  m.addEventListener("change", change);
  return () => m.removeEventListener("change", change);
};
const usePhone = () =>
  useSyncExternalStore(
    watchPhone,
    () => window.matchMedia(PHONE).matches,
    () => false,
  );

function DateRow({ label, value }: { label: string; value: DateText }) {
  return (
    <>
      <dt className="text-muted">{label}</dt>
      <dd className="font-medium">
        {value.main}
        {value.sub ? <span className="block font-normal text-muted">{value.sub}</span> : null}
      </dd>
    </>
  );
}
