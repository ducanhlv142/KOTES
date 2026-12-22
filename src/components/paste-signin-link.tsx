"use client";

// Trên iPhone, app thêm vào Màn hình chính không dùng chung cookie với Safari, còn link trong
// email luôn mở bằng Safari. Ô này cho dán link vào chính app để đăng nhập ở đúng chỗ.

import { useState } from "react";
import { useI18n } from "@/i18n/client";

import { callbackTarget } from "@/lib/signin-link";

/** Chỉ nhận link đăng nhập của chính máy chủ này (link xác nhận hoặc link callback). */
export const signInLinkTarget = callbackTarget;

export function PasteSignInLink() {
  const { t } = useI18n();
  const [value, setValue] = useState("");
  const [error, setError] = useState(false);
  return (
    <form
      className="flex flex-col gap-2 rounded-lg border border-line p-3 text-sm"
      onSubmit={(e) => {
        e.preventDefault();
        const target = signInLinkTarget(value, window.location.origin);
        if (!target) return setError(true);
        window.location.href = target;
      }}
    >
      <label htmlFor="signin-link" className="text-muted">
        {t.signin.pasteHint}
      </label>
      <input
        id="signin-link"
        type="url"
        inputMode="url"
        autoComplete="off"
        value={value}
        onChange={(e) => {
          setValue(e.target.value);
          setError(false);
        }}
        placeholder={t.signin.pastePlaceholder}
        className="rounded-lg border border-line bg-surface px-3 py-2.5 text-base"
      />
      {error ? (
        <p role="alert" className="text-son">
          {t.signin.pasteInvalid}
        </p>
      ) : null}
      <button className="rounded-lg border border-line bg-surface px-3 py-2.5 font-medium hover:border-ink/40">
        {t.signin.pasteOpen}
      </button>
    </form>
  );
}
