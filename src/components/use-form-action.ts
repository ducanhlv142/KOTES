"use client";

import { startTransition, useActionState } from "react";
import { unstable_isUnrecognizedActionError, unstable_rethrow } from "next/navigation";
import { useI18n } from "@/i18n/client";

/**
 * useActionState cho form nhập liệu, thêm hai điều:
 * - Mất mạng hoặc máy chủ tắt lúc bấm Lưu: báo ngay dưới form thay vì sập cả trang.
 * - Gửi qua onSubmit nên React không tự xóa trắng các ô khi máy chủ báo lỗi.
 * Vẫn phải gắn cả `action` lên form: bấm gửi lúc trang chưa tải xong mã thì React giữ lại rồi gửi sau,
 * không có nó trình duyệt sẽ tự tải lại trang và mất chữ đã gõ.
 */
export function useFormAction<S extends { error?: string }>(
  action: (state: S, fd: FormData) => Promise<S>,
  initial: S,
) {
  const { t } = useI18n();
  const [state, formAction, pending] = useActionState(async (prev: Awaited<S>, fd: FormData) => {
    try {
      return await action(prev, fd);
    } catch (err) {
      unstable_rethrow(err); // chuyển trang sau khi lưu xong
      return {
        ...initial,
        error: unstable_isUnrecognizedActionError(err) ? t.common.updated : t.common.unreachable,
      };
    }
  }, initial as Awaited<S>);
  const onSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    startTransition(() => formAction(fd));
  };
  return { state: state as S, form: { action: formAction, onSubmit }, pending };
}
