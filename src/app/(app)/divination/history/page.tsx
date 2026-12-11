import Link from "next/link";
import { currentUser } from "@/lib/session";
import { allSystems, listReadings } from "@/modules/divination/service";
import type { Reading } from "@/modules/divination/types";
import { ReadingView } from "@/components/reading-view";

export const metadata = { title: "Lịch sử xem" };

export default async function HistoryPage() {
  const user = await currentUser();
  const [rows, systems] = await Promise.all([listReadings(user.id), allSystems()]);
  const names = new Map(systems.map((s) => [s.id, s.name]));
  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <Link href="/divination" className="text-sm text-muted hover:text-ink">
        ‹ Huyền học
      </Link>
      <h1 className="text-2xl font-bold">Lịch sử xem</h1>
      {rows.length === 0 ? <p className="text-sm text-muted">Chưa có lần xem nào.</p> : null}
      {rows.map((r) => (
        <details key={r.id} className="rounded-xl bg-surface p-4">
          <summary className="cursor-pointer">
            <span className="font-semibold">{names.get(r.systemId) ?? r.systemId}</span>
            <span className="ml-2 text-sm text-muted">
              {r.createdAt.toLocaleString("vi-VN", { timeZone: user.timezone })}
            </span>
          </summary>
          <div className="mt-4">
            <ReadingView reading={JSON.parse(r.result) as Reading} />
            {r.aiText ? (
              <p className="mt-4 rounded-lg bg-kim-soft p-4 text-sm whitespace-pre-wrap">
                {r.aiText}
              </p>
            ) : null}
          </div>
        </details>
      ))}
    </div>
  );
}
