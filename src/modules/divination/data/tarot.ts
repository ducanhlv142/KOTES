// 78 lá Tarot (cấu trúc Rider–Waite–Smith). Từ khóa do KOTES tự viết, ngắn gọn.
export interface TarotCard {
  id: string;
  name: string;
  nameEn: string;
  up: string;
  rev: string;
}

const MAJOR: [string, string, string, string][] = [
  ["The Fool", "Kẻ Khờ", "khởi đầu mới, tự do, dám bước đi", "liều lĩnh, thiếu chuẩn bị"],
  [
    "The Magician",
    "Nhà Ảo Thuật",
    "chủ động, đủ công cụ, biến ý thành việc",
    "phân tán, dùng sai khả năng",
  ],
  [
    "The High Priestess",
    "Nữ Tư Tế",
    "trực giác, điều ẩn giấu, lắng nghe bên trong",
    "phớt lờ linh cảm, bí mật bị che",
  ],
  ["The Empress", "Hoàng Hậu", "nuôi dưỡng, sung túc, sáng tạo", "phụ thuộc, bỏ bê bản thân"],
  ["The Emperor", "Hoàng Đế", "trật tự, trách nhiệm, vững vàng", "cứng nhắc, kiểm soát quá mức"],
  [
    "The Hierophant",
    "Giáo Hoàng",
    "truyền thống, thầy hướng dẫn, nề nếp",
    "phá khuôn, nghi ngờ lề lối",
  ],
  ["The Lovers", "Tình Nhân", "gắn kết, lựa chọn theo giá trị", "lệch nhịp, lựa chọn khó"],
  ["The Chariot", "Cỗ Xe", "quyết tâm, tiến lên, làm chủ hướng đi", "mất phương hướng, nóng vội"],
  ["Strength", "Sức Mạnh", "can đảm mềm mỏng, kiên nhẫn", "tự ti, nóng giận"],
  ["The Hermit", "Ẩn Sĩ", "lui lại suy ngẫm, tìm câu trả lời", "cô lập, né tránh"],
  [
    "Wheel of Fortune",
    "Bánh Xe Số Phận",
    "bước ngoặt, vận đổi, chu kỳ mới",
    "trì trệ, cưỡng lại thay đổi",
  ],
  ["Justice", "Công Lý", "công bằng, rõ ràng, nhân quả", "thiên lệch, né trách nhiệm"],
  ["The Hanged Man", "Người Treo Ngược", "tạm dừng, đổi góc nhìn", "trì hoãn, hy sinh vô ích"],
  ["Death", "Sự Kết Thúc", "khép lại để mở ra, chuyển hóa", "níu kéo cái cũ"],
  ["Temperance", "Tiết Chế", "cân bằng, hòa hợp, vừa đủ", "mất cân bằng, quá đà"],
  ["The Devil", "Ác Quỷ", "ràng buộc, cám dỗ, thói quen trói buộc", "thoát ra, tỉnh táo lại"],
  ["The Tower", "Tòa Tháp", "biến động bất ngờ, sự thật lộ ra", "tránh được đổ vỡ, sợ thay đổi"],
  ["The Star", "Ngôi Sao", "hy vọng, chữa lành, niềm tin", "nản lòng, mất niềm tin"],
  ["The Moon", "Mặt Trăng", "mơ hồ, nỗi sợ, trực giác", "sương tan, hiểu rõ hơn"],
  ["The Sun", "Mặt Trời", "niềm vui, thành công, rõ ràng", "niềm vui bị trì hoãn"],
  ["Judgement", "Phán Xét", "thức tỉnh, đánh giá lại, lời gọi mới", "tự trách, chần chừ"],
  ["The World", "Thế Giới", "hoàn thành, trọn vẹn, chặng mới", "dang dở, thiếu một bước"],
];

const SUITS = [
  { id: "wands", vi: "Gậy", en: "Wands" },
  { id: "cups", vi: "Cốc", en: "Cups" },
  { id: "swords", vi: "Kiếm", en: "Swords" },
  { id: "pentacles", vi: "Tiền", en: "Pentacles" },
] as const;

const RANKS = [
  ["Ace", "Át"],
  ["Two", "2"],
  ["Three", "3"],
  ["Four", "4"],
  ["Five", "5"],
  ["Six", "6"],
  ["Seven", "7"],
  ["Eight", "8"],
  ["Nine", "9"],
  ["Ten", "10"],
  ["Page", "Tiểu Đồng"],
  ["Knight", "Hiệp Sĩ"],
  ["Queen", "Nữ Hoàng"],
  ["King", "Vua"],
] as const;

