import { getI18n } from "@/i18n/server";
import Link from "next/link";
import { notFound } from "next/navigation";
import { HttpError } from "@/lib/http";
import { currentUser } from "@/lib/session";
import { describe } from "@/modules/divination/registry";
import { findSystem, getProfile } from "@/modules/divination/service";
import { PLACES } from "@/modules/divination/places";
import { DivinationRunner } from "@/components/divination-runner";

export default async function SystemPage({ params }: PageProps<"/divination/[id]">) {
  const { t } = await getI18n();
  const user = await currentUser();
  const { id } = await params;
  const system = await findSystem(user.id, id).catch((err) => {
    if (err instanceof HttpError && err.status === 404) notFound();
    throw err;
  });
  const p = await getProfile(user.id);
  return (
    <div className="mx-auto max-w-2xl">
      <Link href="/divination" className="text-sm text-muted hover:text-ink">
        {t.divination.back}
      </Link>
      <h1 className="mt-2 text-2xl font-bold">{system.name}</h1>
      <p className="text-sm text-muted">{system.origin}</p>
      <p className="mt-3 mb-6">{system.summary}</p>
      <DivinationRunner
        system={describe(system)}
        profile={{
          birthDate: p?.birthDate ?? undefined,
          birthTime: p?.birthTime ?? undefined,
          gender: p?.gender ?? undefined,
          fullName: p?.fullName ?? user.name ?? undefined,
          place: p?.place ?? undefined,
        }}
        places={PLACES.map(({ id: pid, name }) => ({ id: pid, name }))}
        ai={user.ai}
        disclaimer={t.divination.disclaimer}
      />
      <details className="mt-10 text-xs text-muted">
        <summary className="cursor-pointer">{t.divination.source}</summary>
        <p className="mt-2">{system.dataSource}</p>
      </details>
    </div>
  );
}
