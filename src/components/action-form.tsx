"use client";

import { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";
import { ShareText } from "@/components/share-text";
import { useFormAction } from "@/components/use-form-action";
import { useI18n } from "@/i18n/client";

interface State {
  error?: string;
  ok?: string;
  /** Link vừa tạo để gửi đi: hiện kèm nút chia sẻ. */
  link?: string;
}

/** Form gọi server action và hiện kết quả/lỗi ngay dưới form. */
export function ActionForm({
  action,
  children,
  className,
  confirm,
}: {
  action: (state: State, fd: FormData) => Promise<State>;
  children: React.ReactNode;
  className?: string;
  /** Câu hỏi lại trước khi gửi, dùng cho việc khó làm lại. */
  confirm?: string;
}) {
  const { t } = useI18n();
  const { state, form: send, pending } = useFormAction<State>(action, {});
  const form = useRef<HTMLFormElement>(null);
  useEffect(() => {
    // Xong thì xóa trắng để nhập tiếp; lỗi thì giữ nguyên chữ đã gõ.
    if (!state.error) form.current?.reset();
  }, [state]);
  return (
    <form
      ref={form}
      action={send.action}
      onSubmit={(e) => {
        if (confirm && !window.confirm(confirm)) e.preventDefault();
        else send.onSubmit(e);
      }}
      className={className}
      aria-busy={pending}
    >
      <fieldset disabled={pending} className="contents">
        {children}
      </fieldset>
      {state.error ? (
        <p role="alert" className="mt-2 w-full text-sm text-son">
          {state.error}
        </p>
      ) : null}
      {state.ok ? (
        <p role="status" className={cn("mt-2 w-full text-sm text-muted")}>
          {state.ok}
        </p>
      ) : null}
      {state.link ? (
        <div className="flex w-full flex-wrap items-center gap-2">
          <input
            readOnly
            defaultValue={state.link}
            key={state.link}
            aria-label={t.family.inviteLink}
            onFocus={(e) => e.currentTarget.select()}
            className="min-w-0 flex-1 basis-56 rounded-lg border border-line bg-surface-2 px-3 py-2 text-sm"
          />
          <ShareText text={state.link} label={t.family.shareLink} copied={t.family.linkCopied} />
        </div>
      ) : null}
    </form>
  );
}
