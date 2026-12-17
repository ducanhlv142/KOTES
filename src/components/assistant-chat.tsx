"use client";
import { useI18n } from "@/i18n/client";

import { useRef, useState } from "react";
import { SendHorizontal } from "lucide-react";
import { cn } from "@/lib/utils";

interface Turn {
  role: "user" | "assistant";
  text: string;
}

export function AssistantChat() {
  const { t } = useI18n();
  const [turns, setTurns] = useState<Turn[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const endRef = useRef<HTMLDivElement>(null);

  async function ask(text: string) {
    const q = text.trim();
    if (!q || busy) return;
    const next = [...turns, { role: "user" as const, text: q }];
    setTurns(next);
    setInput("");
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/ai/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: next }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);
      setTurns([...next, { role: "assistant", text: json.reply }]);
    } catch (err) {
      setError((err as Error).message || t.assistant.failed);
    } finally {
      setBusy(false);
      requestAnimationFrame(() => endRef.current?.scrollIntoView({ behavior: "smooth" }));
    }
  }

  return (
    <div className="flex flex-col gap-4">
      {turns.length === 0 ? (
        <div className="flex flex-wrap gap-2">
          {[t.assistant.starter1, t.assistant.starter2, t.assistant.starter3].map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => ask(s)}
              className="rounded-full border border-line px-3 py-1.5 text-sm text-muted hover:border-ink/40 hover:text-ink"
            >
              {s}
            </button>
          ))}
        </div>
      ) : null}

      <ol className="space-y-3" aria-live="polite">
        {turns.map((t, i) => (
          <li
            key={i}
            className={cn(
              "max-w-[85%] rounded-2xl px-4 py-2.5 text-[15px] leading-relaxed whitespace-pre-wrap",
              t.role === "user"
                ? "ml-auto bg-accent/25 text-ink ring-1 ring-accent/30"
                : "bg-surface",
            )}
          >
            {t.text}
          </li>
        ))}
        {busy ? (
          <li className="w-fit rounded-2xl bg-surface px-4 py-2.5 text-sm text-muted">
            {t.assistant.looking}
          </li>
        ) : null}
      </ol>
      {error ? <p className="text-sm text-son">{error}</p> : null}
      <div ref={endRef} />

      <form
        onSubmit={(e) => {
          e.preventDefault();
          void ask(input);
        }}
        className="sticky bottom-20 flex gap-2 rounded-xl bg-paper py-2 md:bottom-4"
      >
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={t.assistant.placeholder}
          aria-label={t.assistant.question}
          maxLength={2000}
          className="min-w-0 flex-1 rounded-full border border-line bg-surface px-4 py-2.5 text-base"
        />
        <button
          type="submit"
          disabled={busy || !input.trim()}
          aria-label={t.assistant.send}
          className="btn-primary rounded-full p-3 text-white disabled:opacity-50"
        >
          <SendHorizontal className="size-5" />
        </button>
      </form>
    </div>
  );
}
