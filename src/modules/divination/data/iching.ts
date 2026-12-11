// 64 quẻ Kinh Dịch theo thứ tự Văn Vương; tên Hán Việt ghi "quẻ trên + quẻ dưới + tên".
// Hào tính từ dưới lên; 1 = dương, 0 = âm. Lời giải ngắn do KOTES biên soạn.

export const TRIGRAMS = {
  Thiên: { name: "Càn", lines: [1, 1, 1] },
  Trạch: { name: "Đoài", lines: [1, 1, 0] },
  Hỏa: { name: "Ly", lines: [1, 0, 1] },
  Lôi: { name: "Chấn", lines: [1, 0, 0] },
  Phong: { name: "Tốn", lines: [0, 1, 1] },
  Thủy: { name: "Khảm", lines: [0, 1, 0] },
  Sơn: { name: "Cấn", lines: [0, 0, 1] },
  Địa: { name: "Khôn", lines: [0, 0, 0] },
} as const;
export type TrigramKey = keyof typeof TRIGRAMS;

/** Thứ tự Tiên Thiên dùng trong Mai Hoa Dịch Số: 1 Càn … 8 Khôn. */
export const PRE_HEAVEN: TrigramKey[] = [
  "Thiên",
  "Trạch",
  "Hỏa",
  "Lôi",
  "Phong",
  "Thủy",
  "Sơn",
  "Địa",
];

const PURE: Record<string, TrigramKey> = {
  Càn: "Thiên",
  Khôn: "Địa",
  Khảm: "Thủy",
  Ly: "Hỏa",
  Chấn: "Lôi",
  Cấn: "Sơn",
  Tốn: "Phong",
  Đoài: "Trạch",
};

