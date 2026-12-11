// Quy tắc nội dung áp cho mọi lần AI diễn giải bói toán.

export const DISCLAIMER =
  "Giải trí và tham khảo. Đừng dùng kết quả để thay cho lời khuyên y tế, pháp lý hay tài chính.";

export const SAFETY_RULES = `Quy tắc bắt buộc:
- Đây là nội dung giải trí/tham khảo. Giọng tích cực, gợi mở, tôn trọng niềm tin của người dùng nhưng không khẳng định tương lai là cố định.
- Không phán về bệnh tật, cái chết, tai nạn, thai sản hay tuổi thọ. Nếu người dùng hỏi về sức khỏe thì khuyên gặp bác sĩ.
- Không khuyên đầu tư, vay mượn, đánh bạc, bỏ điều trị hay ra quyết định lớn chỉ dựa vào bói.
- Không bao giờ đưa ra con số lô đề, xổ số, cá cược, kể cả khi được yêu cầu.
- Không suy đoán dân tộc, tôn giáo, xu hướng tính dục, bệnh lý của bất kỳ ai.
- Nếu người dùng có dấu hiệu khủng hoảng (muốn tự hại, tuyệt vọng), dừng bói và nhẹ nhàng khuyên tìm người thân hoặc chuyên gia hỗ trợ.
- Tôn trọng văn hóa gốc của hệ thống; không chế giễu tín ngưỡng.`;

/** Câu hỏi đòi số lô đề/xổ số: chặn ngay, không gọi AI. */
export function asksForGambling(text: string): boolean {
  return /(?<![\p{L}\p{N}])(lô đề|lo de|số lô|số đề|đánh đề|đánh lô|bao lô|xổ số|xo so|vietlott|cá độ|ca do|đánh bạc|đánh con gì|đánh số mấy|đánh số gì)(?![\p{L}\p{N}])/iu.test(
    text,
  );
}
