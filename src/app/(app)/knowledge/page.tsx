import Link from "next/link";
import { Search } from "lucide-react";
import { getKnowledge, searchKnowledge } from "@/modules/knowledge/loader";
import { DOMAINS, NATURES } from "@/modules/knowledge/schema";
import { getI18n, titleOf } from "@/i18n/server";
import { fmt } from "@/i18n/format";

export const generateMetadata = titleOf("knowledge");

export default async function KnowledgePage({ searchParams }: PageProps<"/knowledge">) {
  const { t } = await getI18n();
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q.slice(0, 200) : "";
  const pack = typeof sp.pack === "string" ? sp.pack : undefined;
  const kb = await getKnowledge();
  const packs = kb.list();
  const hits = q ? await searchKnowledge(q, { limit: 30, packId: pack }) : [];

  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="text-2xl font-bold">{t.knowledge.title}</h1>
      <p className="mt-1 text-sm text-muted">{t.knowledge.intro}</p>

      <form className="mt-5 flex gap-2" role="search">
        <label className="relative flex-1">
          <span className="sr-only">{t.knowledge.search}</span>
          <Search
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted"
            aria-hidden
          />
          <input
            name="q"
            defaultValue={q}
            placeholder={t.knowledge.placeholder}
            className="w-full rounded-lg border border-line bg-surface py-2.5 pr-3 pl-9 text-base"
          />
        </label>
        {pack ? <input type="hidden" name="pack" value={pack} /> : null}
        <button className="btn-primary rounded-lg px-4 font-semibold text-white">
          {t.knowledge.search}
        </button>
      </form>

      {q ? (
        <section className="mt-6" aria-label={t.knowledge.results}>
          <p className="mb-2 text-sm text-muted">
            {fmt(t.knowledge.resultCount, { n: hits.length, q })}
            {pack ? (
              <>
                {" "}
                <Link
                  href={`/knowledge?q=${encodeURIComponent(q)}`}
                  className="underline underline-offset-4"
                >
                  {t.knowledge.allPacks}
                </Link>
              </>
            ) : null}
          </p>
          {hits.length === 0 ? (
            <p className="rounded-xl border border-dashed border-line p-6 text-center text-muted">
              {t.knowledge.noResults}
            </p>
          ) : (
            <ul className="divide-y divide-line overflow-hidden rounded-xl bg-surface">
              {hits.map((h) => (
                <li key={h.id}>
                  <Link
                    href={
                      h.kind === "entry"
                        ? `/knowledge/${encodeURIComponent(h.id)}`
                        : `/knowledge/${encodeURIComponent(h.id.split(":")[0])}?line=${h.id.split(":")[1]}`
                    }
                    className="block px-4 py-3 hover:bg-paper/70"
                  >
                    <p className="font-semibold">{h.title}</p>
                    <p className="line-clamp-2 text-sm text-muted">{h.snippet}</p>
                    <p className="mt-0.5 text-xs text-kim">
                      {packs.find((p) => p.id === h.packId)?.title}
                    </p>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      ) : (
        <section className="mt-6" aria-label={t.knowledge.packs}>
          <h2 className="mb-2 text-sm font-semibold text-muted">{t.knowledge.packs}</h2>
          <ul className="grid gap-3 sm:grid-cols-2">
            {packs.map((p) => (
              <li key={p.id} className="rounded-xl bg-surface p-4">
                <p className="text-xs text-kim">
                  {p.domain} · {DOMAINS[p.domain as keyof typeof DOMAINS]}
                </p>
                <p className="font-semibold">{p.title}</p>
                <p className="mt-1 text-xs text-muted">
                  {fmt(t.knowledge.packStats, {
                    entries: p.entries,
                    lines: p.lines,
                    version: p.version,
                  })}
                </p>
              </li>
            ))}
          </ul>
          <p className="mt-4 text-xs text-muted">{Object.values(NATURES).join("; ")}</p>
        </section>
      )}
    </div>
  );
}
