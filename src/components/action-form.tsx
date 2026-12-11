"use client";

import { useActionState } from "react";
import { cn } from "@/lib/utils";

interface State {
  error?: string;
  ok?: string;
}

/** Form gọi server action và hiện kết quả/lỗi ngay dưới form. */
export function ActionForm({
  action,
  children,
  className,
}: {
  action: (state: State, fd: FormData) => Promise<State>;
  children: React.ReactNode;
  className?: string;
}) {
  const [state, formAction, pending] = useActionState(action, {});
  return (
    <form action={formAction} className={className} aria-busy={pending}>
      <fieldset disabled={pending} className="contents">
        {children}
      </fieldset>
      {state.error ? (
        <p role="alert" className="mt-2 w-full text-sm text-son">
          {state.error}
        </p>
      ) : null}
      {state.ok ? (
        <p role="status" className={cn("mt-2 w-full text-sm break-all text-muted")}>
          {state.ok}
        </p>
      ) : null}
    </form>
  );
}
