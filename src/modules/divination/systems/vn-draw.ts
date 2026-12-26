// Xin xăm và bói Kiều: hai lối bói rút ngẫu nhiên quen thuộc ở Việt Nam.

import type { DivinationSystem, ReadingItem, Tone } from "../types";
import { getText } from "../fields";
import xamPack from "../../../../knowledge-packs/k09-xam-quan-am.json";
import kieuPack from "../../../../knowledge-packs/k09-truyen-kieu.json";

// ───── Xin xăm ─────
type Level = "Thượng thượng" | "Thượng" | "Trung bình" | "Hạ" | "Hạ hạ";
const LEVEL_TONE: Record<Level, Tone> = {
  "Thượng thượng": "good",
  Thượng: "good",
  "Trung bình": "neutral",
  Hạ: "bad",
  "Hạ hạ": "bad",
};

/** Bộ 36 thẻ KOTES tự soạn theo kiểu xăm chùa: số thẻ, mức và hai câu ý. */
export const XAM: { level: Level; verse: string }[] = [
  {
    level: "Thượng thượng",
    verse: "Trăng lên giữa tháng tròn đầy, việc mong đã tới, chớ chần chừ thêm.",
  },
  { level: "Thượng", verse: "Thuyền xuôi gặp gió thuận chiều, giữ tay chèo chắc là tới bến sớm." },
  { level: "Trung bình", verse: "Mưa phùn qua ngõ chưa tan, việc còn dang dở, đợi nắng hẵng làm." },
  { level: "Thượng", verse: "Cây non mới bén rễ sâu, chăm thêm mùa nữa, quả ngọt về tay." },
  { level: "Hạ", verse: "Đường đèo sương phủ lối mòn, đi chậm hỏi kỹ, đừng ham đường tắt." },
  {
    level: "Trung bình",
    verse: "Chợ chiều người vãn hàng thưa, được ít mà chắc còn hơn chờ nhiều.",
  },
  { level: "Thượng thượng", verse: "Én về báo hiệu xuân sang, nhà có tin vui, cửa mở đón người." },
  { level: "Hạ", verse: "Giếng sâu dây ngắn khó kéo, nhờ người giúp sức mới múc được nước." },
  { level: "Thượng", verse: "Lúa trổ đều bông trên đồng, công sức đã bỏ nay thấy kết quả." },
  {
    level: "Trung bình",
    verse: "Cửa đóng then cài nửa chừng, gõ nhẹ lần nữa, người trong sẽ nghe.",
  },
  { level: "Hạ hạ", verse: "Nước lũ tràn bờ đêm khuya, lui về chỗ cao, giữ người giữ của." },
  { level: "Thượng", verse: "Chim gọi bạn lúc sớm mai, người xa có tin, duyên lành gần kề." },
  { level: "Trung bình", verse: "Gió đổi chiều lúc nửa đêm, kế hoạch nên sửa trước khi bắt tay." },
  { level: "Thượng", verse: "Hoa sen nở giữa đầm lầy, giữ lòng trong sạch, việc tự sáng ra." },
  { level: "Hạ", verse: "Ngựa hay vấp đá ven đường, nghỉ chân xem lại, đừng thúc vội vàng." },
  {
    level: "Trung bình",
    verse: "Đèn dầu leo lét canh khuya, thêm dầu đúng lúc, sáng đến bình minh.",
  },
  {
    level: "Thượng thượng",
    verse: "Rồng gặp mây lành bay cao, việc lớn dám làm, quý nhân đỡ tay.",
  },
  { level: "Hạ", verse: "Lời ra cửa miệng khó thu, im lặng đôi phần, tránh được thị phi." },
  { level: "Thượng", verse: "Suối nhỏ dồn về sông lớn, góp nhặt từng chút, lâu thành của bền." },
  {
    level: "Trung bình",
    verse: "Trăng khuyết rồi lại trăng tròn, việc lúc lên xuống, kiên tâm mà chờ.",
  },
  { level: "Hạ hạ", verse: "Cầu tre lung lay giữa dòng, chưa nên qua vội, tìm lối khác đi." },
  { level: "Thượng", verse: "Bếp ấm khói lên mái tranh, gia đạo yên vui, người nhà thuận hòa." },
  {
    level: "Trung bình",
    verse: "Hạt giống gieo trái mùa mưa, mọc được hay không còn nhờ chăm sóc.",
  },
  { level: "Hạ", verse: "Mây đen kéo tới chân trời, mang áo phòng mưa, việc nhỏ vẫn xong." },
  { level: "Thượng", verse: "Ngọc còn trong đá chờ người, mài giũa đủ ngày, giá trị hiện ra." },
  {
    level: "Trung bình",
    verse: "Hai ngả đường rẽ trước mặt, hỏi người đi trước rồi hẵng chọn lối.",
  },
  {
    level: "Thượng thượng",
    verse: "Cá chép vượt sóng hóa rồng, thi cử công danh, đúng lúc gắng sức.",
  },
  { level: "Hạ", verse: "Nhà dột từ nóc trở xuống, sửa từ gốc rễ, đừng vá chỗ ngoài." },
  { level: "Trung bình", verse: "Nước chảy đá mòn từ từ, việc khó không gấp, bền bỉ sẽ thông." },
  { level: "Thượng", verse: "Cành mai nở sớm đầu năm, người hiền giúp đỡ, đi đâu cũng thuận." },
  { level: "Hạ", verse: "Bóng tối che khuất lối về, tránh đi đêm vắng, việc để sáng mai." },
  { level: "Trung bình", verse: "Chim non tập cánh bên tổ, học thêm chút nữa rồi hãy bay xa." },
  { level: "Hạ hạ", verse: "Gió lớn quật đổ hàng rào, giữ nhà là chính, chưa phải lúc ra." },
  {
    level: "Thượng",
    verse: "Trống chùa vang lúc bình minh, lòng thành được đáp, cầu gì cũng nên.",
  },
  { level: "Trung bình", verse: "Lá vàng rụng để chồi xanh, bỏ cái cũ đi, cái mới sẽ đến." },
  { level: "Hạ", verse: "Đồng tiền rơi xuống ao bèo, cẩn thận tiền bạc, chớ cho vay mượn." },
];

