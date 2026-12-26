import Link from "next/link";
import { ListTree, Network, Plus } from "lucide-react";
import { FamilyTree } from "@/components/family-tree";
import { fmt } from "@/i18n/format";
import { getI18n, titleOf } from "@/i18n/server";
import { currentUser } from "@/lib/session";
import { cn } from "@/lib/utils";
import { listEvents } from "@/modules/events/service";
import { writableFamilies } from "@/modules/family/queries";
import { listFamilies } from "@/modules/family/service";
import { buildTree, type TreeNode } from "@/modules/people/derive";
import { spousesOf } from "@/modules/people/kinship";
import { listPeople, treeSettings } from "@/modules/people/service";
import { clanName } from "@/modules/people/looks";
import { layoutTree } from "@/modules/people/tree-layout";
import { treeCards, type TreeCard } from "@/modules/people/tree-view";

export const generateMetadata = titleOf("people");

type Row = Awaited<ReturnType<typeof listPeople>>[number];

export default async function PeoplePage({ searchParams }: PageProps<"/people">) {
  const user = await currentUser();
  const { t, cal } = await getI18n();
  const { p, tree, view } = await searchParams;
  const [people, families, writable, events, settings] = await Promise.all([
    listPeople(user.id),
    listFamilies(user.id),
    writableFamilies(user.id),
    listEvents(user.id),
    treeSettings(user.id),
  ]);
  const focus = people.find((x) => x.id === p) ?? null;
  const scopes = [
    { id: "", name: t.people.mine },
    ...families.map((f) => ({ id: f.id, name: fmt(t.people.group, { name: f.name }) })),
  ]
    .map((s) => ({ ...s, people: people.filter((x) => (x.familyId ?? "") === s.id) }))
    .filter((s) => s.people.length);
  // Mở đúng cây của người đang xem, không thì cây được chọn, không thì cây đông người nhất.
  const scope =
    scopes.find((s) => s.id === (focus ? (focus.familyId ?? "") : tree)) ??
    [...scopes].sort((a, b) => b.people.length - a.people.length)[0];
  const list = view === "list";
  const canEdit = !scope?.id || writable.some((f) => f.id === scope.id);
  const href = (o: { tree?: string; list?: boolean }) => {
    const q = new URLSearchParams({ tree: o.tree ?? scope?.id ?? "" });
    if (o.list ?? list) q.set("view", "list");
    return `/people?${q}`;
  };
  const add = (
    <Link
      href={scope?.id && canEdit ? `/people/new?family=${scope.id}` : "/people/new"}
      className="btn-primary inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-sm font-semibold text-white"
    >
      <Plus className="size-4" aria-hidden />
      {t.people.add}
    </Link>
  );

  if (!scope)
    return (
      <div className="mx-auto max-w-3xl">
        <h1 className="mb-5 text-2xl font-bold">{t.people.title}</h1>
        <EmptyTree title={t.tree.emptyTitle} text={t.tree.emptyText} action={add} />
      </div>
    );

  const cards = treeCards(scope.people, events, user.today, t, cal);
  const customTitle = settings.titleOf(scope.id || null);
  // Chưa đặt tên thì lấy họ của người đứng đầu đời 1.
  const placed = layoutTree(cards).cards;
  const elders = cards.filter((c) => (placed.get(c.id)?.generation ?? 0) <= 1);
  const clan = clanName(
    elders.some((c) => placed.get(c.id)?.generation === 1)
      ? elders.filter((c) => placed.get(c.id)?.generation === 1)
      : elders,
    cards,
  );
  return (
    <div className={list ? "mx-auto max-w-3xl" : "tree-wide"}>
      <div className="mb-4 flex flex-wrap items-center gap-x-2.5 gap-y-3 sm:gap-x-4">
        <h1 className="mr-auto text-2xl font-bold">{t.people.title}</h1>
        <div className="flex rounded-lg border border-line bg-surface p-0.5 text-sm">
          {(
            [
              [false, t.tree.viewTree, Network],
              [true, t.tree.viewList, ListTree],
            ] as const
          ).map(([isList, label, Icon]) => (
            <Link
              key={label}
              href={href({ list: isList })}
              aria-current={list === isList ? "page" : undefined}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-md px-2.5 py-2 font-medium sm:px-3 sm:py-1.5",
                list === isList ? "bg-surface-2 text-ink" : "text-muted hover:text-ink",
              )}
            >
              <Icon className="size-4" aria-hidden />
              <span className="max-sm:sr-only">{label}</span>
            </Link>
          ))}
        </div>
        {canEdit ? add : null}
        {scopes.length > 1 ? (
          <nav className="flex w-full gap-2 overflow-x-auto pb-1" aria-label={t.person.treeOf}>
            {scopes.map((s) => (
              <Link
                key={s.id}
                href={href({ tree: s.id })}
                aria-current={s.id === scope.id ? "page" : undefined}
                className={cn(
                  "shrink-0 rounded-full border px-3 py-1.5 text-sm",
                  s.id === scope.id
                    ? "border-accent/60 bg-accent/15 font-semibold text-accent-ink"
                    : "border-line text-muted hover:text-ink",
                )}
              >
                {s.name}
              </Link>
            ))}
          </nav>
        ) : null}
      </div>
      {list ? (
        <div className="rounded-xl bg-surface p-5">
          <Branch nodes={roots(scope.people)} cards={cards} />
        </div>
      ) : (
        // key: đổi cây hay thêm bớt người thì xếp lại từ đầu.
        <FamilyTree
          key={`${scope.id}:${focus?.id ?? ""}:${cards.length}`}
          people={cards}
          canEdit={canEdit}
          initialId={focus?.id ?? null}
          initialLook={settings.look}
          text={{
            caption: t.people.title,
            title: customTitle ?? (clan ? fmt(t.tree.clan, { name: clan }) : t.tree.ourFamily),
            verses: [t.tree.verse1, t.tree.verse2],
          }}
          customTitle={customTitle}
          familyId={scope.id || null}
        />
      )}
    </div>
  );
}

