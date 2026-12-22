"use client";

import { useActionState, useState } from "react";
import type { PersonFormState } from "@/app/(app)/people/actions";
import { useI18n } from "@/i18n/client";
import { fmt } from "@/i18n/format";

export interface PersonOption {
  id: string;
  name: string;
  familyId: string | null;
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
      <div className="grid grid-cols-[minmax(5.75rem,1fr)_minmax(0,1.5fr)_minmax(4.5rem,1fr)] gap-2">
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
  const [state, formAction, pending] = useActionState(action, {});
  const [familyId, setFamilyId] = useState(initial.familyId);
  const [dead, setDead] = useState(initial.dead);
  // Chỉ chọn người thân cùng phạm vi gia phả.
  const relatives = people.filter((p) => p.id !== id && (p.familyId ?? "") === familyId);
  const err = (k: string) =>
    state.fieldErrors?.[k] ? <p className="mt-1 text-sm text-son">{state.fieldErrors[k]}</p> : null;
  const relSelect = (name: "fatherId" | "motherId" | "spouseId", text: string) => (
    <div>
      <label htmlFor={name} className={label}>
        {text}
      </label>
      <select id={name} name={name} defaultValue={initial[name]} className={field}>
        <option value="">{t.person.none}</option>
        {relatives.map((p) => (
          <option key={p.id} value={p.id}>
            {p.name}
          </option>
        ))}
      </select>
      {err(name)}
    </div>
  );

  return (
    <form action={formAction} className="space-y-6">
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
          <select id="gender" name="gender" defaultValue={initial.gender} className={field}>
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
            <p className="mt-1 text-xs text-muted">{t.person.deathHint}</p>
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
