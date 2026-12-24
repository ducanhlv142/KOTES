/** Chữ thường, bỏ dấu tiếng Việt, để tìm "gio ong noi" ra "Giỗ ông nội". */
export const fold = (s: string): string =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[đĐ]/g, "d")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
