"use client";

import { useEffect, useState } from "react";
import { Copy, Plus, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";

interface Item {
  text: string;
  done: boolean;
}

async function post<T>(url: string, body: unknown, method = "POST"): Promise<T> {
  const res = await fetch(url, {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const json = await res.json();
  if (!res.ok) throw new Error(json.error ?? "Có lỗi xảy ra");
  return json as T;
}

const box = "rounded-xl bg-surface p-5";
const btn =
  "inline-flex items-center gap-1.5 rounded-lg border border-line px-3 py-1.5 text-sm hover:border-ink/40 disabled:opacity-50";

export function EventAssist({
  eventId,
  year,
  ai,
}: {
  eventId: string;
  year: number | null;
  ai: boolean;
}) {
  return (
    <div className="space-y-4">
      {year ? <Checklist eventId={eventId} year={year} ai={ai} /> : null}
      {ai ? <Greetings eventId={eventId} /> : null}
      {ai ? <Gifts eventId={eventId} /> : null}
    </div>
  );
}

function Checklist({ eventId, year, ai }: { eventId: string; year: number; ai: boolean }) {
  const [items, setItems] = useState<Item[]>([]);
  const [draft, setDraft] = useState("");
  const [note, setNote] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [dirty, setDirty] = useState(false);

  useEffect(() => {
    fetch(`/api/events/${eventId}/checklist?year=${year}`)
      .then((r) => r.json())
      .then((j) => setItems(j.items ?? []))
      .catch(() => {});
  }, [eventId, year]);

  const update = (next: Item[]) => {
    setItems(next);
    setDirty(true);
    setStatus(null);
  };

  async function suggest() {
    setBusy(true);
    setStatus(null);
    try {
      const r = await post<{ items: string[]; note: string }>("/api/ai/suggest", {
        type: "checklist",
        eventId,
      });
      const existing = new Set(items.map((i) => i.text.toLowerCase()));
      update([
        ...items,
        ...r.items
          .filter((t) => !existing.has(t.toLowerCase()))
          .map((text) => ({ text, done: false })),
      ]);
      setNote(r.note);
    } catch (err) {
      setStatus((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function save() {
    setBusy(true);
    try {
      await post(`/api/events/${eventId}/checklist`, { year, items }, "PUT");
      setDirty(false);
      setStatus("Đã lưu danh sách.");
    } catch (err) {
      setStatus((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className={box} aria-labelledby="cl-title">
      <div className="mb-3 flex items-center justify-between gap-2">
        <h2 id="cl-title" className="font-bold">
          Chuẩn bị cho năm {year}
        </h2>
        {ai ? (
          <button type="button" onClick={suggest} disabled={busy} className={btn}>
            <Sparkles className="size-4 text-kim" aria-hidden />
            Gợi ý
          </button>
        ) : null}
      </div>
      {items.length === 0 ? (
        <p className="text-sm text-muted">Chưa có việc nào. Thêm tay hoặc bấm Gợi ý.</p>
      ) : null}
      <ul className="space-y-1">
        {items.map((it, i) => (
          <li key={i} className="flex items-start gap-2 text-sm">
            <input
              type="checkbox"
              className="mt-1"
              checked={it.done}
              aria-label={it.text}
              onChange={(e) =>
                update(items.map((x, j) => (j === i ? { ...x, done: e.target.checked } : x)))
              }
            />
            <span className={cn("flex-1", it.done && "text-muted line-through")}>{it.text}</span>
            <button
              type="button"
              onClick={() => update(items.filter((_, j) => j !== i))}
              className="text-muted hover:text-son"
              aria-label={`Bỏ ${it.text}`}
            >
              ×
            </button>
          </li>
        ))}
      </ul>
      {note ? <p className="mt-2 text-xs text-muted">{note}</p> : null}
      <form
        className="mt-3 flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          if (draft.trim()) update([...items, { text: draft.trim(), done: false }]);
          setDraft("");
        }}
      >
        <input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Thêm việc…"
          aria-label="Thêm việc"
          className="min-w-0 flex-1 rounded-md border border-line bg-paper px-3 py-1.5 text-sm"
        />
        <button type="submit" className={btn} aria-label="Thêm">
          <Plus className="size-4" />
        </button>
      </form>
      <div className="mt-3 flex items-center gap-3">
        <button
          type="button"
          onClick={save}
          disabled={busy || !dirty}
          className="rounded-lg bg-son px-4 py-1.5 text-sm font-semibold text-white disabled:opacity-40"
        >
          Lưu danh sách
        </button>
        {status ? <span className="text-sm text-muted">{status}</span> : null}
      </div>
    </section>
  );
}

function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      onClick={() => navigator.clipboard.writeText(text).then(() => setCopied(true))}
      className="inline-flex items-center gap-1 text-xs text-muted hover:text-ink"
    >
      <Copy className="size-3.5" aria-hidden />
      {copied ? "Đã chép" : "Chép"}
    </button>
  );
}

function Greetings({ eventId }: { eventId: string }) {
  const [tone, setTone] = useState("than_mat");
  const [variants, setVariants] = useState<{ label: string; text: string }[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  async function run() {
    setBusy(true);
    setError(null);
    try {
      setVariants(
        (
          await post<{ variants: typeof variants }>("/api/ai/suggest", {
            type: "greeting",
            eventId,
            tone,
          })
        ).variants,
      );
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className={box}>
      <h2 className="mb-3 font-bold">Soạn lời nhắn</h2>
      <div className="flex flex-wrap gap-2">
        <select
          value={tone}
          onChange={(e) => setTone(e.target.value)}
          aria-label="Giọng văn"
          className="rounded-md border border-line bg-paper px-2 py-1.5 text-sm"
        >
          <option value="trang_trong">Trang trọng</option>
          <option value="than_mat">Thân mật</option>
          <option value="hai_huoc">Hài hước</option>
        </select>
        <button type="button" onClick={run} disabled={busy} className={btn}>
          <Sparkles className="size-4 text-kim" aria-hidden />
          {busy ? "Đang viết…" : "Viết giúp"}
        </button>
      </div>
      {error ? <p className="mt-2 text-sm text-son">{error}</p> : null}
      <ul className="mt-3 space-y-3">
        {variants.map((v) => (
          <li key={v.text} className="rounded-lg bg-paper p-3 text-sm">
            <p className="mb-1 text-xs font-medium text-muted">{v.label}</p>
            <p className="whitespace-pre-wrap">{v.text}</p>
            <div className="mt-1 text-right">
              <CopyButton text={v.text} />
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Gifts({ eventId }: { eventId: string }) {
  const [recipient, setRecipient] = useState("");
  const [budget, setBudget] = useState("500.000đ");
  const [ideas, setIdeas] = useState<{ name: string; why: string; price: string }[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  async function run(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      setIdeas(
        (
          await post<{ ideas: typeof ideas }>("/api/ai/suggest", {
            type: "gift",
            eventId,
            recipient,
            budget,
          })
        ).ideas,
      );
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className={box}>
      <h2 className="mb-3 font-bold">Gợi ý quà</h2>
      <form onSubmit={run} className="grid gap-2 sm:grid-cols-[1fr_9rem_auto]">
        <input
          required
          value={recipient}
          onChange={(e) => setRecipient(e.target.value)}
          placeholder="Tặng ai? vd: mẹ, 60 tuổi, thích trồng cây"
          aria-label="Người nhận"
          className="rounded-md border border-line bg-paper px-3 py-1.5 text-sm"
        />
        <input
          required
          value={budget}
          onChange={(e) => setBudget(e.target.value)}
          aria-label="Ngân sách"
          className="rounded-md border border-line bg-paper px-3 py-1.5 text-sm"
        />
        <button type="submit" disabled={busy} className={btn}>
          <Sparkles className="size-4 text-kim" aria-hidden />
          {busy ? "Đang nghĩ…" : "Gợi ý"}
        </button>
      </form>
      {error ? <p className="mt-2 text-sm text-son">{error}</p> : null}
      <ul className="mt-3 divide-y divide-line text-sm">
        {ideas.map((g) => (
          <li key={g.name} className="py-2">
            <p className="font-semibold">
              {g.name} <span className="font-normal text-muted">({g.price})</span>
            </p>
            <p className="text-muted">{g.why}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
