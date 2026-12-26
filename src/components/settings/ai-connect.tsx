// Nối tài khoản AI riêng: đăng nhập thẳng (OpenRouter, ChatGPT) hoặc dán khoá (Gemini, Claude, OpenAI).

import { headers } from "next/headers";
import { ExternalLink } from "lucide-react";
import { getI18n } from "@/i18n/server";
import { translateMessage } from "@/i18n/server-messages";
import { AIError } from "@/modules/ai/provider";
import { fmt } from "@/i18n/format";
import { aiConfigured, guestAi } from "@/lib/env";
import {
  KEY_PROVIDERS,
  OPENROUTER_FREE,
  PROVIDER_NAMES,
  type AiModel,
  type KeyProviderId,
} from "@/modules/ai/accounts/catalog";
import { isThisMachine } from "@/modules/ai/accounts/oauth";
import { activeConnection, modelsOf } from "@/modules/ai/accounts/service";
import { ActionForm } from "@/components/action-form";
import { ConfirmButton } from "@/components/confirm-button";
import {
  connectKeyAction,
  disconnectAiAction,
  saveAiModelAction,
} from "@/modules/ai/accounts/actions";

const connectUrl = (id: "openrouter" | "chatgpt") => `/api/ai/connect/${id}`;
const keyProviders = Object.keys(KEY_PROVIDERS) as KeyProviderId[];
const field =
  "h-11 w-full min-w-0 rounded-lg border border-line bg-surface px-3 text-base sm:text-sm";
const plainButton =
  "h-11 rounded-lg border border-line px-4 text-sm font-medium transition-colors hover:border-ink/40";
const loginButton =
  "flex items-center justify-between gap-3 rounded-xl border border-line px-4 py-3 text-left transition-colors hover:border-ink/40";

export async function AiConnect({ user }: { user: { id: string; guest: boolean } }) {
  const { t, locale } = await getI18n();
  const a = t.aiAccount;
  const conn = await activeConnection(user.id);

  if (conn) {
    let models: AiModel[] = [];
    let trouble: string | null = null;
    try {
      models = await modelsOf(conn);
    } catch (err) {
      if (!(err instanceof AIError)) throw err;
      trouble = translateMessage(locale, err.message);
    }
    if (conn.model && !models.some((m) => m.id === conn.model))
      models = [{ id: conn.model, name: conn.model }, ...models];
    const current = models.find((m) => m.id === conn.model);
    return (
      <div className="space-y-4" data-ai-connected={conn.provider}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-sm font-semibold">
              {conn.provider === "chatgpt"
                ? a.usingPlan
                : fmt(a.using, { name: PROVIDER_NAMES[conn.provider] })}
            </p>
            {conn.account ? (
              <p className="mt-0.5 text-xs break-all text-muted">{conn.account}</p>
            ) : null}
          </div>
          <ConfirmButton
            action={disconnectAiAction}
            message={a.disconnectConfirm}
            label={a.disconnect}
          />
        </div>
        {trouble ? (
          <p role="alert" className="text-sm text-son">
            {trouble}
          </p>
        ) : null}
        <ActionForm action={saveAiModelAction} className="flex flex-wrap items-end gap-2">
          <label className="min-w-0 flex-1 text-sm">
            <span className="mb-1.5 block text-muted">{a.model}</span>
            <select name="model" defaultValue={conn.model ?? ""} className={field}>
              {models.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.id === OPENROUTER_FREE ? a.freeAuto : m.name}
                </option>
              ))}
            </select>
          </label>
          <button className={plainButton}>{a.modelSave}</button>
        </ActionForm>
        {current?.free ? <p className="text-xs leading-relaxed text-muted">{a.freeNote}</p> : null}
        {conn.provider === "chatgpt" ? (
          <a
            href="https://help.openai.com/en/articles/20001542-using-your-chatgpt-plan-in-other-apps-and-sites"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 text-sm text-accent-ink underline underline-offset-4"
          >
            {a.manageUsage}
            <ExternalLink className="size-3.5" aria-hidden />
          </a>
        ) : null}
      </div>
    );
  }

  const local = isThisMachine(await headers());
  const shared = aiConfigured && (!user.guest || guestAi);
  return (
    <div className="space-y-3">
      <p className="text-sm leading-relaxed text-muted">{shared ? a.introShared : a.intro}</p>
      {/* Thẻ <a> thường: next/link tải trước sẽ mở phiên đăng nhập khi chưa bấm. */}
      <a href={connectUrl("openrouter")} className={loginButton}>
        <span>
          <span className="block text-sm font-semibold">{a.openrouter}</span>
          <span className="mt-0.5 block text-xs leading-relaxed text-muted">
            {a.openrouterHint}
          </span>
        </span>
        <ExternalLink className="size-4 shrink-0 text-muted" aria-hidden />
      </a>
      {local ? (
        <a href={connectUrl("chatgpt")} className={loginButton}>
          <span>
            <span className="block text-sm font-semibold">{a.chatgpt}</span>
            <span className="mt-0.5 block text-xs leading-relaxed text-muted">{a.chatgptHint}</span>
          </span>
          <ExternalLink className="size-4 shrink-0 text-muted" aria-hidden />
        </a>
      ) : (
        <div className="rounded-xl border border-dashed border-line px-4 py-3">
          <p className="text-sm font-semibold text-muted">ChatGPT</p>
          <p className="mt-0.5 text-xs leading-relaxed text-muted">{a.chatgptLocal}</p>
        </div>
      )}
      <details className="group rounded-xl border border-line px-4 py-3">
        <summary className="cursor-pointer text-sm font-semibold">{a.haveKey}</summary>
        <p className="mt-2 text-xs leading-relaxed text-muted">{a.keyWhy}</p>
        <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm">
          {keyProviders.map((id) => (
            <li key={id}>
              <a
                href={KEY_PROVIDERS[id].url}
                target="_blank"
                rel="noreferrer"
                className="text-accent-ink underline underline-offset-4"
              >
                {fmt(a.getKey, { name: PROVIDER_NAMES[id] })}
              </a>
            </li>
          ))}
        </ul>
        <ActionForm
          action={connectKeyAction}
          className="mt-3 grid gap-2 sm:grid-cols-[10rem_1fr_auto]"
        >
          <select name="provider" aria-label={a.keyProvider} className={field}>
            {keyProviders.map((id) => (
              <option key={id} value={id}>
                {PROVIDER_NAMES[id]}
              </option>
            ))}
          </select>
          <input
            name="key"
            type="password"
            required
            minLength={16}
            maxLength={400}
            autoComplete="off"
            aria-label={a.key}
            placeholder={a.key}
            className={field}
          />
          <button className={plainButton}>{a.keySave}</button>
        </ActionForm>
      </details>
      <p className="text-xs leading-relaxed text-muted">{a.safe}</p>
    </div>
  );
}
