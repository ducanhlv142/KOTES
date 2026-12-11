import Link from "next/link";
import { Plus } from "lucide-react";
import { currentUser } from "@/lib/session";
import { listPeople } from "@/modules/people/service";
import { buildTree, displayName, type TreeNode } from "@/modules/people/derive";
import { lunarMonthName } from "@/lib/vi";
import { listFamilies } from "@/modules/family/service";

export const metadata = { title: "Gia phả" };

type Person = Awaited<ReturnType<typeof listPeople>>[number];

function dates(p: Person) {
  const parts: string[] = [];
  if (p.birthYear) parts.push(`sinh ${p.birthYear}`);
  if (p.deathDay && p.deathMonth) {
    const d =
      p.deathCalendar === "solar"
        ? `${p.deathDay}/${p.deathMonth}`
        : `${p.deathDay} ${lunarMonthName(p.deathMonth, p.deathIsLeap)} âm`;
    parts.push(`mất ${d}${p.deathYear ? ` năm ${p.deathYear}` : ""}`);
  }
  return parts.join(", ");
}

function Branch({ nodes, spouses }: { nodes: TreeNode<Person>[]; spouses: Map<string, Person> }) {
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
              {spouse ? <span className="text-muted"> và {displayName(spouse)}</span> : null}
              <span className="ml-2 text-sm text-muted">{dates(n.person)}</span>
            </Link>
            {n.children.length ? <Branch nodes={n.children} spouses={spouses} /> : null}
          </li>
        );
      })}
    </ul>
  );
}

export default async function PeoplePage() {
  const user = await currentUser();
  const [people, families] = await Promise.all([listPeople(user.id), listFamilies(user.id)]);
  const spouses = new Map(people.map((p) => [p.id, p]));
  const scopes = [
    { id: null as string | null, name: "Riêng tôi" },
    ...families.map((f) => ({ id: f.id, name: `Nhóm ${f.name}` })),
  ];

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Gia phả</h1>
        <Link
          href="/people/new"
          className="inline-flex items-center gap-1.5 rounded-lg bg-son px-4 py-2 text-sm font-semibold text-white"
        >
          <Plus className="size-4" aria-hidden />
          Thêm người
        </Link>
      </div>
      <p className="text-sm text-muted">
        Ghi ngày sinh, ngày mất của người thân. KOTES tự tạo sinh nhật và ngày giỗ, nhắc cả nhà khi
        tới ngày.
      </p>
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
            <Branch nodes={tree} spouses={spouses} />
          </section>
        );
      })}
      {people.length === 0 ? (
        <p className="rounded-xl bg-surface p-8 text-center text-sm text-muted">
          Chưa có ai. Bắt đầu từ ông bà hoặc cha mẹ.
        </p>
      ) : null}
    </div>
  );
}
