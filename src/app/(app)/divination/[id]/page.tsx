import Link from "next/link";
import { notFound } from "next/navigation";
import { HttpError } from "@/lib/http";
import { currentUser } from "@/lib/session";
import { describe } from "@/modules/divination/registry";
import { findSystem, getProfile } from "@/modules/divination/service";
import { DISCLAIMER } from "@/modules/divination/safety";
import { PLACES } from "@/modules/divination/places";
import { DivinationRunner } from "@/components/divination-runner";

export default async function SystemPage({ params }: PageProps<"/divination/[id]">) {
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
        ‹ Huyền học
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
        disclaimer={DISCLAIMER}
      />
      <details className="mt-10 text-xs text-muted">
        <summary className="cursor-pointer">Nguồn và cách tính</summary>
        <p className="mt-2">{system.dataSource}</p>
      </details>
    </div>
  );
}
