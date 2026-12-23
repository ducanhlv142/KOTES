// Đăng nhập: mở trang /connect của máy chủ trong trình duyệt hệ thống, người dùng đăng nhập web
// rồi bấm "Cho phép", máy chủ chuyển về kotes://auth?token=… kèm state để chống giả mạo.
import * as Crypto from "expo-crypto";
import * as Device from "expo-device";
import * as WebBrowser from "expo-web-browser";
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { ApiError, api, getServer, loadSession, saveToken } from "./api";
import { currentMessages } from "./i18n";
import { disableLocalReminders } from "./local-reminders";

export interface Me {
  user: { id: string; email: string; name: string | null; timezone: string; ai: boolean; locale?: string };
  today: { year: number; month: number; day: number };
}

interface AuthState {
  ready: boolean;
  me: Me | null;
  signIn(): Promise<void>;
  signOut(): Promise<void>;
  refresh(): Promise<void>;
  error: string | null;
}

const Ctx = createContext<AuthState | null>(null);
export const REDIRECT = "kotes://auth";

export function AuthProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [me, setMe] = useState<Me | null>(null);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      setMe(await api<Me>("/api/me"));
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        await saveToken(null);
        setMe(null);
      } else throw err;
    }
  }, []);

  useEffect(() => {
    (async () => {
      const { token } = await loadSession();
      if (token) await refresh().catch((e) => setError((e as Error).message));
      setReady(true);
    })();
  }, [refresh]);

  const signIn = useCallback(async () => {
    setError(null);
    const state = Crypto.randomUUID();
    const name = Device.deviceName ?? Device.modelName ?? currentMessages().system.phone;
    const url = `${getServer()}/connect?${new URLSearchParams({ redirect: REDIRECT, state, name })}`;
    const res = await WebBrowser.openAuthSessionAsync(url, REDIRECT);
    if (res.type !== "success") return;
    const back = new URL(res.url);
    if (back.searchParams.get("state") !== state) {
      setError(currentMessages().system.stateMismatch);
      return;
    }
    const token = back.searchParams.get("token");
    if (!token) return;
    await saveToken(token);
    await refresh().catch((e) => setError((e as Error).message));
  }, [refresh]);

  const signOut = useCallback(async () => {
    await api("/api/app-logout", { method: "POST" }).catch(() => {});
    await disableLocalReminders();
    await saveToken(null);
    setMe(null);
  }, []);

  const value = useMemo(() => ({ ready, me, signIn, signOut, refresh, error }), [ready, me, signIn, signOut, refresh, error]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAuth(): AuthState {
  const v = useContext(Ctx);
  if (!v) throw new Error("useAuth ngoài AuthProvider");
  return v;
}
