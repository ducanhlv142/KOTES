"use client";

import { useState } from "react";
import { useFormAction } from "@/components/use-form-action";
import type { PersonFormState } from "@/app/(app)/people/actions";
import { useI18n } from "@/i18n/client";
import { fmt } from "@/i18n/format";
import { parentSlot } from "@/modules/people/kinship";

export interface PersonOption {
  id: string;
  name: string;
  familyId: string | null;
  gender: string | null;
  fatherId: string | null;
  motherId: string | null;
}

export interface PersonValues {
  fullName: string;
  nickname: string;
  gender: string;
  familyId: string;
  birthCalendar: string;
  birthDay: string;
  birthMonth: string;
  birthYear: string;
  birthIsLeap: boolean;
  dead: boolean;
  deathCalendar: string;
  deathDay: string;
  deathMonth: string;
  deathYear: string;
  deathIsLeap: boolean;
  fatherId: string;
  motherId: string;
  spouseId: string;
  childIds: string[];
}

const field = "w-full rounded-md border border-line bg-surface px-3 py-2 text-base";
const label = "mb-1 block text-sm font-medium";

function DateParts({ prefix, v }: { prefix: "birth" | "death"; v: PersonValues }) {
  const { t, cal: ctext } = useI18n();
  const [cal, setCal] = useState(
    v[`${prefix}Calendar`] || (prefix === "death" ? "lunar" : "solar"),
  );
  return (
    <div className="space-y-2">
      <div className="flex gap-4 text-sm">
        {(["lunar", "solar"] as const).map((c) => (
          <label key={c} className="flex items-center gap-1.5">
            <input
              type="radio"
              name={`${prefix}Calendar`}
              value={c}
              checked={cal === c}
              onChange={() => setCal(c)}
            />
            {c === "lunar" ? t.common.lunar : t.common.solar}
          </label>
        ))}
      </div>
      <div className="date-row">
        <select
          name={`${prefix}Day`}
          defaultValue={v[`${prefix}Day`]}
          aria-label={t.person.day}
          className={field}
        >
          <option value="">{t.person.day}</option>
          {Array.from({ length: cal === "lunar" ? 30 : 31 }, (_, i) => i + 1).map((d) => (
            <option key={d} value={d}>
              {d}
            </option>
          ))}
        </select>
        <select
          name={`${prefix}Month`}
          defaultValue={v[`${prefix}Month`]}
          aria-label={t.person.month}
          className={field}
        >
          <option value="">{t.person.month}</option>
          {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => (
            <option key={m} value={m}>
              {cal === "lunar" ? ctext.lunarMonth(m) : fmt(t.form.solarMonth, { m })}
            </option>
          ))}
        </select>
        <input
          name={`${prefix}Year`}
          defaultValue={v[`${prefix}Year`]}
          inputMode="numeric"
          placeholder={t.person.year}
          aria-label={t.person.year}
          className={field}
        />
      </div>
      {cal === "lunar" ? (
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" name={`${prefix}IsLeap`} defaultChecked={v[`${prefix}IsLeap`]} />
          {t.person.leap}
        </label>
      ) : null}
    </div>
  );
}

