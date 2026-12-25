// Sổ sự kiện lưu ngay trên điện thoại, cho người dùng không cần máy chủ, không đăng nhập.
// Phần tính toán ở @kotes/core/local; ở đây chỉ đọc ghi file trong thư mục riêng của app
// (nằm trong bản sao lưu iCloud/Google của máy, mất khi gỡ app).
import * as Crypto from "expo-crypto";
import { File, Paths } from "expo-file-system";
import { emptyBook, handleLocal, parseBook, type LocalBook } from "@kotes/core/local";
import { currentLocale } from "./i18n";

const NAME = "kotes-so.json";
let book: LocalBook | null = null;

const file = () => new File(Paths.document, NAME);

/** Đọc sổ lúc mở app. null: chưa từng dùng kiểu không đăng nhập. */
export function loadBook(): LocalBook | null {
  const f = file();
  if (!f.exists) return (book = null);
  book = parseBook(f.textSync());
  if (!book) {
    // File hỏng: cất sang tên khác thay vì ghi đè, rồi mở sổ mới.
    f.moveSync(new File(Paths.document, `kotes-so-hong-${Date.now()}.json`));
    save(emptyBook());
  }
  return book;
}

/** Ghi ra file tạm rồi đổi tên: tắt máy giữa chừng vẫn còn nguyên bản cũ. */
function save(next: LocalBook) {
  const tmp = new File(Paths.document, `${NAME}.tmp`);
  if (tmp.exists) tmp.delete();
  tmp.create();
  tmp.writeSync(JSON.stringify(next));
  tmp.moveSync(file(), { overwrite: true });
  book = next;
}

export const getBook = () => book;
export const createBook = () => save(book ?? emptyBook());

export function deleteBook() {
  const f = file();
  if (f.exists) f.delete();
  book = null;
}

/** Trả lời một yêu cầu API bằng sổ trên máy. */
export function askBook(method: string, path: string, json: unknown): { status: number; body?: unknown } {
  const res = handleLocal(
    book ?? emptyBook(),
    { method, path, json },
    { now: new Date(), locale: currentLocale(), newId: () => Crypto.randomUUID() },
  );
  if (res.book) save(res.book);
  return res;
}
