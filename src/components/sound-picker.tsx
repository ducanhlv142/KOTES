"use client";

// Chọn âm thanh thông báo, có nút nghe thử ngay trên trình duyệt.

import { Play } from "lucide-react";
import { useRef } from "react";
import { SOUND_IDS, soundFile, type SoundId } from "@/core/sounds";
import type { Messages } from "@/i18n/messages";

export function SoundPicker({
  value,
  onChange,
  t,
  inherit,
  id,
}: {
  value: SoundId | null;
  onChange: (v: SoundId | null) => void;
  t: Messages;
  /** Có lựa chọn "Theo cài đặt chung" (null). */
  inherit?: boolean;
  id?: string;
}) {
  const audio = useRef<HTMLAudioElement | null>(null);
  const play = (s: SoundId | null) => {
    const file = s ? soundFile(s) : null;
    if (!file) return;
    audio.current?.pause();
    audio.current = new Audio(`/sounds/${file}`);
    void audio.current.play().catch(() => {});
  };
  return (
    <div className="flex flex-wrap items-center gap-2">
      <select
        id={id}
        className="rounded-md border border-line bg-surface px-2 py-1.5 text-sm"
        value={value ?? ""}
        onChange={(e) => {
          const v = (e.target.value || null) as SoundId | null;
          onChange(v);
          play(v);
        }}
      >
        {inherit ? <option value="">{t.sounds.inherit}</option> : null}
        {SOUND_IDS.map((s) => (
          <option key={s} value={s}>
            {t.sounds[s]}
          </option>
        ))}
      </select>
      <button
        type="button"
        onClick={() => play(value)}
        disabled={!value || value === "default"}
        className="inline-flex items-center gap-1.5 rounded-md border border-line px-2.5 py-1.5 text-sm hover:border-accent disabled:opacity-40"
      >
        <Play className="size-3.5" aria-hidden />
        {t.sounds.play}
      </button>
    </div>
  );
}
