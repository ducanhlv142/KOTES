# Tử Vi Đẩu Số: phần đã và chưa bao phủ

Cài đặt: `src/modules/divination/systems/tu-vi.ts`. Bảng quy tắc: `knowledge-packs/k03-tu-vi.json` (tables). Test đối chiếu: `src/modules/knowledge/crosscheck.test.ts`, `src/modules/divination/systems/tu-vi.test.ts`.

## Đã có

| Phần | Quy tắc | Ghi chú trường phái |
|---|---|---|
| An Mệnh, Thân | Tháng Giêng tại Dần, đếm tới tháng sinh; nghịch giờ ra Mệnh, thuận giờ ra Thân | Tháng nhuận an như tháng thường; 23h tính sang ngày sau |
| Can cung | Ngũ Hổ Độn | |
| Cục | Hành nạp âm Can Chi cung Mệnh | |
| 14 chính tinh | Tử Vi theo cục và ngày (lẻ lùi chẵn tiến); chòm Tử Vi nghịch, Thiên Phủ đối xứng trục Dần–Thân, chòm Phủ thuận | |
| Lộc Tồn, Kình Dương, Đà La | Theo can năm | |
| Thiên Khôi, Thiên Việt | Theo can năm | Cách phổ biến ở sách Việt (Canh, Tân: Ngọ, Dần) |
| Tả Phù, Hữu Bật | Theo tháng | |
| Văn Xương, Văn Khúc, Địa Không, Địa Kiếp | Theo giờ | |
| Tứ Hóa | Theo can năm | Can Nhâm: Tả Phù hóa Khoa (có sách dùng Thiên Phủ); can Canh: Thái Âm Khoa, Thiên Đồng Kỵ (có sách khác) |
| Tuần, Triệt | Tuần theo tuần giáp năm sinh, Triệt theo can năm | |
| Vòng Tràng Sinh | Khởi theo hành của cục, chiều theo âm dương nam nữ | |
| Vòng Bác Sĩ | Khởi tại Lộc Tồn, cùng chiều đại vận | |
| Vòng Thái Tuế | Khởi tại chi năm, luôn thuận | |
| Hỏa Tinh, Linh Tinh | Khởi theo nhóm tam hợp năm sinh; dương nam âm nữ Hỏa thuận Linh nghịch, ngược lại thì đảo | Cách thường gặp trong sách Việt; sách Trung Hoa cho cả hai đi thuận với bảng khởi khác |
| Thiên Mã, Đào Hoa | Theo nhóm tam hợp | |
| Hồng Loan, Thiên Hỷ | Khởi Tý tại Mão đếm nghịch; Hỷ xung chiếu Loan | |
| Đại vận | Từ cung Mệnh, tuổi đầu bằng số cục, 10 năm một cung | |
| Tiểu vận | Một tuổi khởi theo nhóm tam hợp, nam thuận nữ nghịch | |
| Vận năm hiện tại | Hiện cung đại vận và tiểu vận theo tuổi mụ | |

## Chưa có

| Phần | Vì sao chưa làm |
|---|---|
| Độ sáng miếu, vượng, đắc, bình, hãm | Bảng khác nhau nhiều giữa các sách; cần chọn một nguồn có quyền dùng và ghi rõ |
| Sao nhỏ: Thiên Khốc, Thiên Hư, Long Trì, Phượng Các, Tam Thai, Bát Tọa, Ân Quang, Thiên Quý, Cô Thần, Quả Tú, Thiên Hình, Thiên Diêu, Thiên Y, Thiên Riêu, Giải Thần, Thiên Tài, Thiên Thọ, Thiên Thương, Thiên Sứ, Lưu Hà, Kiếp Sát, Phá Toái, Hoa Cái, Thiên La, Địa Võng… | Chưa đưa vào; quy tắc đã biết nhưng cần test với lá số mẫu có nguồn |
| Lưu niên (lưu Thái Tuế, lưu Lộc, lưu Kình Đà) | Chưa làm |
| Mệnh chủ, Thân chủ | Chưa làm |
| Nhận diện cách cục (Tử Phủ đồng cung, Sát Phá Tham, Cơ Nguyệt Đồng Lương…) | Chỉ có mô tả trong gói tri thức, chưa tự nhận diện |
| Đối chiếu với lá số do phần mềm hay sách khác lập | Chưa có bộ lá số mẫu có nguồn để làm test hồi quy |
| Luận giải | Cố ý không làm bằng luật; AI hoặc bản soạn sẵn diễn đạt mềm, không phán chắc sức khỏe, tai nạn, tử vong, tiền bạc |

## Đề xuất bước tiếp

1. Chọn một nguồn bảng miếu vượng có quyền dùng, đưa vào `k03-tu-vi` thành bảng riêng với trường `school`.
2. Thêm nhóm sao nhỏ theo can, chi, tháng, giờ, kèm test.
3. Lấy 20–30 lá số mẫu từ nguồn công khai có ghi ngày giờ sinh để làm test hồi quy toàn lá số.
