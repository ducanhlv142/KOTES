// Gọi API KOTES bằng token app (Authorization: Bearer). Địa chỉ máy chủ lưu trên máy, đổi được trong Cài đặt.
import Constants from "expo-constants";
import * as SecureStore from "expo-secure-store";
import { currentLocale, currentMessages } from "./i18n";

const TOKEN_KEY = "kotes.token";
const SERVER_KEY = "kotes.server";

export const DEFAULT_SERVER: string = (Constants.expoConfig?.extra?.apiUrl as string | undefined) ?? "https://kotes.example.com";

let token: string | null = null;
let server: string = DEFAULT_SERVER;

export async function loadSession() {
  token = await SecureStore.getItemAsync(TOKEN_KEY);
  server = (await SecureStore.getItemAsync(SERVER_KEY)) ?? DEFAULT_SERVER;
  return { token, server };
}

export async function saveToken(t: string | null) {
  token = t;
  if (t) await SecureStore.setItemAsync(TOKEN_KEY, t);
  else await SecureStore.deleteItemAsync(TOKEN_KEY);
}

export async function saveServer(url: string) {
  server = url.replace(/\/+$/, "");
  await SecureStore.setItemAsync(SERVER_KEY, server);
}

export const getServer = () => server;
export const getToken = () => token;

export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
  ) {
    super(message);
  }
}

export async function api<T>(path: string, init: RequestInit & { json?: unknown } = {}): Promise<T> {
  const { json, ...rest } = init;
  let res: Response;
  try {
    res = await fetch(`${server}${path}`, {
      ...rest,
      headers: {
        Accept: "application/json",
        "Accept-Language": currentLocale(),
        ...(json !== undefined ? { "Content-Type": "application/json" } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...rest.headers,
      },
      body: json !== undefined ? JSON.stringify(json) : rest.body,
    });
  } catch {
    throw new ApiError(currentMessages().system.network, 0);
  }
  if (res.status === 204) return undefined as T;
  const body = (await res.json().catch(() => ({}))) as { error?: string; details?: { message: string }[] };
  if (!res.ok) throw new ApiError(body.details?.[0]?.message ?? body.error ?? currentMessages().system.error(res.status), res.status);
  return body as T;
}
