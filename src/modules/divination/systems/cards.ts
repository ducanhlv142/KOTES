// Hệ rút bài/thẻ: Tarot, Lenormand, Rune, Omikuji. Kết quả ngẫu nhiên có seed để xem lại.

import { TAROT } from "../data/tarot";
import { getText } from "../fields";
import type { DivinationSystem, ReadingCard } from "../types";

const questionField = {
  name: "question",
  type: "text",
  label: "Câu hỏi (không bắt buộc)",
  placeholder: "Điều bạn đang băn khoăn…",
  maxLength: 300,
} as const;

export const TAROT_SPREADS: Record<string, { label: string; positions: string[] }> = {
  one: { label: "1 lá: thông điệp hôm nay", positions: ["Thông điệp"] },
  three: {
    label: "3 lá: quá khứ, hiện tại, tương lai",
    positions: ["Quá khứ", "Hiện tại", "Xu hướng tới"],
  },
  love: { label: "3 lá: tình cảm", positions: ["Bạn", "Người kia", "Mối quan hệ"] },
  choice: {
    label: "4 lá: chọn giữa hai hướng",
    positions: ["Hiện trạng", "Hướng A", "Hướng B", "Lời khuyên"],
  },
  celtic: {
    label: "10 lá: Celtic Cross",
    positions: [
      "Hiện tại",
      "Thử thách",
      "Gốc rễ",
      "Quá khứ gần",
      "Mục tiêu",
      "Tương lai gần",
      "Bản thân",
      "Môi trường",
      "Hy vọng và nỗi sợ",
      "Kết quả có thể",
    ],
  },
};

export const tarot: DivinationSystem = {
  id: "tarot",
  name: "Tarot",
  nameEn: "Tarot",
  category: "cards",
  purposes: ["love", "work", "self", "general"],
  origin: "Châu Âu (Ý, Pháp; hệ Rider–Waite–Smith)",
  summary: "Rút bài theo kiểu trải, mỗi lá có ý xuôi/ngược. Câu hỏi càng cụ thể, gợi ý càng sát.",
  mode: "draw",
  fields: [
    {
      name: "spread",
      type: "select",
      label: "Kiểu trải",
      options: Object.entries(TAROT_SPREADS).map(([value, s]) => ({ value, label: s.label })),
      default: "three",
    },
    questionField,
  ],
  aiFocus:
    "Liên kết các lá theo vị trí trong kiểu trải, nói về xu hướng và lựa chọn, không khẳng định tương lai cố định.",
  dataSource: "78 lá cấu trúc Rider–Waite–Smith; ý nghĩa ngắn do KOTES biên soạn; ngược 50%.",
  compute(input, { rng }) {
    const spread = TAROT_SPREADS[getText(input, "spread")] ?? TAROT_SPREADS.three;
    const drawn = rng.shuffle(TAROT).slice(0, spread.positions.length);
    const cards: ReadingCard[] = drawn.map((c, i) => {
      const reversed = rng.next() < 0.5;
      return {
        id: c.id,
        name: c.name,
        position: spread.positions[i],
        reversed,
        keywords: reversed ? c.rev : c.up,
      };
    });
    return {
      title: spread.label,
      summary: getText(input, "question") || undefined,
      cards,
      sections: [
        {
          heading: "Các lá",
          items: cards.map((c) => ({
            label: c.position,
            value: `${c.name}${c.reversed ? " (ngược)" : ""}`,
            note: c.keywords,
          })),
        },
      ],
    };
  },
};

