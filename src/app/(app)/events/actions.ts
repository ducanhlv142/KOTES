"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { ZodError } from "zod";
import { getLocale } from "@/i18n/server";
import { translateMessage } from "@/i18n/server-messages";
import { HttpError, requireUserId } from "@/lib/http";
import { eventInputSchema } from "@/modules/events/schema";
import { createEvent, deleteEvent, updateEvent } from "@/modules/events/service";

export interface EventFormState {
  error?: string;
  fieldErrors?: Record<string, string>;
}

export async function saveEventAction(
  _prev: EventFormState,
  formData: FormData,
): Promise<EventFormState> {
  let savedId: string;
  try {
    const userId = await requireUserId();
    const payload = JSON.parse(String(formData.get("payload") ?? "{}")) as Record<string, unknown>;
    const id = formData.get("id");
    const saved =
      typeof id === "string" && id
        ? await updateEvent(userId, id, payload)
        : await createEvent(userId, eventInputSchema.parse(payload));
    savedId = saved.id;
  } catch (err) {
    const locale = await getLocale();
    const say = (m: string) => translateMessage(locale, m);
    if (err instanceof ZodError) {
      const fieldErrors: Record<string, string> = {};
      for (const i of err.issues) fieldErrors[i.path.join(".") || "form"] ??= say(i.message);
      return { error: say("Kiểm tra lại các trường được đánh dấu."), fieldErrors };
    }
    if (err instanceof HttpError) return { error: say(err.message) };
    console.error(err);
    return { error: say("Không lưu được sự kiện. Thử lại sau.") };
  }
  revalidatePath("/", "layout");
  redirect(`/events/${savedId}?saved=1`);
}

export async function deleteEventAction(id: string): Promise<void> {
  const userId = await requireUserId();
  await deleteEvent(userId, id);
  revalidatePath("/", "layout");
  redirect("/events");
}
