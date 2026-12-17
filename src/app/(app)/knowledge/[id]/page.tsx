import Link from "next/link";
import { notFound } from "next/navigation";
import { getKnowledge } from "@/modules/knowledge/loader";
import { NATURES } from "@/modules/knowledge/schema";
import { getI18n } from "@/i18n/server";
import { fmt } from "@/i18n/format";

export async function generateMetadata({ params }: PageProps<"/knowledge/[id]">) {
  const id = decodeURIComponent((await params).id);
  const kb = await getKnowledge();
  return {
    title:
      kb.entry(id)?.title ?? kb.text(id.split(".")[0], id.split(".")[1] ?? "")?.title ?? "KOTES",
  };
}

export default async function KnowledgeEntryPage({
  params,
  searchParams,
}: PageProps<"/knowledge/[id]">) {
  const { t } = await getI18n();
  const id = decodeURIComponent((await params).id);
  const sp = await searchParams;
  const kb = await getKnowledge();

  // Văn bản (vd Truyện Kiều): hiện đoạn quanh câu được chọn.
  const [packId, textId] = id.split(".");
  const text = textId ? kb.text(packId, textId) : null;
  if (text) {
    const line = Math.min(Math.max(Number(sp.line) || 1, 1), text.lines.length);
    const from = Math.max(1, line - 10 + ((line - 10) % 2 === 0 ? 1 : 0));
    const to = Math.min(text.lines.length, from + 23);
    const cite = kb.cite(`${id}:${line}`);
    return (
      <div className="mx-auto max-w-2xl">
        <Link href="/knowledge" className="text-sm text-muted hover:text-ink">
          {t.knowledge.back}
        </Link>
        <h1 className="mt-2 text-2xl font-bold">{text.title}</h1>
        <ol className="mt-4 space-y-0.5 rounded-xl bg-surface p-5 font-medium" start={from}>
          {text.lines.slice(from - 1, to).map((l, i) => (
            <li
              key={i}
              className={`flex gap-3 ${from + i === line ? "text-son" : ""} ${(from + i) % 2 === 0 ? "pl-6" : ""}`}
            >
              <span className="w-10 shrink-0 text-right text-xs leading-7 text-muted tabular-nums">
                {from + i}
              </span>
              <span className="leading-7">{l}</span>
            </li>
          ))}
        </ol>
        <nav className="mt-3 flex justify-between text-sm">
          {from > 1 ? (
            <Link href={`?line=${Math.max(1, from - 24)}`} className="underline underline-offset-4">
              {t.knowledge.prev}
            </Link>
          ) : (
            <span />
          )}
          {to < text.lines.length ? (
            <Link href={`?line=${to + 1}`} className="underline underline-offset-4">
              {t.knowledge.next}
            </Link>
          ) : (
            <span />
          )}
        </nav>
        <p className="mt-4 text-xs text-muted">
          {t.knowledge.source}: {cite.map((c) => c.text).join("; ")}
        </p>
      </div>
    );
  }

  const entry = kb.entry(id);
  if (!entry) notFound();
  const pack = kb.packOf(id)!;
  const cites = kb.cite(id);
  return (
    <div className="mx-auto max-w-2xl">
      <Link href="/knowledge" className="text-sm text-muted hover:text-ink">
        {t.knowledge.back}
      </Link>
      <p className="mt-3 text-xs text-kim">
        {pack.title} · {NATURES[entry.nature]}
      </p>
      <h1 className="text-2xl font-bold">{entry.title}</h1>
      <p
        className={`mt-2 inline-block rounded-md px-2 py-0.5 text-xs ${entry.confidence === "unverified" ? "bg-amber-100 text-amber-900 dark:bg-amber-900/40 dark:text-amber-100" : "bg-surface text-muted"}`}
      >
        {t.knowledge.confidence[entry.confidence]} · {t.knowledge.review[entry.review]}
      </p>
      <p className="mt-3 text-[15px] leading-relaxed">{entry.summary}</p>
      {entry.body ? (
        <p className="mt-3 text-[15px] leading-relaxed whitespace-pre-line">{entry.body}</p>
      ) : null}
      {entry.variants?.length ? (
        <section className="mt-5">
          <h2 className="mb-2 font-bold">{t.knowledge.variants}</h2>
          <ul className="space-y-2">
            {entry.variants.map((v) => (
              <li key={v.region} className="rounded-lg bg-surface p-3 text-sm">
                <span className="font-semibold">
                  {t.knowledge.regions[v.region as keyof typeof t.knowledge.regions] ?? v.region}
                  :{" "}
                </span>
                {v.text}
              </li>
            ))}
          </ul>
        </section>
      ) : null}
      {entry.school ? (
        <p className="mt-4 text-sm text-muted">
          {t.knowledge.school}: {entry.school}
        </p>
      ) : null}
      <section className="mt-6 border-t border-line pt-4 text-xs text-muted">
        <p className="font-semibold">{t.knowledge.source}</p>
        <ul className="mt-1 space-y-1">
          {cites.map((c, i) => (
            <li key={i}>
              {c.text}
              {c.source.url ? (
                <>
                  {" "}
                  <a
                    href={c.source.url}
                    className="underline underline-offset-4"
                    rel="noreferrer"
                    target="_blank"
                  >
                    {t.knowledge.link}
                  </a>
                </>
              ) : null}
              {c.source.note ? <span className="block">{c.source.note}</span> : null}
              {c.source.lastVerifiedAt ? (
                <span className="block">
                  {fmt(t.knowledge.verifiedOn, { date: c.source.lastVerifiedAt })}
                </span>
              ) : null}
            </li>
          ))}
        </ul>
        <p className="mt-2">
          {fmt(t.knowledge.packVersion, { id: pack.id, version: pack.version })}
          {pack.updatedAt ? ` · ${fmt(t.knowledge.updatedOn, { date: pack.updatedAt })}` : ""}
        </p>
      </section>
    </div>
  );
}
