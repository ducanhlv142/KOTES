"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { ZodError } from "zod";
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
    if (err instanceof ZodError) {
      const fieldErrors: Record<string, string> = {};
      for (const i of err.issues) fieldErrors[i.path.join(".") || "form"] ??= i.message;
      return { error: "Kiểm tra lại các trường được đánh dấu.", fieldErrors };
    }
    if (err instanceof HttpError) return { error: err.message };
    console.error(err);
    return { error: "Không lưu được sự kiện. Thử lại sau." };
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
