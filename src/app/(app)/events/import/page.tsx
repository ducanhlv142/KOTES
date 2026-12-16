import Link from "next/link";
import { currentUser } from "@/lib/session";
import { ImportClient } from "@/components/import-client";
import { getI18n, titleOf } from "@/i18n/server";

export const generateMetadata = titleOf("import");

export default async function ImportPage() {
  const user = await currentUser();
  const { t } = await getI18n();
  return (
    <div className="mx-auto max-w-2xl">
      <Link href="/events" className="text-sm text-muted hover:text-ink">
        {t.events.back}
      </Link>
      <h1 className="mt-2 mb-1 text-2xl font-bold">{t.meta.import}</h1>
      <p className="mb-6 text-sm text-muted">{t.importer.intro}</p>
      <ImportClient ai={user.ai} />
    </div>
  );
}