const LENORMAND: [string, string, string][] = [
  ["Rider", "Kỵ Sĩ", "tin tức, người đến nhanh"],
  ["Clover", "Cỏ Bốn Lá", "may mắn nhỏ, cơ hội thoáng qua"],
  ["Ship", "Con Tàu", "đi xa, thay đổi, khát khao"],
  ["House", "Ngôi Nhà", "gia đình, sự ổn định"],
  ["Tree", "Cái Cây", "sức khỏe, phát triển chậm mà chắc"],
  ["Clouds", "Mây", "mơ hồ, chưa rõ ràng"],
  ["Snake", "Con Rắn", "đường vòng, người khéo léo"],
  ["Coffin", "Quan Tài", "kết thúc, khép lại"],
  ["Bouquet", "Bó Hoa", "niềm vui, lời mời, quà"],
  ["Scythe", "Lưỡi Hái", "quyết định nhanh, cắt bỏ"],
  ["Whip", "Roi", "tranh cãi, lặp lại"],
  ["Birds", "Đôi Chim", "trò chuyện, chút bồn chồn"],
  ["Child", "Đứa Trẻ", "khởi đầu nhỏ, hồn nhiên"],
  ["Fox", "Con Cáo", "khôn ngoan, cẩn trọng, công việc"],
  ["Bear", "Con Gấu", "sức mạnh, tài chính, người che chở"],
  ["Stars", "Các Vì Sao", "định hướng, hy vọng"],
  ["Stork", "Con Cò", "đổi mới, chuyển dời"],
  ["Dog", "Con Chó", "bạn bè, lòng trung thành"],
  ["Tower", "Tòa Tháp", "tổ chức, khoảng cách, chính quy"],
  ["Garden", "Khu Vườn", "cộng đồng, sự kiện đông người"],
  ["Mountain", "Ngọn Núi", "trở ngại, cần kiên nhẫn"],
  ["Crossroads", "Ngã Rẽ", "lựa chọn, nhiều hướng"],
  ["Mice", "Bầy Chuột", "hao mòn, lo lắng nhỏ"],
  ["Heart", "Trái Tim", "tình yêu, lòng tốt"],
  ["Ring", "Chiếc Nhẫn", "cam kết, hợp đồng"],
  ["Book", "Quyển Sách", "bí mật, học hỏi"],
  ["Letter", "Lá Thư", "giấy tờ, tin nhắn"],
  ["Man", "Người Đàn Ông", "nam giới quan trọng, hoặc chính bạn"],
  ["Woman", "Người Phụ Nữ", "nữ giới quan trọng, hoặc chính bạn"],
  ["Lily", "Hoa Huệ", "bình yên, trưởng thành"],
  ["Sun", "Mặt Trời", "thành công, năng lượng tốt"],
  ["Moon", "Mặt Trăng", "cảm xúc, được ghi nhận"],
  ["Key", "Chìa Khóa", "lời giải, chắc chắn"],
  ["Fish", "Con Cá", "tiền bạc, dòng chảy"],
  ["Anchor", "Mỏ Neo", "ổn định, bền lâu"],
  ["Cross", "Thập Tự", "trách nhiệm, thử thách cần đi qua"],
];

export const lenormand: DivinationSystem = {
  id: "lenormand",
  name: "Lenormand",
  nameEn: "Lenormand",
  category: "cards",
  purposes: ["general", "love", "work"],
  origin: "Đức/Pháp, thế kỷ 19",
  summary: "36 lá hình ảnh đời thường, đọc thành câu theo cặp. Hợp câu hỏi cụ thể, ngắn hạn.",
  mode: "draw",
  fields: [
    {
      name: "count",
      type: "select",
      label: "Số lá",
      options: [
        { value: "3", label: "3 lá (một câu)" },
        { value: "5", label: "5 lá (đọc theo dòng)" },
      ],
      default: "3",
    },
    questionField,
  ],
  aiFocus:
    "Đọc Lenormand theo cặp liền nhau như một câu, cụ thể và đời thường, không dùng ý nghĩa Tarot.",
  dataSource: "Bộ 36 lá Petit Lenormand; ý nghĩa ngắn do KOTES biên soạn; không đọc ngược.",
  compute(input, { rng }) {
    const n = Number(getText(input, "count")) === 5 ? 5 : 3;
    const cards = rng
      .shuffle(LENORMAND.map((c, i) => ({ c, i })))
      .slice(0, n)
      .map(({ c, i }, k) => ({
        id: `lenormand-${i + 1}`,
        name: `${i + 1}. ${c[1]}`,
        position: `Lá ${k + 1}`,
        keywords: c[2],
      }));
    return {
      title: `Lenormand ${n} lá`,
      summary: getText(input, "question") || undefined,
      cards,
      sections: [
        {
          heading: "Dòng bài",
          items: cards.map((c) => ({ label: c.position, value: c.name, note: c.keywords })),
        },
      ],
    };
  },
};

