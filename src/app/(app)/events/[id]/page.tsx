import Link from "next/link";
import { notFound } from "next/navigation";
import { HttpError } from "@/lib/http";
import { currentUser } from "@/lib/session";
import { EventForm } from "@/components/event-form";
import { DeleteEventButton } from "@/components/delete-event-button";
import { EventAssist } from "@/components/event-assist";
import { nextOccurrence } from "@/core/recurrence";
import { eventToFormValues } from "@/modules/events/form-values";
import { getEvent, toAgendaEvent } from "@/modules/events/service";
import { deleteEventAction, saveEventAction } from "../actions";

export const metadata = { title: "Sửa sự kiện" };

export default async function EditEventPage({ params, searchParams }: PageProps<"/events/[id]">) {
  const user = await currentUser();
  const { id } = await params;
  const { saved } = await searchParams;
  const event = await getEvent(user.id, id).catch((err) => {
    if (err instanceof HttpError && err.status === 404) notFound();
    throw err;
  });

  return (
    <div className="mx-auto max-w-xl">
      <Link href="/events" className="text-sm text-muted hover:text-ink">
        ‹ Sự kiện
      </Link>
      <h1 className="mt-2 mb-6 text-2xl font-bold">{event.title}</h1>
      {saved ? (
        <p role="status" className="mb-6 rounded-lg bg-kim-soft p-3 text-sm">
          Đã lưu sự kiện.
        </p>
      ) : null}
      <EventForm
        key={event.updatedAt.toISOString()}
        action={saveEventAction}
        initial={eventToFormValues(event)}
        id={event.id}
        today={user.today}
      />
      <div className="mt-10">
        <EventAssist
          eventId={event.id}
          year={nextOccurrence(toAgendaEvent(event), user.today)?.date.year ?? null}
          ai={user.ai}
        />
      </div>
      <div className="mt-10 border-t border-line pt-6">
        <DeleteEventButton action={deleteEventAction.bind(null, event.id)} title={event.title} />
      </div>
    </div>
  );
}
