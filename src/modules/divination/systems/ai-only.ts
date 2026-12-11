// Hệ cần AI mới có nội dung: giải mộng, xem qua ảnh. Code chỉ chuẩn bị khung; AI diễn giải theo quy tắc an toàn.

import { getText } from "../fields";
import type { DivinationSystem } from "../types";

export const giaiMong: DivinationSystem = {
  id: "giai-mong",
  name: "Giải mộng",
  nameEn: "Dream interpretation",
  category: "dream",
  purposes: ["self"],
  origin: "Nhiều nền văn hóa",
  summary:
    "Kể lại giấc mơ, AI gợi ý các biểu tượng và điều nó có thể phản ánh trong đời sống của bạn.",
  mode: "ai",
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
    "Giải theo biểu tượng dân gian Việt và góc nhìn tâm lý (giấc mơ phản ánh cảm xúc, lo lắng, mong muốn). Tuyệt đối không quy giấc mơ ra con số lô đề, xổ số hay cá cược, kể cả khi được hỏi.",
  dataSource: "Diễn giải bằng AI; không dùng sổ mơ ra số.",
  compute(input) {
    return { title: "Giấc mơ", summary: getText(input, "dream"), sections: [] };
  },
};

const imageNote = "Ảnh chỉ dùng để AI xem ngay lúc đó, không được lưu.";

export const chiTay: DivinationSystem = {
  id: "chi-tay",
  name: "Xem chỉ tay",
  nameEn: "Palm reading",
  category: "image",
  purposes: ["self"],
  origin: "Ấn Độ, Trung Hoa, châu Âu",
  summary:
    "Chụp lòng bàn tay rõ nét, AI mô tả đường sinh đạo, trí đạo, tâm đạo và gợi ý theo thuật xem tay phổ biến.",
  mode: "ai",
  fields: [
    {
      name: "hand",
      type: "select",
      label: "Tay",
      options: [
        { value: "left", label: "Tay trái" },
        { value: "right", label: "Tay phải" },
      ],
      default: "left",
    },
    { name: "image", type: "image", label: "Ảnh lòng bàn tay", required: true },
  ],
  aiFocus:
    "Mô tả những gì thấy được trong ảnh (độ dài, độ sâu, hướng các đường chính). Không đoán tuổi thọ, bệnh tật, tai nạn. Nếu ảnh không rõ thì nói vậy và hướng dẫn chụp lại.",
  dataSource: `Thuật xem tay phổ biến; ${imageNote}`,
  compute() {
    return { title: "Chỉ tay", sections: [] };
  },
};

export const baCaPhe: DivinationSystem = {
  id: "ba-ca-phe",
  name: "Bói bã trà, bã cà phê",
  nameEn: "Tasseography",
  category: "image",
  purposes: ["general"],
  origin: "Thổ Nhĩ Kỳ, Trung Đông, châu Âu",
  summary: "Uống xong, úp cốc rồi chụp phần bã trong lòng cốc; AI tìm hình thù và gợi ý ý nghĩa.",
  mode: "ai",
  fields: [
    { name: "image", type: "image", label: "Ảnh lòng cốc", required: true },
    { name: "question", type: "text", label: "Điều muốn hỏi (không bắt buộc)", maxLength: 300 },
  ],
  aiFocus:
    "Nêu các hình thù nhìn thấy (vị trí gần miệng cốc là sắp tới, đáy cốc là xa hơn) và ý nghĩa biểu tượng phổ biến; giọng nhẹ nhàng, vui.",
  dataSource: `Biểu tượng tasseography phổ biến; ${imageNote}`,
  compute() {
    return { title: "Bã trà/cà phê", sections: [] };
  },
};

export const tuongMat: DivinationSystem = {
  id: "tuong-mat",
  name: "Xem tướng mặt",
  nameEn: "Face reading",
  category: "image",
  purposes: ["self"],
  origin: "Trung Hoa (nhân tướng học)",
  summary:
    "Chỉ bật khi bạn đồng ý trong Cài đặt. Ảnh khuôn mặt chỉ gửi cho AI xem một lần, không lưu.",
  mode: "ai",
  fields: [{ name: "image", type: "image", label: "Ảnh chính diện khuôn mặt bạn", required: true }],
  aiFocus:
    "Chỉ phân tích ảnh của chính người dùng. Nói về ngũ quan theo nhân tướng học truyền thống bằng giọng tích cực. Không suy đoán dân tộc, sức khỏe, tuổi, giới tính, xu hướng tính dục hay tính cách tiêu cực; không nhận diện danh tính. Nếu ảnh là người khác hoặc trẻ em thì từ chối.",
  dataSource: `Nhân tướng học phổ biến; cần bật đồng ý riêng; ${imageNote}`,
  compute() {
    return { title: "Tướng mặt", sections: [] };
  },
};
