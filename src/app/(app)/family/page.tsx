import Link from "next/link";
import { currentUser } from "@/lib/session";
import { listFamilies } from "@/modules/family/service";
import type { FamilyRole } from "@/modules/events/access";
import { ROLES } from "@/modules/family/rules";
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
import { displayName } from "@/lib/guest";
import { getI18n, titleOf } from "@/i18n/server";
import { fmt } from "@/i18n/format";

export const generateMetadata = titleOf("family");

const input = "rounded-md border border-line bg-paper px-3 py-1.5 text-sm";
const btn = "rounded-lg border border-line px-3 py-1.5 text-sm font-medium hover:border-ink/40";

export default async function FamilyPage({ searchParams }: PageProps<"/family">) {
  const user = await currentUser();
  const { t, locale } = await getI18n();
  const f_ = t.family;
  const role = (r: string) => f_[r as FamilyRole];
  const { joined } = await searchParams;
  const families = await listFamilies(user.id);

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h1 className="text-2xl font-bold">{f_.title}</h1>
        <Link href="/people" className="tap text-sm text-son underline underline-offset-4">
          {f_.peopleLink}
        </Link>
      </div>
      {joined ? (
        <p role="status" className="rounded-lg bg-kim-soft p-3 text-sm">
          {fmt(f_.joined, { name: String(joined) })}
        </p>
      ) : null}
      <p className="text-sm text-muted">{f_.intro}</p>

      {families.map((f) => {
        const myRole = f.members.find((m) => m.userId === user.id)?.role as FamilyRole;
        const owner = myRole === "owner";
        return (
          <section key={f.id} className="rounded-xl bg-surface p-5">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="text-lg font-bold">{f.name}</h2>
              <p className="text-sm text-muted">
                {fmt(f_.stats, {
                  events: f._count.events,
                  people: f._count.people,
                  role: role(myRole).toLowerCase(),
                })}
              </p>
            </div>

            <ul className="mt-4 divide-y divide-line">
              {f.members.map((m) => (
                <li key={m.userId} className="flex flex-wrap items-center gap-2 py-2 text-sm">
                  <span className="min-w-0 flex-1 basis-full truncate sm:basis-auto">
                    {displayName(m.user, t.guest.name)}
                    {m.userId === user.id ? <span className="text-muted">{f_.you}</span> : null}
                  </span>
                  {owner ? (
                    <ActionForm action={changeRoleAction} className="flex items-center gap-1">
                      <input type="hidden" name="familyId" value={f.id} />
                      <input type="hidden" name="userId" value={m.userId} />
                      <select
                        name="role"
                        defaultValue={m.role}
                        aria-label={fmt(f_.roleOf, { email: displayName(m.user, t.guest.name) })}
                        className={input}
                      >
                        {ROLES.map((r) => (
                          <option key={r} value={r}>
                            {role(r)}
                          </option>
                        ))}
                      </select>
                      <button className={btn}>{f_.change}</button>
                    </ActionForm>
                  ) : (
                    <span className="text-muted">{role(m.role)}</span>
                  )}
                  {owner || m.userId === user.id ? (
                    <ActionForm
                      action={removeMemberAction}
                      confirm={
                        m.userId === user.id
                          ? fmt(f_.leaveConfirm, { name: f.name })
                          : fmt(f_.removeConfirm, { name: displayName(m.user, t.guest.name) })
                      }
                    >
                      <input type="hidden" name="familyId" value={f.id} />
                      <input type="hidden" name="userId" value={m.userId} />
                      <button className="px-2 py-1.5 text-sm text-son hover:underline">
                        {m.userId === user.id ? f_.leave : f_.remove}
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
                    placeholder={f_.inviteEmail}
                    aria-label={f_.inviteEmailLabel}
                    className={`${input} min-w-0 flex-1 basis-full sm:basis-auto`}
                  />
                  <select name="role" defaultValue="editor" aria-label={f_.role} className={input}>
                    <option value="editor">{f_.editor}</option>
                    <option value="viewer">{f_.viewer}</option>
                  </select>
                  <button className="btn-primary rounded-lg px-3 py-1.5 text-sm font-semibold text-white">
                    {f_.invite}
                  </button>
                </ActionForm>
                {f.invites.length ? (
                  <ul className="space-y-1 text-sm text-muted">
                    {f.invites.map((i) => (
                      <li key={i.id} className="flex items-center gap-2">
                        <span className="flex-1">
                          {fmt(f_.inviteLine, {
                            to: i.email ?? f_.viaLink,
                            role: role(i.role).toLowerCase(),
                            date: i.expiresAt.toLocaleDateString(
                              locale === "vi" ? "vi-VN" : locale,
                            ),
                          })}
                        </span>
                        <form action={revokeInviteAction.bind(null, i.id)}>
                          <button className="tap text-son hover:underline">{f_.revoke}</button>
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
                    aria-label={f_.groupName}
                    className={`${input} min-w-0 flex-1`}
                  />
                  <button className={btn}>{f_.rename}</button>
                </ActionForm>
                <ConfirmButton
                  action={deleteFamilyAction.bind(null, f.id)}
                  message={fmt(f_.deleteConfirm, { name: f.name })}
                  label={f_.deleteGroup}
                />
              </div>
            ) : null}
          </section>
        );
      })}

      <section className="rounded-xl bg-surface p-5">
        <h2 className="mb-3 font-bold">{families.length ? f_.createMore : f_.createFirst}</h2>
        <ActionForm action={createFamilyAction} className="flex flex-wrap gap-2">
          <input
            name="name"
            required
            placeholder={f_.namePlaceholder}
            aria-label={f_.groupName}
            className={`${input} min-w-0 flex-1`}
          />
          <button className="btn-primary rounded-lg px-4 py-1.5 text-sm font-semibold text-white">
            {f_.create}
          </button>
        </ActionForm>
      </section>
    </div>
  );
}
