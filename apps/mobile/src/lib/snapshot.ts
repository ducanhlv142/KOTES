// Bản lưu dữ liệu tài khoản trên điện thoại: máy chủ tắt hay mất mạng thì app vẫn mở được lịch,
// sự kiện và ngày sắp tới (tính bằng cùng phần lõi với sổ trên máy). Chỉ để xem, không sửa.
import { File, Paths } from "expo-file-system";
import { emptyBook, handleLocal, type LocalBook } from "@kotes/core/local";
import { currentLocale } from "./i18n";

interface Snapshot {
  me?: { user: object };
  events?: LocalBook["events"];
  prefs?: LocalBook["prefs"];
}

const file = () => new File(Paths.document, "kotes-ban-luu.json");
let snap: Snapshot | null = null;

function read(): Snapshot {
  if (snap) return snap;
  try {
    const f = file();
    snap = f.exists ? (JSON.parse(f.textSync()) as Snapshot) : {};
  } catch {
    snap = {};
  }
  return snap;
}

/** Ghi lại những câu trả lời dùng được khi mất mạng. */
export function remember(path: string, body: unknown) {
  const key = ({ "/api/me": "me", "/api/events": "events", "/api/me/notify": "prefs" } as const)[path];
  if (!key) return;
  const value = key === "events" ? (body as { events: unknown }).events : body;
  snap = { ...read(), [key]: value };
  try {
    const f = file();
    if (!f.exists) f.create();
    f.writeSync(JSON.stringify(snap));
  } catch {
    // Hết bộ nhớ: bỏ qua, chỉ mất phần xem khi mất mạng.
  }
}

/** Trả lời một yêu cầu xem dữ liệu bằng bản lưu; null nếu chưa có gì để trả lời. */
export function fromSnapshot(path: string): unknown {
  const s = read();
  if (!s.me || !s.events) return null;
  const book: LocalBook = { ...emptyBook(), events: s.events, prefs: s.prefs ?? emptyBook().prefs };
  const res = handleLocal(book, { method: "GET", path }, { now: new Date(), locale: currentLocale(), newId: () => "" });
  if (res.status !== 200) return null;
  return path === "/api/me" ? { ...(res.body as object), user: s.me.user } : res.body;
}

export function forgetSnapshot() {
  snap = {};
  const f = file();
  if (f.exists) f.delete();
}
