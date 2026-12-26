"use client";

import Link from "next/link";
import { Pencil, Plus } from "lucide-react";
import { SidePanel } from "@/components/side-panel";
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

  return (
    <SidePanel label={p.fullName} onClose={onClose} returnTo={`[data-person="${p.id}"]`}>
      <div className="flex items-start gap-3.5 pr-9">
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
    </SidePanel>
  );
}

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
