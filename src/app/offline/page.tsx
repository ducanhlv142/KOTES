import Link from "next/link";
import { getI18n, titleOf } from "@/i18n/server";

export const generateMetadata = titleOf("offline");

export default async function OfflinePage() {
  const { t } = await getI18n();
  return (
    <main className="mx-auto flex min-h-screen max-w-sm flex-col justify-center gap-4 p-6 text-center">
      <p className="text-5xl font-extrabold text-son">KOTES</p>
      <h1 className="text-xl font-bold">{t.offline.title}</h1>
      <p className="text-sm text-muted">{t.offline.text}</p>
      <Link href="/convert" className="rounded-lg bg-son py-2.5 font-semibold text-white">
        {t.offline.open}
      </Link>
    </main>
  );
}