export function PersonForm({
  action,
  initial,
  id,
  people,
  families,
}: {
  action: (s: PersonFormState, fd: FormData) => Promise<PersonFormState>;
  initial: PersonValues;
  id?: string;
  people: PersonOption[];
  families: { id: string; name: string }[];
}) {
  const { t } = useI18n();
  const { state, form, pending } = useFormAction(action, {});
  const [familyId, setFamilyId] = useState(initial.familyId);
  const [dead, setDead] = useState(initial.dead);
  const [gender, setGender] = useState(initial.gender);
  const [childIds, setChildIds] = useState(initial.childIds);
  // Chỉ chọn người thân cùng phạm vi gia phả.
  const relatives = people.filter((p) => p.id !== id && (p.familyId ?? "") === familyId);
  // Chỉ gợi ý làm con những người chưa có cha (hoặc mẹ) ở đúng chỗ người này sẽ đứng.
  const slot = parentSlot(gender);
  const kids = relatives.filter(
    (p) => !p[slot] || p[slot] === id || initial.childIds.includes(p.id),
  );
  // Người đang được chọn sẵn lên đầu để thấy ngay.
  kids.sort(
    (a, b) => Number(initial.childIds.includes(b.id)) - Number(initial.childIds.includes(a.id)),
  );
  const err = (k: string) =>
    state.fieldErrors?.[k] ? <p className="mt-1 text-sm text-son">{state.fieldErrors[k]}</p> : null;
  const relSelect = (name: "fatherId" | "motherId" | "spouseId", text: string) => (
    <div>
      <label htmlFor={name} className={label}>
        {text}
      </label>
      <select id={name} name={name} defaultValue={initial[name]} className={field}>
        <option value="">{t.person.none}</option>
        {relatives
          .filter(
            (p) =>
              p.id === initial[name] ||
              !(
                (name === "fatherId" && p.gender === "female") ||
                (name === "motherId" && p.gender === "male")
              ),
          )
          .map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
      </select>
      {err(name)}
    </div>
  );

  return (
    <form {...form} className="space-y-6">
      {id ? <input type="hidden" name="id" value={id} /> : null}
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="fullName" className={label}>
            {t.person.fullName}
          </label>
          <input
            id="fullName"
            name="fullName"
            required
            defaultValue={initial.fullName}
            className={field}
          />
          {err("fullName")}
        </div>
        <div>
          <label htmlFor="nickname" className={label}>
            {t.person.callName}
          </label>
          <input
            id="nickname"
            name="nickname"
            defaultValue={initial.nickname}
            placeholder={t.person.callPlaceholder}
            className={field}
          />
        </div>
        <div>
          <label htmlFor="gender" className={label}>
            {t.person.gender}
          </label>
          <select
            id="gender"
            name="gender"
            value={gender}
            onChange={(e) => setGender(e.target.value)}
            className={field}
          >
            <option value="">{t.person.genderNone}</option>
            <option value="male">{t.person.male}</option>
            <option value="female">{t.person.female}</option>
            <option value="other">{t.person.other}</option>
          </select>
        </div>
        {families.length ? (
          <div>
            <label htmlFor="familyId" className={label}>
              {t.person.treeOf}
            </label>
            <select
              id="familyId"
              name="familyId"
              value={familyId}
              onChange={(e) => setFamilyId(e.target.value)}
              className={field}
            >
              <option value="">{t.people.mine}</option>
              {families.map((f) => (
                <option key={f.id} value={f.id}>
                  {fmt(t.people.group, { name: f.name })}
                </option>
              ))}
            </select>
          </div>
        ) : null}
      </div>

      <fieldset>
        <legend className={label}>{t.person.birth}</legend>
        <DateParts prefix="birth" v={initial} />
        {err("birthDay")}
      </fieldset>

      <fieldset>
        <label className="mb-2 flex items-center gap-2 text-sm font-medium">
          <input
            type="checkbox"
            name="dead"
            checked={dead}
            onChange={(e) => setDead(e.target.checked)}
          />
          {t.person.deceased}
        </label>
        {dead ? (
          <>
            <DateParts prefix="death" v={initial} />
            <p className="mt-1 text-xs text-muted">
              {t.tree.dateHint} {t.person.deathHint}
            </p>
            {err("deathDay")}
          </>
        ) : (
          <p className="text-xs text-muted">{t.person.birthHint}</p>
        )}
      </fieldset>

      <div className="grid gap-4 sm:grid-cols-3">
        {relSelect("fatherId", t.person.father)}
        {relSelect("motherId", t.person.mother)}
        {relSelect("spouseId", t.person.spouse)}
      </div>

      {kids.length ? (
        <details open={initial.childIds.length > 0} className="rounded-xl border border-line p-4">
          <summary className="cursor-pointer text-sm font-medium">{t.tree.childrenOf}</summary>
          <input type="hidden" name="childrenShown" value="1" />
          <p className="mt-2 mb-3 text-xs text-muted">{t.tree.childrenHint}</p>
          <div className="grid max-h-64 gap-x-4 overflow-y-auto sm:grid-cols-2">
            {kids.map((p) => (
              <label key={p.id} className="flex min-h-10 items-center gap-2.5 text-sm">
                <input
                  type="checkbox"
                  name="childIds"
                  value={p.id}
                  checked={childIds.includes(p.id)}
                  onChange={(e) =>
                    setChildIds((l) =>
                      e.target.checked ? [...l, p.id] : l.filter((x) => x !== p.id),
                    )
                  }
                  className="size-4 shrink-0"
                />
                {p.name}
              </label>
            ))}
          </div>
        </details>
      ) : null}

      {state.error ? (
        <p role="alert" className="rounded-lg bg-son-soft p-3 text-sm text-son">
          {state.error}
        </p>
      ) : null}
      <button
        disabled={pending}
        className="btn-primary w-full rounded-lg py-3 font-semibold text-white disabled:opacity-50 sm:w-auto sm:px-8"
      >
        {pending ? t.common.saving : id ? t.form.saveChanges : t.person.add}
      </button>
    </form>
  );
}
