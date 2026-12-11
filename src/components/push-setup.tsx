"use client";

import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import { Bell, BellOff, Share } from "lucide-react";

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

export function PushSetup({ vapidPublicKey }: { vapidPublicKey: string | null }) {
  const isClient = useSyncExternalStore(
    noop,
    () => true,
    () => false,
  );
  if (!isClient) return <p className="text-muted text-sm">Đang kiểm tra thiết bị…</p>;
  if (!vapidPublicKey) {
    return (
      <p className="text-muted text-sm">
        Máy chủ chưa cấu hình Web Push. Đặt <code>VAPID_PUBLIC_KEY</code> và{" "}
        <code>VAPID_PRIVATE_KEY</code> trong <code>.env</code> (tạo bằng{" "}
        <code>npx web-push generate-vapid-keys</code>).
      </p>
    );
  }
  return <PushSetupInner vapidPublicKey={vapidPublicKey} />;
}

function PushSetupInner({ vapidPublicKey }: { vapidPublicKey: string }) {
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
      const res = await fetch("/api/push/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(sub.toJSON()),
      });
      if (!res.ok) throw new Error((await res.json()).error ?? "Không lưu được");
      setStatus("on");
      setMessage("Đã bật thông báo trên thiết bị này.");
    } catch (err) {
      setMessage(`Không bật được thông báo: ${(err as Error).message}`);
    } finally {
      setBusy(false);
    }
  }, [vapidPublicKey]);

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
      setMessage("Đã tắt thông báo trên thiết bị này.");
    } finally {
      setBusy(false);
    }
  }, []);

  const test = useCallback(async () => {
    setBusy(true);
    const res = await fetch("/api/push/test", { method: "POST" });
    setMessage(res.ok ? "Đã gửi thông báo thử." : `Gửi thử lỗi: ${(await res.json()).error}`);
    setBusy(false);
  }, []);

  if (status === "ios-install") {
    return (
      <div className="space-y-3 text-sm">
        <p>
          Trên iPhone, thông báo chỉ hoạt động khi KOTES được thêm vào Màn hình chính (iOS 16.4 trở
          lên).
        </p>
        <ol className="list-decimal space-y-1 pl-5">
          <li>Mở trang này bằng Safari.</li>
          <li>
            Bấm nút Chia sẻ{" "}
            <Share className="inline size-4 align-text-bottom" aria-label="Chia sẻ" /> ở thanh dưới.
          </li>
          <li>Chọn &ldquo;Thêm vào Màn hình chính&rdquo;, rồi bấm Thêm.</li>
          <li>Mở KOTES từ biểu tượng mới trên màn hình chính, vào Cài đặt và bật thông báo.</li>
        </ol>
      </div>
    );
  }
  if (status === "unsupported") {
    return (
      <p className="text-muted text-sm">
        Trình duyệt này không hỗ trợ thông báo đẩy. Hãy dùng Chrome, Edge, Firefox hoặc Safari mới.
      </p>
    );
  }
  if (status === "no-sw") {
    return (
      <p className="text-muted text-sm">
        Service worker chưa chạy. Thông báo chỉ hoạt động ở bản production (<code>pnpm build</code>{" "}
        rồi <code>pnpm start</code>), qua HTTPS hoặc localhost.
      </p>
    );
  }
  if (status === "denied") {
    return (
      <p className="text-muted text-sm">
        Thông báo đang bị chặn. Mở cài đặt trang web của trình duyệt, cho phép Thông báo cho KOTES
        rồi tải lại trang.
      </p>
    );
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
              className="bg-son rounded-lg px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
            >
              Gửi thông báo thử
            </button>
            <button
              type="button"
              onClick={disable}
              disabled={busy}
              className="border-line inline-flex items-center gap-1.5 rounded-lg border px-4 py-2 text-sm disabled:opacity-50"
            >
              <BellOff className="size-4" aria-hidden />
              Tắt trên thiết bị này
            </button>
          </>
        ) : (
          <button
            type="button"
            onClick={enable}
            disabled={busy || status === "checking"}
            className="bg-son inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
          >
            <Bell className="size-4" aria-hidden />
            Bật thông báo trên thiết bị này
          </button>
        )}
      </div>
      {message ? (
        <p role="status" className="text-muted text-sm">
          {message}
        </p>
      ) : null}
    </div>
  );
}
