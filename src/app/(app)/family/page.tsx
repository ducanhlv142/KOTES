import Link from "next/link";
import { currentUser } from "@/lib/session";
import { listFamilies } from "@/modules/family/service";
import { ROLE_LABELS } from "@/modules/family/rules";
import type { FamilyRole } from "@/modules/events/access";
import { ActionForm } from "@/components/action-form";
import { ConfirmButton } from "@/components/confirm-button";
import {
  changeRoleAction,
  createFamilyAction,
  deleteFamilyAction,
  inviteAction,
  removeMemberAction,
  renameFamilyAction,
  revokeInviteAction,
} from "./actions";

export const metadata = { title: "Gia đình" };

const input = "rounded-md border border-line bg-paper px-3 py-1.5 text-sm";
const btn = "rounded-lg border border-line px-3 py-1.5 text-sm font-medium hover:border-ink/40";

export default async function FamilyPage({ searchParams }: PageProps<"/family">) {
  const user = await currentUser();
  const { joined } = await searchParams;
  const families = await listFamilies(user.id);

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <div className="flex items-baseline justify-between">
        <h1 className="text-2xl font-bold">Gia đình</h1>
        <Link href="/people" className="text-sm text-son underline underline-offset-4">
          Gia phả và người thân
        </Link>
      </div>
      {joined ? (
        <p role="status" className="rounded-lg bg-kim-soft p-3 text-sm">
          Bạn đã vào nhóm {joined}.
        </p>
      ) : null}
      <p className="text-sm text-muted">
        Sự kiện trong nhóm thì cả nhà cùng thấy và cùng được nhắc. Chủ nhóm mời người, phân quyền và
        giao việc chuẩn bị.
      </p>

      {families.map((f) => {
        const myRole = f.members.find((m) => m.userId === user.id)?.role as FamilyRole;
        const owner = myRole === "owner";
        return (
          <section key={f.id} className="rounded-xl bg-surface p-5">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="text-lg font-bold">{f.name}</h2>
              <p className="text-sm text-muted">
                {f._count.events} sự kiện, {f._count.people} người trong gia phả. Bạn là{" "}
                {ROLE_LABELS[myRole].toLowerCase()}.
              </p>
            </div>

            <ul className="mt-4 divide-y divide-line">
              {f.members.map((m) => (
                <li key={m.userId} className="flex flex-wrap items-center gap-2 py-2 text-sm">
                  <span className="min-w-0 flex-1 truncate">
                    {m.user.name ?? m.user.email}
                    {m.userId === user.id ? <span className="text-muted"> (bạn)</span> : null}
                  </span>
                  {owner ? (
                    <ActionForm action={changeRoleAction} className="flex items-center gap-1">
                      <input type="hidden" name="familyId" value={f.id} />
                      <input type="hidden" name="userId" value={m.userId} />
                      <select
                        name="role"
                        defaultValue={m.role}
                        aria-label={`Quyền của ${m.user.email}`}
                        className={input}
                      >
                        {(Object.keys(ROLE_LABELS) as FamilyRole[]).map((r) => (
                          <option key={r} value={r}>
                            {ROLE_LABELS[r]}
                          </option>
                        ))}
                      </select>
                      <button className={btn}>Đổi</button>
                    </ActionForm>
                  ) : (
                    <span className="text-muted">{ROLE_LABELS[m.role as FamilyRole]}</span>
                  )}
                  {owner || m.userId === user.id ? (
                    <ActionForm action={removeMemberAction}>
                      <input type="hidden" name="familyId" value={f.id} />
                      <input type="hidden" name="userId" value={m.userId} />
                      <button className="px-2 py-1.5 text-sm text-son hover:underline">
                        {m.userId === user.id ? "Rời nhóm" : "Xóa"}
                      </button>
                    </ActionForm>
                  ) : null}
                </li>
              ))}
            </ul>

            {owner ? (
              <div className="mt-5 space-y-4 border-t border-line pt-4">
                <ActionForm action={inviteAction} className="flex flex-wrap items-center gap-2">
                  <input type="hidden" name="familyId" value={f.id} />
                  <input
                    name="email"
                    type="email"
                    placeholder="Email người được mời (bỏ trống để lấy link)"
                    aria-label="Email người được mời"
                    className={`${input} min-w-0 flex-1`}
                  />
                  <select name="role" defaultValue="editor" aria-label="Quyền" className={input}>
                    <option value="editor">Được sửa</option>
                    <option value="viewer">Chỉ xem</option>
                  </select>
                  <button className="rounded-lg bg-son px-3 py-1.5 text-sm font-semibold text-white">
                    Mời
                  </button>
                </ActionForm>
                {f.invites.length ? (
                  <ul className="space-y-1 text-sm text-muted">
                    {f.invites.map((i) => (
                      <li key={i.id} className="flex items-center gap-2">
                        <span className="flex-1">
                          Lời mời {i.email ?? "qua link"} (
                          {ROLE_LABELS[i.role as FamilyRole].toLowerCase()}), hết hạn{" "}
                          {i.expiresAt.toLocaleDateString("vi-VN")}
                        </span>
                        <form action={revokeInviteAction.bind(null, i.id)}>
                          <button className="text-son hover:underline">Hủy</button>
                        </form>
                      </li>
                    ))}
                  </ul>
                ) : null}
                <ActionForm
                  action={renameFamilyAction}
                  className="flex flex-wrap items-center gap-2"
                >
                  <input type="hidden" name="familyId" value={f.id} />
                  <input
                    name="name"
                    defaultValue={f.name}
                    aria-label="Tên nhóm"
                    className={`${input} min-w-0 flex-1`}
                  />
                  <button className={btn}>Đổi tên</button>
                </ActionForm>
                <ConfirmButton
                  action={deleteFamilyAction.bind(null, f.id)}
                  message={`Xóa nhóm "${f.name}" cùng mọi sự kiện và gia phả của nhóm? Không khôi phục được.`}
                  label="Xóa nhóm"
                />
              </div>
            ) : null}
          </section>
        );
      })}

      <section className="rounded-xl bg-surface p-5">
        <h2 className="mb-3 font-bold">
          {families.length ? "Tạo thêm nhóm" : "Tạo nhóm gia đình đầu tiên"}
        </h2>
        <ActionForm action={createFamilyAction} className="flex flex-wrap gap-2">
          <input
            name="name"
            required
            placeholder="Nhà nội, Nhà ngoại…"
            aria-label="Tên nhóm"
            className={`${input} min-w-0 flex-1`}
          />
          <button className="rounded-lg bg-son px-4 py-1.5 text-sm font-semibold text-white">
            Tạo nhóm
          </button>
        </ActionForm>
      </section>
    </div>
  );
}
