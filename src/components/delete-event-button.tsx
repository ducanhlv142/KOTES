"use client";

import { useTransition } from "react";
import { Trash2 } from "lucide-react";
import { useI18n } from "@/i18n/client";
import { fmt } from "@/i18n/format";

export function DeleteEventButton({
  action,
  title,
}: {
  action: () => Promise<void>;
  title: string;
}) {
  const [pending, start] = useTransition();
  const { t } = useI18n();
  return (
    <button
      type="button"
      disabled={pending}
      onClick={() => {
        if (confirm(fmt(t.events.deleteConfirm, { title }))) start(() => action());
      }}
      className="inline-flex items-center gap-2 rounded-md px-3 py-2 text-sm text-son hover:bg-son-soft disabled:opacity-50"
    >
      <Trash2 className="size-4" aria-hidden />
      {pending ? t.common.deleting : t.events.deleteButton}
    </button>
  );
}
