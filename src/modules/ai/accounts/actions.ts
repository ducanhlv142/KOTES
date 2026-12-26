"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireUserId } from "@/lib/http";
import { getLocale } from "@/i18n/server";
import { translateMessage } from "@/i18n/server-messages";
import { AIError } from "../provider";
import { isKeyProvider } from "./catalog";
import { connectKey, disconnect, setModel } from "./service";

interface State {
  error?: string;
  ok?: string;
}

async function fail(message: string): Promise<State> {
  return { error: translateMessage(await getLocale(), message) };
}

export async function connectKeyAction(_: State, fd: FormData): Promise<State> {
  const userId = await requireUserId();
  const provider = fd.get("provider");
  const key = z
    .string()
    .trim()
    .min(16)
    .max(400)
    .regex(/^[\x21-\x7e]+$/)
    .safeParse(fd.get("key"));
  if (!isKeyProvider(provider) || !key.success) return fail("Khoá không đúng dạng.");
  try {
    await connectKey(userId, provider, key.data);
  } catch (err) {
    if (err instanceof AIError)
      return fail(
        err.status === 502 && /nối lại/.test(err.message)
          ? "Khoá này không dùng được. Kiểm tra lại đã chép đủ chưa."
          : err.message,
      );
    throw err;
  }
  revalidatePath("/", "layout");
  return {};
}

export async function saveAiModelAction(_: State, fd: FormData): Promise<State> {
  const userId = await requireUserId();
  try {
    await setModel(userId, String(fd.get("model") ?? ""));
  } catch (err) {
    if (err instanceof AIError) return fail(err.message);
    throw err;
  }
  revalidatePath("/settings");
  return {};
}

export async function disconnectAiAction(): Promise<void> {
  await disconnect(await requireUserId());
  revalidatePath("/", "layout");
}
