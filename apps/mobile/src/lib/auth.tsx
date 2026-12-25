// Đăng nhập: mở trang /connect của máy chủ trong trình duyệt hệ thống, người dùng đăng nhập web
// rồi bấm "Cho phép", máy chủ chuyển về kotes://auth?token=… kèm state để chống giả mạo.
import * as Crypto from "expo-crypto";
import * as Device from "expo-device";
import * as WebBrowser from "expo-web-browser";
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { toEventInput } from "@kotes/core/local";
import { ApiError, api, getServer, getToken, loadSession, saveToken } from "./api";
import { createBook, deleteBook, getBook } from "./book";
import { currentMessages } from "./i18n";
import { disableLocalReminders } from "./local-reminders";
import { forgetSnapshot } from "./snapshot";

export interface Me {
  user: {
    id: string;
    /** null: chưa gắn email (dùng không đăng nhập, trên máy hay trên web). */
    email: string | null;
    name: string | null;
    ai: boolean;
    locale?: string;
    /** Dữ liệu nằm trên điện thoại này, không có máy chủ. */
    local?: boolean;
  };
  today: { year: number; month: number; day: number };
}

interface AuthState {
  ready: boolean;
  me: Me | null;
  /** true khi đăng nhập xong. */
  signIn(): Promise<boolean>;
  /** Dùng ngay trên máy, không đăng nhập, không cần máy chủ. */
  startLocal(): Promise<void>;
  signOut(): Promise<void>;
  refresh(): Promise<void>;
  error: string | null;
}

const Ctx = createContext<AuthState | null>(null);
export const REDIRECT = "kotes://auth";

/**
 * Vừa đăng nhập mà trên máy đang có sổ: chuyển sự kiện và cài đặt nhắc lên tài khoản rồi mới xóa sổ.
 * Rớt mạng thì sổ còn nguyên, lần mở app sau làm tiếp; máy chủ bỏ qua sự kiện đã nhận.
 */
async function uploadBook(): Promise<void> {
  const book = getBook();
  if (!book || !getToken()) return;
  const events = book.events.map(toEventInput);
  for (let i = 0; i < events.length; i += 200)
    await api("/api/events/bulk", { method: "POST", json: { events: events.slice(i, i + 200), skipDuplicates: true } });
  if (book.prefs.lunar.enabled || book.prefs.sound !== "default")
    await api("/api/me/notify", { method: "PUT", json: book.prefs });
  deleteBook();
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [me, setMe] = useState<Me | null>(null);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      setMe(await api<Me>("/api/me"));
      // Tải sẵn để có bản lưu dùng khi máy chủ tắt.
      if (getToken()) void Promise.all([api("/api/events"), api("/api/me/notify")]).catch(() => {});
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        await saveToken(null);
        setMe(null);
      } else throw err;
    }
  }, []);

  useEffect(() => {
    (async () => {
      const { token, book } = await loadSession();
      if (token) await uploadBook().catch(() => {});
      if (token || book) await refresh().catch((e) => setError((e as Error).message));
      setReady(true);
    })();
  }, [refresh]);

  const signIn = useCallback(async () => {
    setError(null);
    const state = Crypto.randomUUID();
    const name = Device.deviceName ?? Device.modelName ?? currentMessages().system.phone;
    const url = `${getServer()}/connect?${new URLSearchParams({ redirect: REDIRECT, state, name })}`;
    const res = await WebBrowser.openAuthSessionAsync(url, REDIRECT);
    if (res.type !== "success") return false;
    const back = new URL(res.url);
    if (back.searchParams.get("state") !== state) {
      setError(currentMessages().system.stateMismatch);
      return false;
    }
    const token = back.searchParams.get("token");
    if (!token) return false;
    await saveToken(token);
    await uploadBook().catch((e) => setError((e as Error).message));
    await refresh().catch((e) => setError((e as Error).message));
    return true;
  }, [refresh]);

  const startLocal = useCallback(async () => {
    setError(null);
    createBook();
    await refresh();
  }, [refresh]);

  const signOut = useCallback(async () => {
    if (getToken()) await api("/api/app-logout", { method: "POST" }).catch(() => {});
    else deleteBook();
    await disableLocalReminders();
    await saveToken(null);
    forgetSnapshot();
    setMe(null);
  }, []);

  const value = useMemo(() => ({ ready, me, signIn, startLocal, signOut, refresh, error }), [ready, me, signIn, startLocal, signOut, refresh, error]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAuth(): AuthState {
  const v = useContext(Ctx);
  if (!v) throw new Error("useAuth ngoài AuthProvider");
  return v;
}
