import Link from "next/link";
import { notFound } from "next/navigation";
import { HttpError } from "@/lib/http";
import { currentUser } from "@/lib/session";
import { EventForm } from "@/components/event-form";
import { DeleteEventButton } from "@/components/delete-event-button";
import { eventToFormValues } from "@/modules/events/form-values";
import { getEvent } from "@/modules/events/service";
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
      <Link href="/events" className="text-muted hover:text-ink text-sm">
        ‹ Sự kiện
      </Link>
      <h1 className="mt-2 mb-6 text-2xl font-bold">{event.title}</h1>
      {saved ? (
        <p role="status" className="bg-kim-soft mb-6 rounded-lg p-3 text-sm">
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
      <div className="border-line mt-10 border-t pt-6">
        <DeleteEventButton action={deleteEventAction.bind(null, event.id)} title={event.title} />
      </div>
    </div>
  );
}
