import Link from "next/link";
import { notFound } from "next/navigation";
import { HttpError } from "@/lib/http";
import { currentUser } from "@/lib/session";
import { PersonForm } from "@/components/person-form";
import { ConfirmButton } from "@/components/confirm-button";
import { getPerson, listPeople } from "@/modules/people/service";
import { personOptions, personToValues } from "@/modules/people/form-values";
import { writableFamilies } from "@/modules/family/queries";
import { db } from "@/lib/db";
import { deletePersonAction, savePersonAction } from "../actions";
import { getI18n, titleOf } from "@/i18n/server";
import { fmt } from "@/i18n/format";

export const generateMetadata = titleOf("person");

export default async function PersonPage({ params }: PageProps<"/people/[id]">) {
  const { t } = await getI18n();
  const user = await currentUser();
  const { id } = await params;
  const person = await getPerson(user.id, id).catch((err) => {
    if (err instanceof HttpError && err.status === 404) notFound();
    throw err;
  });
  const [people, families, events] = await Promise.all([
    listPeople(user.id),
    writableFamilies(user.id),
    db.event.findMany({ where: { personId: id }, select: { id: true, title: true } }),
  ]);
  return (
    <div className="mx-auto max-w-xl">
      <Link href={`/people?p=${person.id}`} className="text-sm text-muted hover:text-ink">
        {t.people.back}
      </Link>
      <h1 className="mt-2 mb-2 text-2xl font-bold">{person.fullName}</h1>
      {events.length ? (
        <p className="mb-6 text-sm text-muted">
          {t.people.events}{" "}
          {events.map((e, i) => (
            <span key={e.id}>
              {i ? ", " : ""}
              <Link href={`/events/${e.id}`} className="text-son underline underline-offset-4">
                {e.title}
              </Link>
            </span>
          ))}
        </p>
      ) : (
        <div className="mb-6" />
      )}
      <PersonForm
        action={savePersonAction}
        initial={personToValues(person, "", people)}
        id={person.id}
        people={personOptions(people)}
        families={families}
      />
      <div className="mt-10 border-t border-line pt-6">
        <ConfirmButton
          action={deletePersonAction.bind(null, person.id)}
          message={fmt(t.people.deleteConfirm, { name: person.fullName })}
          label={t.people.delete}
        />
      </div>
    </div>
  );
}
