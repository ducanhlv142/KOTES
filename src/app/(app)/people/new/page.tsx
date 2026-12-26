import Link from "next/link";
import { PersonForm } from "@/components/person-form";
import { fmt } from "@/i18n/format";
import { getI18n, titleOf } from "@/i18n/server";
import { currentUser } from "@/lib/session";
import { writableFamilies } from "@/modules/family/queries";
import { personOptions, personToValues } from "@/modules/people/form-values";
import { isRelation, prefillFor } from "@/modules/people/kinship";
import { listPeople } from "@/modules/people/service";
import { savePersonAction } from "../actions";

export const generateMetadata = titleOf("newPerson");

export default async function NewPersonPage({ searchParams }: PageProps<"/people/new">) {
  const { t } = await getI18n();
  const user = await currentUser();
  const { rel, of, family } = await searchParams;
  const [people, families] = await Promise.all([listPeople(user.id), writableFamilies(user.id)]);
  const from = isRelation(rel) ? people.find((p) => p.id === of) : undefined;

  const initial = personToValues(
    null,
    from ? (from.familyId ?? "") : families.some((f) => f.id === family) ? String(family) : "",
  );
  let title = t.meta.newPerson;
  if (from && isRelation(rel)) {
    const scope = people.filter((p) => p.familyId === from.familyId);
    const pre = prefillFor(rel, from, scope);
    Object.assign(initial, {
      gender: pre.gender ?? "",
      fatherId: pre.fatherId ?? "",
      motherId: pre.motherId ?? "",
      spouseId: pre.spouseId ?? "",
      childIds: pre.childIds,
      // Con đã mất thì cha mẹ gần như chắc chắn cũng đã mất.
      dead: (rel === "father" || rel === "mother") && from.deceased,
    });
    title = fmt(
      {
        father: t.tree.newFatherOf,
        mother: t.tree.newMotherOf,
        spouse: t.tree.newSpouseOf,
        child: t.tree.newChildOf,
        sibling: t.tree.newSiblingOf,
      }[rel],
      { name: from.fullName },
    );
  }
  return (
    <div className="mx-auto max-w-xl">
      <Link
        href={from ? `/people?p=${from.id}` : "/people"}
        className="text-sm text-muted hover:text-ink"
      >
        {t.people.back}
      </Link>
      <h1 className="mt-2 mb-6 text-2xl font-bold">{title}</h1>
      <PersonForm
        action={savePersonAction}
        initial={initial}
        people={personOptions(people)}
        families={families}
      />
    </div>
  );
}
