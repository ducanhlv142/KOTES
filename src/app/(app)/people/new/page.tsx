import Link from "next/link";
import { currentUser } from "@/lib/session";
import { PersonForm } from "@/components/person-form";
import { listPeople } from "@/modules/people/service";
import { displayName } from "@/modules/people/derive";
import { personToValues } from "@/modules/people/form-values";
import { writableFamilies } from "@/modules/family/queries";
import { savePersonAction } from "../actions";
import { getI18n, titleOf } from "@/i18n/server";

export const generateMetadata = titleOf("newPerson");

export default async function NewPersonPage() {
  const { t } = await getI18n();
  const user = await currentUser();
  const [people, families] = await Promise.all([listPeople(user.id), writableFamilies(user.id)]);
  return (
    <div className="mx-auto max-w-xl">
      <Link href="/people" className="text-sm text-muted hover:text-ink">
        {t.people.back}
      </Link>
      <h1 className="mt-2 mb-6 text-2xl font-bold">{t.meta.newPerson}</h1>
      <PersonForm
        action={savePersonAction}
        initial={personToValues(null)}
        people={people.map((p) => ({ id: p.id, name: displayName(p), familyId: p.familyId }))}
        families={families}
      />
    </div>
  );
}
