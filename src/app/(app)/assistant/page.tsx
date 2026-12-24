import Link from "next/link";
import { currentUser } from "@/lib/session";
import { AssistantChat } from "@/components/assistant-chat";
import { getI18n, titleOf } from "@/i18n/server";

export const generateMetadata = titleOf("assistant");

export default async function AssistantPage() {
  const { t } = await getI18n();
  const user = await currentUser();
  return (
    <div className="mx-auto flex max-w-2xl flex-col">
      <h1 className="mb-1 text-2xl font-bold">{t.assistant.title}</h1>
      <p className="mb-6 text-sm text-muted">{t.assistant.intro}</p>
      {user.ai ? (
        <AssistantChat />
      ) : user.guest ? (
        <p className="rounded-xl bg-surface p-5 text-sm">
          {t.guest.aiNeedsLogin}{" "}
          <Link href="/signin?next=/assistant" className="text-son underline underline-offset-4">
            {t.common.signIn}
          </Link>
        </p>
      ) : (
        <p className="rounded-xl bg-surface p-5 text-sm">
          {t.assistant.off.split("{link}")[0]}
          <Link href="/settings" className="text-son underline underline-offset-4">
            {t.assistant.settings}
          </Link>
          {t.assistant.off.split("{link}")[1]}
        </p>
      )}
    </div>
  );
}
