"use client";
import { fmt } from "@/i18n/format";
import { useI18n } from "@/i18n/client";

import { useCallback, useEffect, useState } from "react";
import { cn } from "@/lib/utils";

interface Assignment {
  id: string;
  task: string;
  done: boolean;
  year: number | null;
  assignee: { id: string; name: string | null; email: string };
}

/** Phân công việc chuẩn bị cho thành viên nhóm; người được giao nhận nội dung này trong lời nhắc. */
export function AssignmentPanel({
  eventId,
  year,
  members,
  me,
  canEdit,
}: {
  eventId: string;
  year: number;
  members: { id: string; name: string }[];
  me: string;
  canEdit: boolean;
}) {
  const { t } = useI18n();
  const [items, setItems] = useState<Assignment[]>([]);
  const [task, setTask] = useState("");
  const [assignee, setAssignee] = useState(members[0]?.id ?? "");
  const [everyYear, setEveryYear] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    const r = await fetch(`/api/events/${eventId}/assignments?year=${year}`);
    if (r.ok) setItems((await r.json()).assignments);
  }, [eventId, year]);

  useEffect(() => {
    let alive = true;
    fetch(`/api/events/${eventId}/assignments?year=${year}`)
      .then((r) => (r.ok ? r.json() : { assignments: [] }))
      .then((j) => alive && setItems(j.assignments));
    return () => {
      alive = false;
    };
  }, [eventId, year]);

  async function add(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const r = await fetch(`/api/events/${eventId}/assignments`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ assigneeId: assignee, task, year: everyYear ? null : year }),
    });
    if (!r.ok) return setError((await r.json()).error);
    setTask("");
    await load();
  }

  async function toggle(a: Assignment) {
    await fetch(`/api/assignments/${a.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ done: !a.done }),
    });
    await load();
  }

  async function remove(a: Assignment) {
    await fetch(`/api/assignments/${a.id}`, { method: "DELETE" });
    await load();
  }

  return (
    <section className="rounded-xl bg-surface p-5">
      <h2 className="mb-3 font-bold">{fmt(t.assign.title, { year })}</h2>
      {items.length === 0 ? <p className="text-sm text-muted">{t.assign.none}</p> : null}
      <ul className="space-y-1.5">
        {items.map((a) => (
          <li key={a.id} className="flex items-start gap-2 text-sm">
            <input
              type="checkbox"
              className="mt-1"
              checked={a.done}
              disabled={!canEdit && a.assignee.id !== me}
              onChange={() => toggle(a)}
              aria-label={fmt(t.assign.done, { task: a.task })}
            />
            <span className={cn("flex-1", a.done && "text-muted line-through")}>
              <span className="font-medium">
                {a.assignee.id === me
                  ? t.assign.you
                  : (members.find((m) => m.id === a.assignee.id)?.name ??
                    a.assignee.name ??
                    t.guest.name)}
              </span>
              : {a.task}
              {a.year === null ? <span className="text-muted">{t.assign.everyYear}</span> : null}
            </span>
            {canEdit ? (
              <button
                type="button"
                onClick={() => remove(a)}
                className="text-muted hover:text-son"
                aria-label={fmt(t.assign.remove, { task: a.task })}
              >
                ×
              </button>
            ) : null}
          </li>
        ))}
      </ul>
      {canEdit ? (
        <form onSubmit={add} className="mt-4 grid gap-2 sm:grid-cols-[10rem_1fr_auto]">
          <select
            value={assignee}
            onChange={(e) => setAssignee(e.target.value)}
            aria-label="Giao cho"
            className="rounded-md border border-line bg-paper px-2 py-1.5 text-sm"
          >
            {members.map((m) => (
              <option key={m.id} value={m.id}>
                {m.id === me ? t.assign.me : m.name}
              </option>
            ))}
          </select>
          <input
            value={task}
            onChange={(e) => setTask(e.target.value)}
            required
            maxLength={200}
            placeholder={t.assign.taskPlaceholder}
            aria-label={t.assign.task}
            className="rounded-md border border-line bg-paper px-3 py-1.5 text-sm"
          />
          <button className="btn-primary rounded-lg px-4 py-1.5 text-sm font-semibold text-white">
            Giao
          </button>
          <label className="flex items-center gap-2 text-sm text-muted sm:col-span-3">
            <input
              type="checkbox"
              checked={everyYear}
              onChange={(e) => setEveryYear(e.target.checked)}
            />
            {t.assign.everyYearCheck}
          </label>
        </form>
      ) : null}
      {error ? <p className="mt-2 text-sm text-son">{error}</p> : null}
    </section>
  );
}
