// Gọi API KOTES bằng token app (Authorization: Bearer). Địa chỉ máy chủ lưu trên máy, đổi được trong Cài đặt.
// Chưa đăng nhập mà đã chọn "Dùng luôn" thì cùng lời gọi đó được trả lời bằng sổ trên máy (book.ts).
import Constants from "expo-constants";
import * as SecureStore from "expo-secure-store";
import { askBook, getBook, loadBook } from "./book";
import { currentLocale, currentMessages } from "./i18n";
import { fromSnapshot, remember } from "./snapshot";

const TOKEN_KEY = "kotes.token";
const SERVER_KEY = "kotes.server";

/** Địa chỉ máy chủ điền sẵn khi đóng gói (extra.apiUrl); để trống thì người dùng tự nhập. */
export const DEFAULT_SERVER: string = (Constants.expoConfig?.extra?.apiUrl as string | undefined) ?? "";

let token: string | null = null;
let server: string = DEFAULT_SERVER;

export async function loadSession() {
  token = await SecureStore.getItemAsync(TOKEN_KEY);
  server = (await SecureStore.getItemAsync(SERVER_KEY)) ?? DEFAULT_SERVER;
  const book = loadBook();
  return { token, server, book };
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

/** Địa chỉ người dùng gõ → "https://máy-chủ" (thêm https://, bỏ đường dẫn thừa); null nếu không hợp lệ. */
export function normalizeServer(raw: string): string | null {
  const s = raw.trim();
  if (!s) return null;
  const m = /^(?:(https?):\/\/)?([^\s/?#]+)/i.exec(s);
  if (!m || !/^(localhost|[\w-]+(\.[\w-]+)+)(:\d+)?$/i.test(m[2])) return null;
  return `${(m[1] ?? "https").toLowerCase()}://${m[2].toLowerCase()}`;
}

/** Máy chủ KOTES có đang chạy ở địa chỉ này không. */
export async function serverAlive(url: string): Promise<boolean> {
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), 12_000);
  try {
    const res = await fetch(`${url}/api/health`, { signal: ctl.signal });
    return ((await res.json()) as { ok?: boolean }).ok === true;
  } catch {
    return false;
  } finally {
    clearTimeout(timer);
  }
}

export const getServer = () => server;
export const getToken = () => token;
/** Đang dùng sổ trên máy, không có máy chủ. */
export const isLocal = () => !token && getBook() !== null;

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
  if (isLocal()) {
    const { status, body } = askBook(rest.method ?? "GET", path, json);
    return finish<T>(status, body as ErrorBody);
  }
  const reading = !rest.method || rest.method === "GET";
  // Máy chủ là máy tính ở nhà, hay tắt: khi xem dữ liệu thì chỉ chờ một lúc rồi dùng bản lưu.
  const ctl = new AbortController();
  const timer = reading ? setTimeout(() => ctl.abort(), 12_000) : undefined;
  let res: Response;
  try {
    res = await fetch(`${server}${path}`, {
      ...rest,
      signal: ctl.signal,
      headers: {
        Accept: "application/json",
        "Accept-Language": currentLocale(),
        ...(json !== undefined ? { "Content-Type": "application/json" } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...rest.headers,
      },
      body: json !== undefined ? JSON.stringify(json) : rest.body,
    });
    // Đường hầm còn sống nhưng máy chủ tắt thì trả 502-530.
    if (res.status >= 502) throw new Error("server down");
  } catch {
    const saved = reading ? fromSnapshot(path) : null;
    if (saved) {
      offline = true;
      return saved as T;
    }
    throw new ApiError(currentMessages().system.network, 0);
  } finally {
    clearTimeout(timer);
  }
  offline = false;
  if (res.status === 204) return undefined as T;
  const body = finish<T>(res.status, (await res.json().catch(() => ({}))) as ErrorBody);
  if (reading) remember(path, body);
  return body;
}

let offline = false;
/** Câu trả lời gần nhất lấy từ bản lưu vì không tới được máy chủ. */
export const isOffline = () => offline;

type ErrorBody = { error?: string; details?: { message: string }[] } | undefined;

function finish<T>(status: number, body: ErrorBody): T {
  if (status >= 400)
    throw new ApiError(body?.details?.[0]?.message ?? body?.error ?? currentMessages().system.error(status), status);
  return body as T;
}
