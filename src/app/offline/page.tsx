import Link from "next/link";
import { getI18n, titleOf } from "@/i18n/server";
import { BrandMark } from "@/components/brand-mark";

export const generateMetadata = titleOf("offline");

export default async function OfflinePage() {
  const { t } = await getI18n();
  return (
    <main className="safe-page mx-auto flex min-h-dvh w-full max-w-sm flex-col justify-center gap-4 p-6 text-center">
      <BrandMark size={64} className="mx-auto h-16 w-auto" />
      <h1 className="text-xl font-bold">{t.offline.title}</h1>
      <p className="text-sm text-muted">{t.offline.text}</p>
      <Link href="/convert" className="btn-primary rounded-lg py-2.5 font-semibold text-white">
        {t.offline.open}
      </Link>
    </main>
  );
}
