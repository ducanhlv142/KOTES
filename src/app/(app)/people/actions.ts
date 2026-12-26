"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { ZodError } from "zod";
import { getLocale } from "@/i18n/server";
import { translateMessage } from "@/i18n/server-messages";
import { HttpError, requireUserId } from "@/lib/http";
import { personInputSchema } from "@/modules/people/schema";
import { asLook } from "@/modules/people/looks";
import {
  createPerson,
  deletePerson,
  saveTreeLook,
  saveTreeTitle,
  updatePerson,
} from "@/modules/people/service";

export interface PersonFormState {
  error?: string;
  fieldErrors?: Record<string, string>;
}

const num = (v: FormDataEntryValue | null) => (v && String(v).trim() ? Number(v) : null);
const str = (v: FormDataEntryValue | null) => (v && String(v).trim() ? String(v).trim() : null);

function fromForm(fd: FormData) {
  const dead = fd.get("dead") === "on";
  return {
    fullName: String(fd.get("fullName") ?? ""),
    nickname: str(fd.get("nickname")),
    gender: str(fd.get("gender")),
    familyId: str(fd.get("familyId")),
    birthCalendar: str(fd.get("birthCalendar")),
    birthDay: num(fd.get("birthDay")),
    birthMonth: num(fd.get("birthMonth")),
    birthYear: num(fd.get("birthYear")),
    birthIsLeap: fd.get("birthIsLeap") === "on",
    deceased: dead,
    deathCalendar: dead ? str(fd.get("deathCalendar")) : null,
    deathDay: dead ? num(fd.get("deathDay")) : null,
    deathMonth: dead ? num(fd.get("deathMonth")) : null,
    deathYear: dead ? num(fd.get("deathYear")) : null,
    deathIsLeap: dead && fd.get("deathIsLeap") === "on",
    fatherId: str(fd.get("fatherId")),
    motherId: str(fd.get("motherId")),
    spouseId: str(fd.get("spouseId")),
    // Bỏ chọn hết con thì trình duyệt không gửi gì: có dấu này mới biết là cố ý.
    childIds: fd.has("childrenShown") ? fd.getAll("childIds").map(String) : undefined,
  };
}

export async function savePersonAction(_: PersonFormState, fd: FormData): Promise<PersonFormState> {
  let saved: string;
  try {
    const userId = await requireUserId();
    const input = personInputSchema.parse(fromForm(fd));
    const id = str(fd.get("id"));
    saved = (id ? await updatePerson(userId, id, input) : await createPerson(userId, input)).id;
  } catch (err) {
    const locale = await getLocale();
    const say = (m: string) => translateMessage(locale, m);
    if (err instanceof ZodError) {
      const fieldErrors: Record<string, string> = {};
      for (const i of err.issues) fieldErrors[String(i.path[0] ?? "form")] ??= say(i.message);
      return { error: say("Kiểm tra lại các trường được đánh dấu."), fieldErrors };
    }
    if (err instanceof HttpError) return { error: say(err.message) };
    console.error(err);
    return { error: say("Không lưu được. Thử lại sau.") };
  }
  revalidatePath("/", "layout");
  redirect(`/people?p=${saved}`);
}

export async function deletePersonAction(id: string) {
  await deletePerson(await requireUserId(), id);
  revalidatePath("/", "layout");
  redirect("/people");
}

export async function saveTreeLookAction(look: string) {
  await saveTreeLook(await requireUserId(), asLook(look));
}

export async function saveTreeTitleAction(
  familyId: string | null,
  title: string,
): Promise<{ error?: string }> {
  try {
    await saveTreeTitle(await requireUserId(), familyId, String(title));
  } catch (err) {
    const known = err instanceof HttpError ? err.message : "Không lưu được. Thử lại sau.";
    if (!(err instanceof HttpError)) console.error(err);
    return { error: translateMessage(await getLocale(), known) };
  }
  revalidatePath("/people");
  return {};
}
