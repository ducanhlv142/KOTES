// Giải mộng: tìm biểu tượng trong lời kể rồi tra từ điển; có AI thì AI đọc cả câu chuyện.

import { getText } from "../fields";
import type { DivinationSystem } from "../types";
import pack from "../../../../knowledge-packs/k09-giai-mong.json";

export const DREAM_SYMBOLS = pack.tables["bieu-tuong"];

const LETTER = "\\p{L}\\p{N}";
/** Từ khóa dài đứng trước: "chó cắn" phải được nhận trước "chó". */
const KEYS = DREAM_SYMBOLS.flatMap((s) => s.tu.map((k) => ({ k: k.normalize("NFC"), s }))).sort(
  (a, b) => b.k.length - a.k.length,
);

/** Biểu tượng có trong lời kể, theo thứ tự xuất hiện; mỗi biểu tượng một lần. */
export function symbolsIn(text: string, limit = 8) {
  let rest = text.normalize("NFC").toLowerCase();
  const found = new Map<string, { at: number; s: (typeof DREAM_SYMBOLS)[number] }>();
  for (const { k, s } of KEYS) {
    const re = new RegExp(`(?<![${LETTER}])${k}(?![${LETTER}])`, "u");
    for (let m = re.exec(rest); m; m = re.exec(rest)) {
      if (!found.has(s.id) || found.get(s.id)!.at > m.index) found.set(s.id, { at: m.index, s });
      // Xóa chỗ đã nhận (giữ độ dài) để từ ngắn nằm trong nó không bị tính lần nữa.
      rest = rest.slice(0, m.index) + " ".repeat(k.length) + rest.slice(m.index + k.length);
    }
  }
  return [...found.values()]
    .sort((a, b) => a.at - b.at)
    .slice(0, limit)
    .map((x) => x.s);
}

export const giaiMong: DivinationSystem = {
  id: "giai-mong",
  name: "Giải mộng",
  nameEn: "Dream interpretation",
  category: "dream",
  purposes: ["self"],
  origin: "Nhiều nền văn hóa",
  summary: `Kể lại giấc mơ, KOTES tìm các biểu tượng trong ${DREAM_SYMBOLS.length} biểu tượng hay gặp: dân gian hiểu sao, tâm lý nhìn thế nào.`,
  mode: "compute",
  fields: [
    {
      name: "dream",
      type: "text",
      label: "Giấc mơ của bạn",
      required: true,
      maxLength: 2000,
      placeholder: "Tôi mơ thấy…",
    },
  ],
  aiFocus:
    "Giải theo biểu tượng dân gian Việt và góc nhìn tâm lý (giấc mơ phản ánh cảm xúc, lo lắng, mong muốn). Tuyệt đối không quy giấc mơ ra con số lô đề, xổ số hay cá cược. Không coi giấc mơ là điềm báo bệnh tật, tai nạn hay cái chết.",
  dataSource: "Từ điển biểu tượng do KOTES biên soạn; không dùng sổ mơ ra số.",
  compute(input) {
    const dream = getText(input, "dream");
    const found = symbolsIn(dream);
    return {
      title: found.length ? found.map((s) => s.ten).join(", ") : "Giấc mơ",
      summary: dream,
      sections: found.length
        ? found.map((s) => ({
            heading: s.ten,
            items: [
              { label: "Dân gian", value: s.danGian },
              { label: "Tâm lý", value: s.tamLy },
            ],
          }))
        : [
            {
              heading: "Chưa nhận ra biểu tượng nào",
              items: [
                {
                  value:
                    "Thử kể rõ hơn: bạn thấy con vật, đồ vật, người hay nơi nào, và lúc đó bạn cảm thấy ra sao.",
                },
              ],
            },
          ],
    };
  },
};
