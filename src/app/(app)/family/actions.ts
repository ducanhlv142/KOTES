"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/lib/db";
import { env } from "@/lib/env";
import { displayName } from "@/lib/guest";
import { getLocale } from "@/i18n/server";
import { translateMessage } from "@/i18n/server-messages";
import { HttpError, requireUserId } from "@/lib/http";
import type { FamilyRole } from "@/modules/events/access";
import {
  acceptInvite,
  changeRole,
  createFamily,
  createInvite,
  deleteFamily,
  removeMember,
  renameFamily,
  revokeInvite,
} from "@/modules/family/service";
import { sendEmail } from "@/modules/notifications/channels";

export interface FamilyActionState {
  error?: string;
  ok?: string;
  link?: string;
}

async function run(
  fn: () => Promise<{ ok: string; link?: string } | void>,
): Promise<FamilyActionState> {
  const locale = await getLocale();
  const say = (m: string) => translateMessage(locale, m);
  try {
    const done = await fn();
    revalidatePath("/", "layout");
    return done ? { ...done, ok: say(done.ok) } : {};
  } catch (err) {
    if (err instanceof HttpError || err instanceof z.ZodError) {
      return { error: say(err instanceof z.ZodError ? err.issues[0].message : err.message) };
    }
    console.error(err);
    return { error: say("Có lỗi xảy ra, thử lại sau.") };
  }
}

const name = z.string().trim().min(1, "Cần tên nhóm").max(80);

export async function createFamilyAction(_: FamilyActionState, fd: FormData) {
  return run(async () => {
    await createFamily(await requireUserId(), name.parse(fd.get("name")));
    return { ok: "Đã tạo nhóm." };
  });
}

export async function renameFamilyAction(_: FamilyActionState, fd: FormData) {
  return run(async () => {
    await renameFamily(
      await requireUserId(),
      String(fd.get("familyId")),
      name.parse(fd.get("name")),
    );
  });
}

export async function deleteFamilyAction(familyId: string) {
  await deleteFamily(await requireUserId(), familyId);
  revalidatePath("/", "layout");
}

export async function inviteAction(_: FamilyActionState, fd: FormData) {
  return run(async () => {
    const userId = await requireUserId();
    const role = z.enum(["editor", "viewer"]).parse(fd.get("role"));
    const email = z
      .email("Email không hợp lệ")
      .or(z.literal(""))
      .parse(String(fd.get("email") ?? "").trim());
    const inv = await createInvite(userId, String(fd.get("familyId")), role, email || null);
    const link = new URL(`/join/${inv.token}`, env.AUTH_URL).toString();
    if (email) {
      const me = await db.user.findUnique({
        where: { id: userId },
        select: { name: true, email: true },
      });
      await sendEmail(
        { userId, email },
        {
          title: `${me ? displayName(me, "Người thân") : "Người thân"} mời bạn vào nhóm "${inv.family.name}" trên KOTES`,
          body: `Nhóm dùng KOTES để cùng nhớ ngày giỗ, sinh nhật và việc cần chuẩn bị. Link có hạn 7 ngày.`,
          url: `/join/${inv.token}`,
          tag: "invite",
        },
      );
      return { ok: `Đã gửi lời mời tới ${email}.` };
    }
    return { ok: "Gửi link này cho người thân (hạn 7 ngày).", link };
  });
}

export async function revokeInviteAction(inviteId: string) {
  await revokeInvite(await requireUserId(), inviteId);
  revalidatePath("/family");
}

export async function changeRoleAction(_: FamilyActionState, fd: FormData) {
  return run(async () => {
    const role = z.enum(["owner", "editor", "viewer"]).parse(fd.get("role")) as FamilyRole;
    await changeRole(
      await requireUserId(),
      String(fd.get("familyId")),
      String(fd.get("userId")),
      role,
    );
  });
}

export async function removeMemberAction(_: FamilyActionState, fd: FormData) {
  return run(async () => {
    await removeMember(await requireUserId(), String(fd.get("familyId")), String(fd.get("userId")));
  });
}

export async function acceptInviteAction(token: string) {
  const family = await acceptInvite(await requireUserId(), token);
  revalidatePath("/", "layout");
  redirect(`/family?joined=${encodeURIComponent(family.name)}`);
}
