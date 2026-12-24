// CSV đơn giản theo RFC 4180: ngoặc kép, xuống dòng trong ô. Dấu ngăn cột tự nhận theo dòng đầu:
// Excel cài vùng Việt Nam xuất dấu chấm phẩy, chép thẳng từ bảng tính ra thì là tab.

function delimiterOf(firstLine: string): string {
  const count = (d: string) => firstLine.split(d).length;
  return [",", ";", "\t"].reduce((best, d) => (count(d) > count(best) ? d : best));
}

export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  const src = text.replace(/^\uFEFF/, "");
  const delimiter = delimiterOf(src.split(/[\r\n]/, 1)[0]);
  for (let i = 0; i < src.length; i++) {
    const ch = src[i];
    if (quoted) {
      if (ch === '"' && src[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') quoted = false;
      else cell += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === delimiter) {
      row.push(cell);
      cell = "";
    } else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && src[i + 1] === "\n") i++;
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
    } else cell += ch;
  }
  if (cell !== "" || row.length) {
    row.push(cell);
    rows.push(row);
  }
  return rows.filter((r) => r.some((c) => c.trim() !== ""));
}

export function toCsv(rows: (string | number | boolean | null | undefined)[][]): string {
  const esc = (v: string | number | boolean | null | undefined) => {
    const s = v == null ? "" : String(v);
    // Chặn công thức khi mở bằng Excel (CSV injection).
    const safe = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
    return /[",\r\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
  };
  // BOM để Excel nhận đúng tiếng Việt.
  return "\uFEFF" + rows.map((r) => r.map(esc).join(",")).join("\r\n") + "\r\n";
}

/** File mẫu để điền rồi nhập lại; tiêu đề cột theo ngôn ngữ người dùng đọc được. */
export function sampleCsv(vietnamese: boolean): string {
  return toCsv(
    vietnamese
      ? [
          ["Tên", "Loại", "Lịch", "Ngày", "Tháng", "Năm", "Nhuận", "Lặp", "Ghi chú"],
          ["Giỗ ông nội", "giỗ", "âm", 12, 3, 2010, "", "hằng năm", "Làm ở nhà bác Hai"],
          ["Sinh nhật mẹ", "sinh nhật", "dương", 20, 10, 1965, "", "hằng năm", ""],
          ["Ngày cưới", "cưới", "dương", 8, 12, 2020, "", "hằng năm", ""],
        ]
      : [
          [
            "title",
            "kind",
            "calendar",
            "day",
            "month",
            "year",
            "isLeapMonth",
            "recurrence",
            "note",
          ],
          ["Grandfather's memorial", "memorial", "lunar", 12, 3, 2010, "", "yearly", ""],
          ["Mom's birthday", "birthday", "solar", 20, 10, 1965, "", "yearly", ""],
          ["Wedding day", "wedding", "solar", 8, 12, 2020, "", "yearly", ""],
        ],
  );
}
