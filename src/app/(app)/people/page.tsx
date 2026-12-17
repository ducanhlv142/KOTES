import Link from "next/link";
import { Plus } from "lucide-react";
import { currentUser } from "@/lib/session";
import { listPeople } from "@/modules/people/service";
import { buildTree, displayName, type TreeNode } from "@/modules/people/derive";
import type { CalendarText } from "@/core/i18n";
import type { Messages } from "@/i18n/messages";
import { fmt } from "@/i18n/format";
import { listFamilies } from "@/modules/family/service";
import { getI18n, titleOf } from "@/i18n/server";

export const generateMetadata = titleOf("people");

type Person = Awaited<ReturnType<typeof listPeople>>[number];

function dates(p: Person, t: Messages, cal: CalendarText) {
  const parts: string[] = [];
  if (p.birthYear) parts.push(fmt(t.people.born, { year: p.birthYear }));
  if (p.deathDay && p.deathMonth) {
    const d =
      p.deathCalendar === "solar"
        ? `${p.deathDay}/${p.deathMonth}`
        : `${cal.lunar({ day: p.deathDay, month: p.deathMonth, year: p.deathYear ?? 0, isLeap: p.deathIsLeap })} ${cal.lunarTag}`;
    parts.push(
      fmt(t.people.died, { date: d }) +
        (p.deathYear ? fmt(t.people.diedYear, { year: p.deathYear }) : ""),
    );
  }
  return parts.join(", ");
}

function Branch({
  nodes,
  spouses,
  t,
  cal,
}: {
  nodes: TreeNode<Person>[];
  spouses: Map<string, Person>;
  t: Messages;
  cal: CalendarText;
}) {
  return (
    <ul className="space-y-1 border-l border-line pl-4 first:border-l-0 first:pl-0">
      {nodes.map((n) => {
        const spouse = n.person.spouseId ? spouses.get(n.person.spouseId) : undefined;
        return (
          <li key={n.person.id}>
            <Link
              href={`/people/${n.person.id}`}
              className="inline-block rounded-md px-2 py-1 hover:bg-surface"
            >
              <span className={n.person.deathDay ? "font-semibold text-muted" : "font-semibold"}>
                {displayName(n.person)}
              </span>
              {spouse ? (
                <span className="text-muted">
                  {fmt(t.people.and, { name: displayName(spouse) })}
                </span>
              ) : null}
              <span className="ml-2 text-sm text-muted">{dates(n.person, t, cal)}</span>
            </Link>
            {n.children.length ? (
              <Branch nodes={n.children} spouses={spouses} t={t} cal={cal} />
            ) : null}
          </li>
        );
      })}
    </ul>
  );
}

export default async function PeoplePage() {
  const user = await currentUser();
  const { t, cal } = await getI18n();
  const [people, families] = await Promise.all([listPeople(user.id), listFamilies(user.id)]);
  const spouses = new Map(people.map((p) => [p.id, p]));
  const scopes = [
    { id: null as string | null, name: t.people.mine },
    ...families.map((f) => ({ id: f.id, name: fmt(t.people.group, { name: f.name }) })),
  ];

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">{t.people.title}</h1>
        <Link
          href="/people/new"
          className="btn-primary inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-sm font-semibold text-white"
        >
          <Plus className="size-4" aria-hidden />
          {t.people.add}
        </Link>
      </div>
      <p className="text-sm text-muted">{t.people.intro}</p>
      {scopes.map((s) => {
        const list = people.filter((p) => p.familyId === s.id);
        if (!list.length) return null;
        // Vợ/chồng đã hiện cạnh người kia (người có cha mẹ hoặc con trong cây) thì không lặp thành gốc riêng.
        const full = buildTree(list);
        const hasKids = new Set(full.filter((n) => n.children.length).map((n) => n.person.id));
        const tree = full.filter(
          (n) =>
            n.children.length > 0 ||
            !list.some(
              (p) => p.spouseId === n.person.id && (p.fatherId || p.motherId || hasKids.has(p.id)),
            ),
        );
        return (
          <section key={s.id ?? "me"} className="rounded-xl bg-surface p-5">
            <h2 className="mb-3 font-bold">{s.name}</h2>
            <Branch nodes={tree} spouses={spouses} t={t} cal={cal} />
          </section>
        );
      })}
      {people.length === 0 ? (
        <p className="rounded-xl bg-surface p-8 text-center text-sm text-muted">{t.people.empty}</p>
      ) : null}
    </div>
  );
}