/** 100 thẻ xăm Quan Âm: thơ chữ Hán truyền thống, lời Việt do KOTES diễn. */
export const XAM_QUAN_AM = xamPack.tables.the;
const HANG_TONE: Record<string, Tone> = { Thượng: "good", Trung: "neutral", Hạ: "bad" };

const XAM_TOPICS = ["Gia đạo", "Công việc", "Tình duyên", "Xuất hành", "Cầu tài"];
const XAM_HINTS: Record<Tone, string[]> = {
  good: [
    "Thuận lợi, cứ làm như đã định.",
    "Có người giúp, nên mở lời.",
    "Tin vui đến trong ít ngày.",
    "Được việc, nhớ chia vui với người nhà.",
  ],
  neutral: [
    "Chưa rõ ràng, đợi thêm ít hôm.",
    "Làm từng bước nhỏ thì yên.",
    "Hỏi ý người lớn trước khi quyết.",
    "Được một nửa, phần còn lại do mình.",
  ],
  bad: [
    "Nên hoãn, chọn ngày khác.",
    "Giữ lời ăn tiếng nói.",
    "Cẩn thận giấy tờ, tiền bạc.",
    "Lùi một bước cho yên chuyện.",
  ],
};

/** Gieo hai đồng keo: một sấp một ngửa là được (âm dương). */
export function castKeo(r: () => number): { face: string; ok: boolean } {
  const a = r() < 0.5;
  const b = r() < 0.5;
  if (a !== b) return { face: "Âm dương (một sấp một ngửa)", ok: true };
  return a ? { face: "Hai ngửa (keo cười)", ok: false } : { face: "Hai sấp (keo úp)", ok: false };
}

export const xinXam: DivinationSystem = {
  id: "xin-xam",
  name: "Xin xăm",
  nameEn: "Kau cim (temple fortune sticks)",
  category: "casting",
  purposes: ["general", "work", "love"],
  origin: "Việt Nam, Trung Hoa (chùa, đền)",
  summary:
    "Khấn việc mình hỏi, lắc ống xăm cho một thẻ rơi ra, rồi xin keo âm dương để biết thẻ đã được ứng.",
  mode: "draw",
  fields: [
    {
      name: "set",
      type: "select",
      label: "Bộ thẻ",
      options: [
        { value: "quan-am", label: "Xăm Quan Âm, 100 thẻ" },
        { value: "kotes", label: "Xăm KOTES soạn, 36 thẻ" },
      ],
      default: "quan-am",
    },
    {
      name: "question",
      type: "text",
      label: "Việc muốn hỏi (không bắt buộc)",
      placeholder: "Năm nay chuyển việc có nên không?",
      maxLength: 200,
    },
  ],
  aiFocus:
    "Giải ý thơ của thẻ xăm theo việc người hỏi, dựa vào tích xưa nếu có. Thẻ hạ thì nói theo hướng nên cẩn thận điều gì, không dọa.",
  dataSource:
    "100 thẻ Quan Âm: thơ chữ Hán truyền thống ở chùa, lời Việt và lời khuyên do KOTES viết; mỗi chùa có thể in khác đôi chữ. Bộ 36 thẻ do KOTES tự soạn. Keo âm dương gieo tối đa ba lần như thói quen ở chùa.",
  compute(input, { rng }) {
    const temple = getText(input, "set") !== "kotes";
    const n = rng.int(temple ? XAM_QUAN_AM.length : XAM.length);
    const keo: ReadingItem[] = [];
    for (let i = 1; i <= 3; i++) {
      const k = castKeo(() => rng.next());
      keo.push({ label: `Lần ${i}`, value: k.face, tone: k.ok ? "good" : "neutral" });
      if (k.ok) break;
    }
    const accepted = keo.at(-1)?.tone === "good";
    const question = getText(input, "question").trim();
    const asked = question ? [{ heading: "Việc hỏi", items: [{ value: question }] }] : [];
    const keoSection = {
      heading: "Xin keo",
      items: [
        ...keo,
        {
          label: "Kết quả",
          value: accepted ? "Thẻ đã được ứng" : "Ba lần chưa được keo, nên xin lại hôm khác",
          tone: (accepted ? "good" : "bad") as Tone,
        },
      ],
    };
    if (temple) {
      const q = XAM_QUAN_AM[n];
      return {
        title: `Thẻ số ${q.n}: ${q.tich}`,
        summary: q.y,
        cards: [
          { id: `quan-am-${q.n}`, name: `Thẻ ${q.n}`, keywords: `Hạng ${q.hang.toLowerCase()}` },
        ],
        sections: [
          ...asked,
          keoSection,
          {
            heading: "Thẻ xăm",
            items: [
              { label: "Hạng", value: q.hang, tone: HANG_TONE[q.hang] },
              { label: "Lời khuyên", value: q.khuyen },
              { label: "Tích xưa", value: q.tich, note: q.tichHan },
              {
                label: "Thơ chữ Hán",
                value: `${q.tho[0]}，${q.tho[1]}。`,
                note: `${q.tho[2]}，${q.tho[3]}。`,
              },
            ],
          },
        ],
      };
    }
    const lot = XAM[n];
    const tone = LEVEL_TONE[lot.level];
    return {
      title: `Thẻ số ${n + 1}: ${lot.level}`,
      summary: lot.verse,
      cards: [{ id: `xam-${n + 1}`, name: `Thẻ ${n + 1}`, keywords: lot.level }],
      sections: [
        ...asked,
        keoSection,
        {
          heading: "Lời bàn",
          items: XAM_TOPICS.map((t) => ({
            label: t,
            value: XAM_HINTS[tone][rng.int(XAM_HINTS[tone].length)],
            tone,
          })),
        },
      ],
    };
  },
};