// [xuôi, ngược] cho từng lá, theo thứ tự RANKS
const MINOR: Record<(typeof SUITS)[number]["id"], [string, string][]> = {
  wands: [
    ["cảm hứng, dự án mới", "trì hoãn, thiếu lửa"],
    ["lên kế hoạch, nhìn xa", "sợ rời vùng quen"],
    ["mở rộng, chờ kết quả", "trở ngại, chậm tiến"],
    ["ăn mừng, mái ấm", "bất ổn trong nhà"],
    ["cạnh tranh, va chạm", "né xung đột"],
    ["được ghi nhận, thắng lợi", "tự cao, thiếu công nhận"],
    ["giữ vững lập trường", "mệt mỏi, buông xuôi"],
    ["tiến nhanh, tin tới", "vội vàng, lỡ nhịp"],
    ["bền bỉ, phòng thủ", "kiệt sức, đa nghi"],
    ["gánh nặng, ôm việc", "buông bớt, chia việc"],
    ["tò mò, tin tốt", "bốc đồng, thiếu định hướng"],
    ["hành động, phiêu lưu", "liều, hấp tấp"],
    ["tự tin, ấm áp", "ghen tị, nóng tính"],
    ["dẫn dắt, tầm nhìn", "độc đoán"],
  ],
  cups: [
    ["tình cảm mới, cảm xúc dâng", "khép lòng"],
    ["kết đôi, đồng điệu", "lệch nhịp"],
    ["bạn bè, ăn mừng", "tụ tập quá đà"],
    ["thờ ơ, chán", "nhận ra cơ hội"],
    ["tiếc nuối, mất mát", "chấp nhận, bước tiếp"],
    ["kỷ niệm, ngây thơ", "sống mãi trong quá khứ"],
    ["nhiều lựa chọn, mơ mộng", "rõ ràng hơn"],
    ["rời đi để tìm ý nghĩa", "ngại thay đổi"],
    ["mãn nguyện, ước thành", "tham lam, chưa đủ"],
    ["hạnh phúc gia đình", "rạn nứt trong nhà"],
    ["tin nhắn tình cảm, nhạy cảm", "non nớt cảm xúc"],
    ["lãng mạn, lời mời", "hứa suông"],
    ["thấu cảm, chăm sóc", "ủy mị, phụ thuộc"],
    ["điềm tĩnh, bao dung", "kìm nén cảm xúc"],
  ],
  swords: [
    ["sáng suốt, sự thật", "rối trí"],
    ["phân vân, bế tắc", "quá tải thông tin"],
    ["tổn thương, đau lòng", "chữa lành dần"],
    ["nghỉ ngơi, hồi sức", "kiệt sức"],
    ["thắng mà mất", "hòa giải"],
    ["rời xa sóng gió", "chưa dứt được"],
    ["mưu tính, lén lút", "lộ ra, thú nhận"],
    ["tự trói buộc", "thoát ra"],
    ["lo âu, mất ngủ", "nhẹ lòng hơn"],
    ["chạm đáy, kết thúc đau", "hồi phục"],
    ["tò mò, quan sát", "nói không suy nghĩ"],
    ["quyết liệt, thẳng thắn", "hung hăng"],
    ["sắc sảo, độc lập", "lạnh lùng"],
    ["lý trí, công tâm", "lạm quyền"],
  ],
  pentacles: [
    ["cơ hội tài chính, khởi đầu chắc", "lỡ cơ hội"],
    ["xoay xở, cân đối", "quá tải chi tiêu"],
    ["hợp tác, tay nghề", "làm việc rời rạc"],
    ["giữ chặt, tiết kiệm", "keo kiệt hoặc buông lỏng"],
    ["khó khăn, thiếu thốn", "vượt qua"],
    ["cho và nhận", "nợ nần, không công bằng"],
    ["kiên nhẫn chờ quả", "sốt ruột"],
    ["chăm chỉ, rèn nghề", "làm cho có"],
    ["tự chủ, sung túc", "phụ thuộc"],
    ["của cải bền, gia đình", "tranh chấp tài sản"],
    ["học hỏi, cơ hội nhỏ", "thiếu tập trung"],
    ["đều đặn, đáng tin", "trì trệ"],
    ["thực tế, chu đáo", "lo lắng tiền bạc"],
    ["vững vàng, thành đạt", "ham vật chất"],
  ],
};

export const TAROT: TarotCard[] = [
  ...MAJOR.map(([en, vi, up, rev], i) => ({ id: `major-${i}`, name: vi, nameEn: en, up, rev })),
  ...SUITS.flatMap((s) =>
    RANKS.map(([rankEn, rankVi], r) => ({
      id: `${s.id}-${r + 1}`,
      name: `${rankVi} ${s.vi}`,
      nameEn: `${rankEn} of ${s.en}`,
      up: MINOR[s.id][r][0],
      rev: MINOR[s.id][r][1],
    })),
  ),
];
