"use client";

// Cài đặt: âm thanh mặc định và nhắc mùng 1 / Rằm (gọi /api/me/notify).

import { CHANNELS } from "@/core/events/schema";
import { Plus, Send } from "lucide-react";
import { useState } from "react";
import type { SoundId } from "@/core/sounds";
import { useI18n } from "@/i18n/client";
import { fmt } from "@/i18n/format";
import type { NotifyPrefs } from "@/modules/reminders/prefs";
import { SoundPicker } from "@/components/sound-picker";
import { cn } from "@/lib/utils";
import { TimeField } from "./time-field";

const PRESETS = [0, 1, 2, 3, 7] as const;
const chip = (on: boolean) =>
  cn(
    "rounded-full border px-3 py-1.5 text-sm",
    on ? "border-accent/60 bg-accent/15 font-semibold text-accent-ink" : "border-line text-muted",
  );

export function NotifySettings({
  initial,
  telegram,
  email,
}: {
  initial: NotifyPrefs;
  telegram: boolean;
  email: boolean;
}) {
  const { t } = useI18n();
  const n = t.notify;
  const [sound, setSound] = useState<SoundId>(initial.sound);
  const [lunar, setLunar] = useState(initial.lunar);
  const [custom, setCustom] = useState("");
  const [status, setStatus] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const save = async (body: Partial<NotifyPrefs>) => {
    setBusy(true);
    setStatus(null);
    try {
      const res = await fetch("/api/me/notify", {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(body),
      });
      const json = await res.json();
      setStatus(res.ok ? n.saved : fmt(n.failed, { error: json.error ?? res.status }));
    } finally {
      setBusy(false);
    }
  };
  const toggle = <T,>(arr: T[], v: T) =>
    arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v];
  const offsets = [...new Set([...PRESETS, ...lunar.daysBefore])].sort((a, b) => a - b);

  return (
    <div className="space-y-6 text-sm">
      <div className="space-y-2">
        <h3 className="font-semibold">{n.soundTitle}</h3>
        <p className="text-muted">{n.soundHint}</p>
        <div className="flex flex-wrap items-center gap-2">
          <SoundPicker
            value={sound}
            onChange={(s) => {
              const v = s ?? "default";
              setSound(v);
              void save({ sound: v });
            }}
            t={t}
          />
          <button
            type="button"
            onClick={async () => {
              const res = await fetch("/api/push/test", {
                method: "POST",
                headers: { "content-type": "application/json" },
                body: JSON.stringify({ sound }),
              });
              setStatus(
                res.ok
                  ? t.push.testSent
                  : fmt(t.push.testFailed, { error: (await res.json()).error }),
              );
            }}
            className="inline-flex items-center gap-1.5 rounded-md border border-line px-2.5 py-1.5 hover:border-accent"
          >
            <Send className="size-3.5" aria-hidden />
            {n.sendTest}
          </button>
        </div>
        <p className="text-xs text-muted">{t.sounds.webNote}</p>
      </div>

      <form
        className="space-y-3"
        onSubmit={(e) => {
          e.preventDefault();
          void save({ lunar });
        }}
      >
        <h3 className="font-semibold">{n.lunarTitle}</h3>
        <p className="text-muted">{n.lunarHint}</p>
        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            checked={lunar.enabled}
            onChange={(e) => setLunar({ ...lunar, enabled: e.target.checked })}
          />
          {n.enabled}
        </label>
        <fieldset disabled={!lunar.enabled} className="space-y-3 disabled:opacity-50">
          <div className="flex flex-wrap gap-2">
            {([1, 15] as const).map((d) => (
              <button
                key={d}
                type="button"
                aria-pressed={lunar.days.includes(d)}
                className={chip(lunar.days.includes(d))}
                onClick={() => setLunar({ ...lunar, days: toggle(lunar.days, d) })}
              >
                {d === 1 ? n.mung1 : n.ram}
              </button>
            ))}
          </div>
          <div>
            <p className="mb-1.5 text-muted">{n.before}</p>
            <div className="flex flex-wrap items-center gap-2">
              {offsets.map((d) => (
                <button
                  key={d}
                  type="button"
                  aria-pressed={lunar.daysBefore.includes(d)}
                  className={chip(lunar.daysBefore.includes(d))}
                  onClick={() => setLunar({ ...lunar, daysBefore: toggle(lunar.daysBefore, d) })}
                >
                  {d === 0 ? n.onDay : fmt(n.daysBefore, { n: d })}
                </button>
              ))}
              <span className="inline-flex items-center gap-1">
                <input
                  type="number"
                  min={0}
                  max={30}
                  inputMode="numeric"
                  value={custom}
                  onChange={(e) => setCustom(e.target.value)}
                  placeholder={n.custom}
                  aria-label={n.custom}
                  className="w-40 rounded-md border border-line bg-surface px-2 py-1.5"
                />
                <button
                  type="button"
                  className="inline-flex items-center gap-1 rounded-md border border-line px-2 py-1.5 hover:border-accent"
                  onClick={() => {
                    const v = Math.trunc(Number(custom));
                    if (custom !== "" && v >= 0 && v <= 30 && !lunar.daysBefore.includes(v)) {
                      setLunar({ ...lunar, daysBefore: [...lunar.daysBefore, v] });
                      setCustom("");
                    }
                  }}
                >
                  <Plus className="size-3.5" aria-hidden />
                  {n.add}
                </button>
              </span>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <div className="flex items-center gap-2">
              <span>{n.at}</span>
              <TimeField
                aria-label={n.at}
                value={lunar.timeOfDay}
                onChange={(v) => setLunar({ ...lunar, timeOfDay: v || "06:00" })}
                step={5}
                presets={["05:00", "06:00", "07:00", "18:00", "19:00"]}
                required
                compact
                className="w-32"
              />
            </div>
            {CHANNELS.filter(
              (ch) =>
                ch === "push" || (ch === "email" ? email : telegram) || lunar.channels.includes(ch),
            ).map((ch) => (
              <label key={ch} className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={lunar.channels.includes(ch)}
                  onChange={() => setLunar({ ...lunar, channels: toggle(lunar.channels, ch) })}
                />
                {t.form[ch]}
              </label>
            ))}
          </div>
          <div>
            <p className="mb-1.5 text-muted">{t.sounds.label}</p>
            <SoundPicker
              value={lunar.sound}
              onChange={(s) => setLunar({ ...lunar, sound: s })}
              t={t}
              inherit
            />
          </div>
        </fieldset>
        <div className="flex items-center gap-3">
          <button
            disabled={busy}
            className="btn-primary rounded-lg px-4 py-2 font-semibold disabled:opacity-50"
          >
            {n.save}
          </button>
          {status ? (
            <p role="status" className="text-muted">
              {status}
            </p>
          ) : null}
        </div>
      </form>
    </div>
  );
}
