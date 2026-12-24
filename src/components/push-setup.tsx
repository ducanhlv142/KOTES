"use client";

import { useI18n } from "@/i18n/client";
import { fmt } from "@/i18n/format";
import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import { Bell, BellOff, Share } from "lucide-react";
import { Dismissible } from "@/components/dismissible";

type Status = "checking" | "unsupported" | "ios-install" | "denied" | "no-sw" | "off" | "on";

const noop = () => () => {};

function detectEnv() {
  const ua = navigator.userAgent;
  const ios =
    /iPad|iPhone|iPod/.test(ua) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const standalone =
    window.matchMedia("(display-mode: standalone)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true;
  const supported =
    "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
  return { ios, standalone, supported };
}

function urlBase64ToUint8Array(base64: string): Uint8Array<ArrayBuffer> {
  const padded = (base64 + "=".repeat((4 - (base64.length % 4)) % 4))
    .replace(/-/g, "+")
    .replace(/_/g, "/");
  const raw = atob(padded);
  const out = new Uint8Array(new ArrayBuffer(raw.length));
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
  return out;
}

/** Gửi đăng ký của trình duyệt cho máy chủ (gọi lại nhiều lần không sao). */
const saveSubscription = (sub: PushSubscription) =>
  fetch("/api/push/subscribe", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(sub.toJSON()),
  });

/** Thẻ nhắc bật thông báo, chỉ hiện khi máy này chưa nhận được lời nhắc nào từ KOTES. */
export function PushNudge({ vapidPublicKey }: { vapidPublicKey: string }) {
  const isClient = useSyncExternalStore(
    noop,
    () => true,
    () => false,
  );
  return isClient ? <PushSetupInner vapidPublicKey={vapidPublicKey} nudge /> : null;
}

export function PushSetup({ vapidPublicKey }: { vapidPublicKey: string | null }) {
  const { t } = useI18n();
  const isClient = useSyncExternalStore(
    noop,
    () => true,
    () => false,
  );
  if (!isClient) return <p className="text-sm text-muted">{t.push.checking}</p>;
  if (!vapidPublicKey) {
    return <p className="text-sm text-muted">{t.push.notConfigured}</p>;
  }
  return <PushSetupInner vapidPublicKey={vapidPublicKey} />;
}

function PushSetupInner({ vapidPublicKey, nudge }: { vapidPublicKey: string; nudge?: boolean }) {
  const { t } = useI18n();
  const [env] = useState(detectEnv);
  const [status, setStatus] = useState<Status>(() => {
    if (env.ios && !env.standalone) return "ios-install";
    if (!env.supported) return "unsupported";
    if (Notification.permission === "denied") return "denied";
    return "checking";
  });
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (status !== "checking") return;
    navigator.serviceWorker
      .getRegistration()
      .then(async (reg) => {
        if (!reg) return setStatus("no-sw");
        const sub = await reg.pushManager.getSubscription();
        // Trình duyệt còn đăng ký nhưng máy chủ có thể đã mất (đổi tài khoản, cài lại): gửi lại.
        if (sub) await saveSubscription(sub).catch(() => {});
        setStatus(sub ? "on" : "off");
      })
      .catch(() => setStatus("off"));
  }, [status]);

  const enable = useCallback(async () => {
    setBusy(true);
    setMessage(null);
    try {
      const permission = await Notification.requestPermission();
      if (permission !== "granted") {
        setStatus(permission === "denied" ? "denied" : "off");
        return;
      }
      const reg = await navigator.serviceWorker.ready;
      const sub =
        (await reg.pushManager.getSubscription()) ??
        (await reg.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(vapidPublicKey),
        }));
      const res = await saveSubscription(sub);
      if (!res.ok) throw new Error((await res.json()).error ?? t.push.saveFailed);
      setStatus("on");
      setMessage(t.push.enabled);
    } catch (err) {
      setMessage(fmt(t.push.enableFailed, { error: (err as Error).message }));
    } finally {
      setBusy(false);
    }
  }, [vapidPublicKey, t]);

  const disable = useCallback(async () => {
    setBusy(true);
    try {
      const reg = await navigator.serviceWorker.ready;
      const sub = await reg.pushManager.getSubscription();
      if (sub) {
        await fetch("/api/push/subscribe", {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ endpoint: sub.endpoint }),
        });
        await sub.unsubscribe();
      }
      setStatus("off");
      setMessage(t.push.disabled);
    } finally {
      setBusy(false);
    }
  }, [t]);

  const test = useCallback(async () => {
    setBusy(true);
    const res = await fetch("/api/push/test", { method: "POST" });
    setMessage(
      res.ok ? t.push.testSent : fmt(t.push.testFailed, { error: (await res.json()).error }),
    );
    setBusy(false);
  }, [t]);

  if (nudge) {
    if (status !== "off" && status !== "ios-install") return null;
    return (
      <Dismissible id="push" days={14} label={t.nudge.hide} className="mb-6">
        <p className="flex items-center gap-2 font-semibold">
          <Bell className="size-4 shrink-0 text-kim" aria-hidden />
          {t.nudge.title}
        </p>
        <p className="mt-1 mb-3 text-muted">{t.nudge.text}</p>
        <PushSetupInner vapidPublicKey={vapidPublicKey} />
      </Dismissible>
    );
  }
  if (status === "ios-install") {
    return (
      <div className="space-y-3 text-sm">
        <p>{t.push.iosIntro}</p>
        <ol className="list-decimal space-y-1 pl-5">
          <li>{t.push.iosStep1}</li>
          <li>
            {t.push.iosStep2.split("{icon}")[0]}
            <Share className="inline size-4 align-text-bottom" aria-label={t.push.iosShare} />
            {t.push.iosStep2.split("{icon}")[1]}
          </li>
          <li>{t.push.iosStep3}</li>
          <li>{t.push.iosStep4}</li>
        </ol>
      </div>
    );
  }
  if (status === "unsupported") {
    return <p className="text-sm text-muted">{t.push.unsupported}</p>;
  }
  if (status === "no-sw") {
    return <p className="text-sm text-muted">{t.push.noSw}</p>;
  }
  if (status === "denied") {
    return <p className="text-sm text-muted">{t.push.denied}</p>;
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        {status === "on" ? (
          <>
            <button
              type="button"
              onClick={test}
              disabled={busy}
              className="btn-primary rounded-lg px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
            >
              {t.push.sendTest}
            </button>
            <button
              type="button"
              onClick={disable}
              disabled={busy}
              className="inline-flex items-center gap-1.5 rounded-lg border border-line px-4 py-2 text-sm disabled:opacity-50"
            >
              <BellOff className="size-4" aria-hidden />
              {t.push.disable}
            </button>
          </>
        ) : (
          <button
            type="button"
            onClick={enable}
            disabled={busy || status === "checking"}
            className="btn-primary inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
          >
            <Bell className="size-4" aria-hidden />
            {t.push.enable}
          </button>
        )}
      </div>
      {message ? (
        <p role="status" className="text-sm text-muted">
          {message}
        </p>
      ) : null}
    </div>
  );
}