/** Vợ/chồng đã hiện cạnh người kia (người có cha mẹ hoặc con trong cây) thì không lặp thành gốc riêng. */
function roots(list: Row[]): TreeNode<Row>[] {
  const full = buildTree(list);
  const hasKids = new Set(full.filter((n) => n.children.length).map((n) => n.person.id));
  const byId = new Map(list.map((x) => [x.id, x]));
  return full.filter((n) => {
    if (n.children.length) return true;
    return !spousesOf(n.person.id, list).some((id) => {
      const s = byId.get(id)!;
      return s.fatherId || s.motherId || hasKids.has(s.id) || s.id < n.person.id;
    });
  });
}

function Branch({ nodes, cards }: { nodes: TreeNode<Row>[]; cards: TreeCard[] }) {
  const byId = new Map(cards.map((c) => [c.id, c]));
  const person = (c: TreeCard) => (
    <Link
      href={`/people?p=${c.id}`}
      key={c.id}
      className="rounded-md px-1.5 py-1 hover:bg-surface-2"
    >
      <span className="font-semibold">{c.fullName}</span>
      <span className={cn("ml-2 text-sm", c.deceased ? "text-kim" : "text-muted")}>{c.line}</span>
    </Link>
  );
  return (
    <ul className="space-y-1.5 border-l border-line pl-4 first:border-l-0 first:pl-0">
      {nodes.map((n) => (
        <li key={n.person.id}>
          <div className="flex flex-col items-start sm:flex-row sm:flex-wrap sm:items-baseline sm:gap-x-3">
            {person(byId.get(n.person.id)!)}
            {spousesOf(n.person.id, cards).map((id) => person(byId.get(id)!))}
          </div>
          {n.children.length ? <Branch nodes={n.children} cards={cards} /> : null}
        </li>
      ))}
    </ul>
  );
}

function EmptyTree({
  title,
  text,
  action,
}: {
  title: string;
  text: string;
  action: React.ReactNode;
}) {
  // Ba thẻ trống: một đôi và một người con, đúng dáng cây sẽ có.
  const ghost = "h-24 w-18 rounded-t-full rounded-b-lg border border-dashed border-kim/45";
  return (
    <div className="flex flex-col items-center rounded-2xl bg-surface px-6 py-12 text-center">
      <div className="mb-8 flex flex-col items-center" aria-hidden>
        <div className="flex items-center">
          <div className={ghost} />
          <div className="h-px w-8 bg-kim/45" />
          <div className={ghost} />
        </div>
        <div className="-mt-12 h-20 w-px bg-kim/45" />
        <div className={ghost} />
      </div>
      <h2 className="text-lg font-bold">{title}</h2>
      <p className="mt-2 mb-6 max-w-md text-sm text-muted">{text}</p>
      {action}
    </div>
  );
}