const RUNES: [string, string, string | null][] = [
  ["Fehu", "của cải, thành quả", "mất mát, chi tiêu quá"],
  ["Uruz", "sức lực, sức khỏe", "yếu sức, bỏ lỡ"],
  ["Thurisaz", "lá chắn, thử thách", "liều lĩnh"],
  ["Ansuz", "lời nói, lời khuyên", "hiểu lầm"],
  ["Raidho", "hành trình, nhịp đúng", "lệch hướng"],
  ["Kenaz", "hiểu biết, ánh sáng", "mất cảm hứng"],
  ["Gebo", "trao đổi, quan hệ cân bằng", null],
  ["Wunjo", "niềm vui, hòa hợp", "buồn bực"],
  ["Hagalaz", "biến cố ngoài ý muốn", null],
  ["Nauthiz", "thiếu thốn, cần kiên nhẫn", "bức bách"],
  ["Isa", "đứng yên, tạm dừng", null],
  ["Jera", "mùa gặt, chu kỳ", null],
  ["Eihwaz", "bền bỉ, chuyển hóa", null],
  ["Perthro", "điều chưa biết, cơ may", "bí mật chưa mở"],
  ["Algiz", "bảo vệ, che chở", "dễ tổn thương"],
  ["Sowilo", "thành công, sinh lực", null],
  ["Tiwaz", "công bằng, dũng cảm", "thiếu quyết đoán"],
  ["Berkano", "khởi sinh, chăm sóc", "trì trệ"],
  ["Ehwaz", "đồng hành, tiến triển", "lạc nhịp"],
  ["Mannaz", "bản thân, cộng đồng", "cô lập"],
  ["Laguz", "trực giác, dòng chảy", "rối cảm xúc"],
  ["Ingwaz", "hoàn tất, nảy mầm", null],
  ["Dagaz", "bừng sáng, bước ngoặt", null],
  ["Othala", "gia sản, cội nguồn", "xa cội nguồn"],
];

export const rune: DivinationSystem = {
  id: "rune",
  name: "Rune",
  nameEn: "Elder Futhark runes",
  category: "casting",
  purposes: ["general", "self"],
  origin: "Bắc Âu (Germanic, Elder Futhark)",
  summary: "Rút 1 hoặc 3 viên rune. Vài rune đối xứng không có chiều ngược.",
  mode: "draw",
  fields: [
    {
      name: "count",
      type: "select",
      label: "Số viên",
      options: [
        { value: "1", label: "1 viên: lời nhắn" },
        { value: "3", label: "3 viên: tình hình, thử thách, hướng đi" },
      ],
      default: "1",
    },
    questionField,
  ],
  dataSource:
    "24 rune Elder Futhark; rune đối xứng (Gebo, Hagalaz, Isa, Jera, Eihwaz, Sowilo, Ingwaz, Dagaz) không ngược; ý nghĩa ngắn do KOTES biên soạn.",
  compute(input, { rng }) {
    const n = getText(input, "count") === "3" ? 3 : 1;
    const pos = n === 1 ? ["Lời nhắn"] : ["Tình hình", "Thử thách", "Hướng đi"];
    const cards = rng
      .shuffle(RUNES.map((r, i) => ({ r, i })))
      .slice(0, n)
      .map(({ r, i }, k) => {
        const reversed = r[2] !== null && rng.next() < 0.5;
        return {
          id: `rune-${i}`,
          name: r[0],
          position: pos[k],
          reversed,
          keywords: reversed ? r[2]! : r[1],
        };
      });
    return {
      title: n === 1 ? "Một viên rune" : "Ba viên rune",
      summary: getText(input, "question") || undefined,
      cards,
      sections: [
        {
          heading: "Rune",
          items: cards.map((c) => ({
            label: c.position,
            value: `${c.name}${c.reversed ? " (ngược)" : ""}`,
            note: c.keywords,
          })),
        },
      ],
    };
  },
};