// ───── Bói Kiều ─────
// Toàn văn lấy từ gói tri thức K09 (một nguồn dữ liệu duy nhất cho tra cứu và bói).

/** 3.254 câu Truyện Kiều (Nguyễn Du, thuộc phạm vi công cộng). */
export const KIEU_TEXT: string[] = kieuPack.texts[0].lines;
/** Ý thuận/nghịch KOTES đánh dấu cho một số cặp, theo số câu lục. */
const KIEU_TONES = kieuPack.tables["y-cau"].tones as Record<string, Tone>;

const KIEU_TONE_TEXT: Record<Tone, string> = {
  good: "Câu mang ý sáng: việc hỏi có chiều thuận, cứ vững lòng mà làm.",
  neutral: "Câu mang ý lưng chừng: còn tùy mình chọn và chờ thời.",
  bad: "Câu mang ý buồn: nên thận trọng, chưa vội quyết, giữ hòa khí.",
};

export const boiKieu: DivinationSystem = {
  id: "boi-kieu",
  name: "Bói Kiều",
  nameEn: "Tale of Kieu bibliomancy",
  category: "casting",
  purposes: ["general", "love"],
  origin: "Việt Nam",
  summary:
    "Khấn điều mình hỏi rồi mở Truyện Kiều ngẫu nhiên, lấy một cặp lục bát để đoán việc, như lối bói Kiều xưa.",
  mode: "draw",
  fields: [
    {
      name: "question",
      type: "text",
      label: "Điều muốn hỏi (không bắt buộc)",
      placeholder: "Chuyện tình cảm năm nay ra sao?",
      maxLength: 200,
    },
  ],
  aiFocus:
    "Nhắc ngắn đoạn này nằm ở đâu trong Truyện Kiều, rồi liên hệ ý câu thơ với điều người hỏi bằng giọng nhẹ nhàng, không phán chắc.",
  dataSource:
    "Toàn văn 3.254 câu Truyện Kiều của Nguyễn Du (thuộc phạm vi công cộng) trong gói tri thức k09-truyen-kieu; rút ngẫu nhiên một trong 1.627 cặp lục bát. Ý thuận/nghịch chỉ có ở một số cặp do KOTES đánh dấu.",
  compute(input, { rng }) {
    const pair = rng.int(KIEU_TEXT.length / 2);
    const n = pair * 2 + 1; // số câu lục
    const luc = KIEU_TEXT[n - 1];
    const bat = KIEU_TEXT[n];
    const tone = KIEU_TONES[String(n)];
    const question = getText(input, "question").trim();
    return {
      title: luc.replace(/[,.;:!?]$/, ""),
      summary: `${luc}\n${bat}`,
      sections: [
        ...(question ? [{ heading: "Điều hỏi", items: [{ value: question }] }] : []),
        {
          heading: "Câu Kiều",
          items: [
            { label: `Câu ${n}`, value: luc },
            { label: `Câu ${n + 1}`, value: bat },
          ],
        },
        {
          heading: "Ý câu",
          items: [
            tone
              ? { value: KIEU_TONE_TEXT[tone], tone }
              : {
                  value:
                    "Cặp câu này chưa được đánh dấu ý; hãy tự liên hệ với điều mình hỏi, hoặc bấm diễn giải.",
                },
          ],
        },
      ],
    };
  },
};