const RAW: [string, string][] = [
  ["Thuần Càn", "Sức sáng tạo mạnh mẽ; tự cường không nghỉ."],
  ["Thuần Khôn", "Mềm mỏng, bao dung; theo sau mà được việc."],
  ["Thủy Lôi Truân", "Khởi đầu gian nan; cần người giúp và kiên nhẫn."],
  ["Sơn Thủy Mông", "Còn non nớt; khiêm tốn học hỏi."],
  ["Thủy Thiên Nhu", "Chờ đợi đúng lúc; giữ sức, đừng vội."],
  ["Thiên Thủy Tụng", "Dễ tranh chấp; nên hòa giải hơn kiện cáo."],
  ["Địa Thủy Sư", "Tổ chức, kỷ luật; cần người dẫn dắt chính đáng."],
  ["Thủy Địa Tỷ", "Gắn bó, liên kết; chọn đúng người để theo."],
  ["Phong Thiên Tiểu Súc", "Tích lũy nhỏ; việc lớn còn phải đợi."],
  ["Thiên Trạch Lý", "Đi đứng cẩn trọng; lễ độ giữ an toàn."],
  ["Địa Thiên Thái", "Hanh thông, trên dưới hòa hợp."],
  ["Thiên Địa Bĩ", "Bế tắc, cách trở; giữ mình chờ thời."],
  ["Thiên Hỏa Đồng Nhân", "Đồng lòng với người; việc chung dễ thành."],
  ["Hỏa Thiên Đại Hữu", "Có nhiều; giữ khiêm cung để bền."],
  ["Địa Sơn Khiêm", "Khiêm nhường thì được lòng và được việc."],
  ["Lôi Địa Dự", "Vui vẻ, hứng khởi; chuẩn bị chu đáo."],
  ["Trạch Lôi Tùy", "Thuận theo thời thế; linh hoạt mà có nguyên tắc."],
  ["Sơn Phong Cổ", "Sửa cái hỏng cũ; làm lại cho đúng."],
  ["Địa Trạch Lâm", "Đến gần, giám sát; thời thuận đang tới."],
  ["Phong Địa Quan", "Quan sát, ngẫm xét; làm gương cho người."],
  ["Hỏa Lôi Phệ Hạp", "Cắt bỏ trở ngại; xử lý dứt khoát."],
  ["Sơn Hỏa Bí", "Trang sức, vẻ ngoài; đừng quên thực chất."],
  ["Sơn Địa Bác", "Hao mòn, bóc lột; giữ gốc, chờ qua."],
  ["Địa Lôi Phục", "Trở lại, hồi phục; bắt đầu từ việc nhỏ."],
  ["Thiên Lôi Vô Vọng", "Ngay thẳng tự nhiên; đừng mưu tính quá."],
  ["Sơn Thiên Đại Súc", "Tích chứa lớn; học rộng rồi hãy làm."],
  ["Sơn Lôi Di", "Nuôi dưỡng; cẩn trọng điều ăn, lời nói."],
  ["Trạch Phong Đại Quá", "Quá tải; cần đổi cách gánh vác."],
  ["Thuần Khảm", "Hiểm trở lặp lại; giữ lòng tin để vượt."],
  ["Thuần Ly", "Sáng rõ, nương tựa; bám vào điều đúng."],
  ["Trạch Sơn Hàm", "Cảm ứng, rung động; chân thành thì thông."],
  ["Lôi Phong Hằng", "Bền lâu; giữ đường đã chọn."],
  ["Thiên Sơn Độn", "Lui đúng lúc; tránh chỗ không hợp."],
  ["Lôi Thiên Đại Tráng", "Sức mạnh lớn; mạnh mà đừng quá đà."],
  ["Hỏa Địa Tấn", "Tiến lên, được trọng dụng."],
  ["Địa Hỏa Minh Di", "Ánh sáng bị che; giấu tài, giữ mình."],
  ["Phong Hỏa Gia Nhân", "Việc nhà; trên dưới có nề nếp."],
  ["Hỏa Trạch Khuê", "Trái ý, chia lìa; tìm điểm chung nhỏ."],
  ["Thủy Sơn Kiển", "Khó khăn chắn lối; quay lại sửa mình."],
  ["Lôi Thủy Giải", "Cởi bỏ, giải tỏa; tha thứ và bước tiếp."],
  ["Sơn Trạch Tổn", "Bớt đi; giảm cái thừa thì được."],
  ["Phong Lôi Ích", "Thêm vào, có lợi; giúp người là giúp mình."],
  ["Trạch Thiên Quải", "Quyết đoán dứt bỏ; nói rõ ràng."],
  ["Thiên Phong Cấu", "Gặp gỡ bất ngờ; tỉnh táo với cám dỗ."],
  ["Trạch Địa Tụy", "Tụ họp; cần mục đích chung."],
  ["Địa Phong Thăng", "Đi lên từng bước; chăm chỉ thì thăng."],
  ["Trạch Thủy Khốn", "Khốn cùng; giữ lời ít, lòng vững."],
  ["Thủy Phong Tỉnh", "Giếng nước; nguồn chung, chăm giữ."],
  ["Trạch Hỏa Cách", "Thay đổi, cải cách; đúng thời thì làm."],
  ["Hỏa Phong Đỉnh", "Cái vạc; định hình, nuôi dưỡng cái mới."],
  ["Thuần Chấn", "Chấn động; bình tĩnh thì không mất gì."],
  ["Thuần Cấn", "Dừng lại; biết điểm dừng là khôn."],
  ["Phong Sơn Tiệm", "Tiến dần; chậm mà chắc."],
  ["Lôi Trạch Quy Muội", "Vị trí chưa đúng; đừng cưỡng cầu."],
  ["Lôi Hỏa Phong", "Thịnh đầy; tận dụng lúc sáng rõ."],
  ["Hỏa Sơn Lữ", "Người lữ khách; khiêm cẩn nơi đất lạ."],
  ["Thuần Tốn", "Thuận theo, thấm dần; mềm mà bền."],
  ["Thuần Đoài", "Vui vẻ, trao đổi; vui mà giữ chừng mực."],
  ["Phong Thủy Hoán", "Tan tác rồi hợp lại; xóa khoảng cách."],
  ["Thủy Trạch Tiết", "Tiết chế, giới hạn vừa phải."],
  ["Phong Trạch Trung Phu", "Lòng thành; tin nhau thì vượt khó."],
  ["Lôi Sơn Tiểu Quá", "Việc nhỏ được, việc lớn chớ; cẩn thận chi tiết."],
  ["Thủy Hỏa Ký Tế", "Đã xong; giữ cẩn trọng kẻo hỏng về sau."],
  ["Hỏa Thủy Vị Tế", "Chưa xong; sắp thành, đừng buông."],
];

export interface Hexagram {
  number: number;
  name: string;
  upper: TrigramKey;
  lower: TrigramKey;
  /** dưới lên */
  lines: number[];
  meaning: string;
}

export const HEXAGRAMS: Hexagram[] = RAW.map(([name, meaning], i) => {
  const parts = name.split(" ");
  let upper: TrigramKey;
  let lower: TrigramKey;
  if (parts[0] === "Thuần") upper = lower = PURE[parts[1]];
  else {
    upper = parts[0] as TrigramKey;
    lower = parts[1] as TrigramKey;
  }
  return {
    number: i + 1,
    name,
    upper,
    lower,
    lines: [...TRIGRAMS[lower].lines, ...TRIGRAMS[upper].lines],
    meaning,
  };
});

const byLines = new Map(HEXAGRAMS.map((h) => [h.lines.join(""), h]));
export const hexagramOf = (lines: number[]) => byLines.get(lines.join(""))!;
export const hexagramFromTrigrams = (upper: TrigramKey, lower: TrigramKey) =>
  hexagramOf([...TRIGRAMS[lower].lines, ...TRIGRAMS[upper].lines]);