const OMIKUJI = [
  {
    level: "Đại Cát (大吉)",
    weight: 16,
    tone: "good",
    text: "Vận rất tốt. Giữ khiêm tốn để may mắn bền lâu.",
  },
  { level: "Cát (吉)", weight: 20, tone: "good", text: "Thuận lợi. Việc đã tính có thể bắt đầu." },
  { level: "Trung Cát (中吉)", weight: 16, tone: "good", text: "Khá tốt. Kiên trì thì thành." },
  {
    level: "Tiểu Cát (小吉)",
    weight: 16,
    tone: "good",
    text: "Tốt vừa phải. Làm từng việc nhỏ chắc chắn.",
  },
  { level: "Mạt Cát (末吉)", weight: 14, tone: "neutral", text: "Về sau mới tốt. Đừng vội." },
  {
    level: "Hung (凶)",
    weight: 14,
    tone: "bad",
    text: "Nên thận trọng. Buộc quẻ lại ở chùa là xong, hôm khác rút lại.",
  },
  {
    level: "Đại Hung (大凶)",
    weight: 4,
    tone: "bad",
    text: "Thời điểm cần chậm lại. Quẻ xấu nhất cũng chỉ là lời nhắc cẩn thận.",
  },
] as const;
const OMIKUJI_TOPICS = ["Ước nguyện", "Công việc", "Tình duyên", "Đi xa", "Học hành", "Sức khỏe"];
const TOPIC_HINTS = {
  good: ["sẽ thành nếu bền lòng", "có người giúp", "thời điểm đẹp", "nên mạnh dạn"],
  neutral: ["chậm mà chắc", "cần thêm thời gian", "giữ như hiện tại", "lắng nghe góp ý"],
  bad: ["chưa phải lúc", "tránh vội vàng", "cẩn thận lời nói", "nghỉ ngơi trước đã"],
} as const;

export const omikuji: DivinationSystem = {
  id: "omikuji",
  name: "Omikuji",
  nameEn: "Omikuji (Japanese fortune slip)",
  category: "casting",
  purposes: ["general"],
  origin: "Nhật Bản (đền thờ Thần đạo, chùa)",
  summary:
    "Rút một lá thăm như ở đền Nhật: mức vận từ Đại Cát đến Đại Hung và lời nhắn cho từng việc.",
  mode: "draw",
  fields: [],
  dataSource:
    "Bảy mức thường gặp; tỉ lệ và lời nhắn do KOTES đặt, không sao chép thăm của đền nào.",
  compute(_input, { rng }) {
    const total = OMIKUJI.reduce((s, o) => s + o.weight, 0);
    let r = rng.int(total);
    const pick = OMIKUJI.find((o) => (r -= o.weight) < 0) ?? OMIKUJI[0];
    const hints = TOPIC_HINTS[pick.tone];
    return {
      title: pick.level,
      summary: pick.text,
      sections: [
        {
          heading: "Lời nhắn",
          items: OMIKUJI_TOPICS.map((t) => ({
            label: t,
            value: hints[rng.int(hints.length)],
            tone: pick.tone,
          })),
        },
      ],
    };
  },
};
