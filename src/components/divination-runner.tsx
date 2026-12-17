"use client";
import { useI18n } from "@/i18n/client";

import { useState } from "react";
import { Download, Sparkles } from "lucide-react";
import type { SystemInfo } from "@/modules/divination/registry";
import type { Reading } from "@/modules/divination/types";
import { ReadingView } from "./reading-view";

export interface ProfileDefaults {
  birthDate?: string;
  birthTime?: string;
  gender?: string;
  fullName?: string;
  place?: string;
}

const field = "w-full rounded-md border border-line bg-surface px-3 py-2 text-base";

export function DivinationRunner({
  system,
  profile,
  places,
  ai,
  disclaimer,
}: {
  system: SystemInfo;
  profile: ProfileDefaults;
  places: { id: string; name: string }[];
  ai: boolean;
  disclaimer: string;
}) {
  const { t } = useI18n();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{
    id: string;
    reading: Reading;
    aiText: string | null;
  } | null>(null);
  const [aiBusy, setAiBusy] = useState(false);
  const [offline, setOffline] = useState(false);

  async function run(fd: FormData) {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/divination/run/${system.id}`, { method: "POST", body: fd });
      const json = await res.json();
      if (!res.ok) throw new Error(json.details?.[0]?.message ?? json.error);
      setResult(json);
      setOffline(false);
      requestAnimationFrame(() =>
        document.getElementById("ket-qua")?.scrollIntoView({ behavior: "smooth" }),
      );
    } catch (err) {
      setError((err as Error).message || "Error");
    } finally {
      setBusy(false);
    }
  }

  async function explain() {
    if (!result) return;
    setAiBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/divination/readings/${result.id}/interpret`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: "{}",
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);
      setResult({ ...result, aiText: json.aiText });
      setOffline(Boolean(json.offline));
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setAiBusy(false);
    }
  }

  const needsAi = system.mode === "ai";

  return (
    <div className="space-y-8">
      <form action={run} className="space-y-4">
        {system.fields.map((f) => {
          const def = "profile" in f && f.profile ? profile[f.profile] : undefined;
          const id = `f-${f.name}`;
          const label = (
            <label htmlFor={id} className="mb-1 block text-sm font-medium">
              {f.label}
            </label>
          );
          switch (f.type) {
            case "date":
              return (
                <div key={f.name}>
                  {label}
                  <input
                    id={id}
                    name={f.name}
                    type="date"
                    min="1900-01-01"
                    max="2100-12-31"
                    required={f.required}
                    defaultValue={def}
                    className={field}
                  />
                </div>
              );
            case "time":
              return (
                <div key={f.name}>
                  {label}
                  <input
                    id={id}
                    name={f.name}
                    type="time"
                    required={f.required}
                    defaultValue={def}
                    className={field}
                  />
                </div>
              );
            case "gender":
              return (
                <div key={f.name}>
                  {label}
                  <select
                    id={id}
                    name={f.name}
                    required={f.required}
                    defaultValue={def ?? ""}
                    className={field}
                  >
                    <option value="" disabled>
                      {t.divination.choose}
                    </option>
                    <option value="male">{t.person.male}</option>
                    <option value="female">{t.person.female}</option>
                  </select>
                </div>
              );
            case "text":
              return (
                <div key={f.name}>
                  {label}
                  {f.maxLength && f.maxLength > 300 ? (
                    <textarea
                      id={id}
                      name={f.name}
                      rows={4}
                      required={f.required}
                      maxLength={f.maxLength}
                      placeholder={f.placeholder}
                      defaultValue={def}
                      className={field}
                    />
                  ) : (
                    <input
                      id={id}
                      name={f.name}
                      required={f.required}
                      maxLength={f.maxLength}
                      placeholder={f.placeholder}
                      defaultValue={def}
                      className={field}
                    />
                  )}
                </div>
              );
            case "select":
              return (
                <div key={f.name}>
                  {label}
                  <select id={id} name={f.name} defaultValue={f.default} className={field}>
                    {f.options.map((o) => (
                      <option key={o.value} value={o.value}>
                        {o.label}
                      </option>
                    ))}
                  </select>
                </div>
              );
            case "place":
              return (
                <div key={f.name}>
                  {label}
                  <select
                    id={id}
                    name={f.name}
                    required={f.required}
                    defaultValue={def ?? ""}
                    className={field}
                  >
                    <option value="">{t.divination.unknown}</option>
                    {places.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                </div>
              );
            case "image":
              return (
                <div key={f.name}>
                  {label}
                  <input
                    id={id}
                    name={f.name}
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/gif"
                    capture="environment"
                    required={f.required}
                    className="block w-full text-sm"
                  />
                  <p className="mt-1 text-xs text-muted">{t.divination.imageNote}</p>
                </div>
              );
          }
        })}
        {needsAi && !ai ? (
          <p className="rounded-lg bg-son-soft p-3 text-sm text-son">{t.divination.needsAi}</p>
        ) : (
          <button
            disabled={busy}
            className="btn-primary w-full rounded-lg py-3 font-semibold text-white disabled:opacity-50 sm:w-auto sm:px-8"
          >
            {busy
              ? needsAi
                ? t.divination.aiLooking
                : t.divination.computing
              : system.mode === "draw"
                ? t.divination.draw
                : t.divination.view}
          </button>
        )}
        {error ? (
          <p role="alert" className="text-sm text-son">
            {error}
          </p>
        ) : null}
      </form>

      {result ? (
        <div id="ket-qua" className="space-y-4">
          <ReadingView reading={result.reading} />
          {result.aiText ? (
            <section className="rounded-xl bg-kim-soft p-5">
              <h3 className="mb-2 flex items-center gap-1.5 font-bold">
                <Sparkles className="size-4 text-kim" aria-hidden />
                {offline ? t.divination.interpretationOffline : t.divination.interpretation}
              </h3>
              <p className="text-[15px] leading-relaxed whitespace-pre-wrap">{result.aiText}</p>
            </section>
          ) : !needsAi ? (
            <button
              type="button"
              onClick={explain}
              disabled={aiBusy}
              className="inline-flex items-center gap-1.5 rounded-lg border border-line px-4 py-2 text-sm font-medium hover:border-ink/40 disabled:opacity-50"
            >
              <Sparkles className="size-4 text-kim" aria-hidden />
              {aiBusy
                ? t.divination.interpreting
                : ai
                  ? t.divination.interpretAi
                  : t.divination.interpretOffline}
            </button>
          ) : null}
          {system.mode === "draw" ? (
            <a
              href={`/api/divination/readings/${result.id}/card`}
              download={`kotes-${system.id}.png`}
              className="ml-3 inline-flex items-center gap-1.5 text-sm text-muted underline underline-offset-4 hover:text-ink"
            >
              <Download className="size-4" aria-hidden />
              {t.divination.share}
            </a>
          ) : null}
          <p className="text-xs text-muted">{disclaimer}</p>
        </div>
      ) : null}
    </div>
  );
}
