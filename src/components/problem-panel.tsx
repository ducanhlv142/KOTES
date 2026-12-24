"use client";

import Link from "next/link";
import { useI18n } from "@/i18n/client";

/** Nội dung trang lỗi và trang không tìm thấy, dùng chung trong và ngoài khung app. */
export function ProblemPanel({ missing, retry }: { missing?: boolean; retry?: () => void }) {
  const { t } = useI18n();
  return (
    <div className="mx-auto flex min-h-[60dvh] w-full max-w-sm flex-col justify-center gap-4 p-6 text-center">
      <h1 className="text-xl font-bold">{missing ? t.problem.missing : t.problem.title}</h1>
      <p className="text-sm text-muted">{missing ? t.problem.missingText : t.problem.text}</p>
      {retry ? (
        <button
          type="button"
          onClick={retry}
          className="btn-primary rounded-lg py-2.5 font-semibold text-white"
        >
          {t.problem.retry}
        </button>
      ) : null}
      <Link
        href="/dashboard"
        className={
          retry
            ? "py-1 text-sm font-medium text-accent-ink underline underline-offset-4"
            : "btn-primary rounded-lg py-2.5 font-semibold text-white"
        }
      >
        {t.problem.home}
      </Link>
    </div>
  );
}
