// Tục ngữ, ca dao dân gian (không có tác giả) in ở chân tờ lịch, mỗi ngày một câu.

export const PROVERBS = [
  "Uống nước nhớ nguồn.",
  "Ăn quả nhớ kẻ trồng cây.",
  "Cây có cội, nước có nguồn.",
  "Chim có tổ, người có tông.",
  "Con người có tổ có tông, như cây có cội như sông có nguồn.",
  "Công cha như núi Thái Sơn, nghĩa mẹ như nước trong nguồn chảy ra.",
  "Mùng một Tết cha, mùng hai Tết mẹ, mùng ba Tết thầy.",
  "Tháng Giêng là tháng ăn chơi.",
  "Tháng Tám giỗ cha, tháng Ba giỗ mẹ.",
  "Anh em như thể tay chân.",
  "Lá lành đùm lá rách.",
  "Thương người như thể thương thân.",
  "Nhiễu điều phủ lấy giá gương, người trong một nước phải thương nhau cùng.",
  "Một cây làm chẳng nên non, ba cây chụm lại nên hòn núi cao.",
  "Lời nói chẳng mất tiền mua, lựa lời mà nói cho vừa lòng nhau.",
  "Có công mài sắt, có ngày nên kim.",
  "Nước chảy đá mòn.",
  "Kiến tha lâu cũng đầy tổ.",
  "Đi một ngày đàng, học một sàng khôn.",
  "Gần mực thì đen, gần đèn thì rạng.",
  "Tiên học lễ, hậu học văn.",
  "Ăn trông nồi, ngồi trông hướng.",
  "Một con ngựa đau, cả tàu bỏ cỏ.",
  "Bán anh em xa, mua láng giềng gần.",
  "Chuồn chuồn bay thấp thì mưa, bay cao thì nắng, bay vừa thì râm.",
  "Ráng mỡ gà, có nhà thì giữ.",
  "Tháng Bảy kiến bò, chỉ lo lại lụt.",
  "Đêm tháng Năm chưa nằm đã sáng, ngày tháng Mười chưa cười đã tối.",
  "Mồng chín tháng chín có mưa, thì con sắm sửa cày bừa làm ăn.",
  "Trông trời, trông đất, trông mây; trông mưa, trông gió, trông ngày, trông đêm.",
  "Ở hiền gặp lành.",
  "Tốt gỗ hơn tốt nước sơn.",
  "Ăn có nhai, nói có nghĩ.",
  "Một miếng khi đói bằng một gói khi no.",
  "Không thầy đố mày làm nên.",
  "Muốn sang thì bắc cầu kiều, muốn con hay chữ thì yêu lấy thầy.",
] as const;

/** Câu của ngày, theo số ngày Julius để mọi máy cùng thấy một câu. */
export function proverbOf(jd: number): string {
  return PROVERBS[((jd % PROVERBS.length) + PROVERBS.length) % PROVERBS.length];
}
