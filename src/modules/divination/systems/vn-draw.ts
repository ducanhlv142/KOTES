// Xin xăm và bói Kiều: hai lối bói rút ngẫu nhiên quen thuộc ở Việt Nam.

import type { DivinationSystem, ReadingItem, Tone } from "../types";
import { getText } from "../fields";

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
      name: "question",
      type: "text",
      label: "Việc muốn hỏi (không bắt buộc)",
      placeholder: "Năm nay chuyển việc có nên không?",
      maxLength: 200,
    },
  ],
  aiFocus:
    "Giải hai câu ý của thẻ xăm theo việc người hỏi; nói rõ đây là thẻ KOTES tự soạn, không phải thẻ của chùa nào.",
  dataSource:
    "36 thẻ KOTES tự soạn theo lối xăm chùa (không chép thẻ Quan Âm hay đền nào). Keo âm dương gieo tối đa ba lần như thói quen ở chùa.",
  compute(input, { rng }) {
    const n = rng.int(XAM.length);
    const lot = XAM[n];
    const tone = LEVEL_TONE[lot.level];
    const keo: ReadingItem[] = [];
    for (let i = 1; i <= 3; i++) {
      const k = castKeo(() => rng.next());
      keo.push({ label: `Lần ${i}`, value: k.face, tone: k.ok ? "good" : "neutral" });
      if (k.ok) break;
    }
    const accepted = keo.at(-1)?.tone === "good";
    const question = getText(input, "question").trim();
    return {
      title: `Thẻ số ${n + 1}: ${lot.level}`,
      summary: lot.verse,
      cards: [{ id: `xam-${n + 1}`, name: `Thẻ ${n + 1}`, keywords: lot.level }],
      sections: [
        ...(question ? [{ heading: "Việc hỏi", items: [{ value: question }] }] : []),
        {
          heading: "Xin keo",
          items: [
            ...keo,
            {
              label: "Kết quả",
              value: accepted ? "Thẻ đã được ứng" : "Ba lần chưa được keo, nên xin lại hôm khác",
              tone: accepted ? "good" : "bad",
            },
          ],
        },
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
/** Cặp lục bát nổi tiếng trong Truyện Kiều (Nguyễn Du, đầu thế kỷ 19, đã thuộc phạm vi công cộng). */
export const KIEU: { luc: string; bat: string; tone: Tone }[] = [
  {
    luc: "Trăm năm trong cõi người ta,",
    bat: "Chữ tài chữ mệnh khéo là ghét nhau.",
    tone: "neutral",
  },
  { luc: "Trải qua một cuộc bể dâu,", bat: "Những điều trông thấy mà đau đớn lòng.", tone: "bad" },
  { luc: "Lạ gì bỉ sắc tư phong,", bat: "Trời xanh quen thói má hồng đánh ghen.", tone: "bad" },
  { luc: "Đầu lòng hai ả tố nga,", bat: "Thúy Kiều là chị, em là Thúy Vân.", tone: "neutral" },
  {
    luc: "Mai cốt cách, tuyết tinh thần,",
    bat: "Mỗi người một vẻ, mười phân vẹn mười.",
    tone: "good",
  },
  {
    luc: "Vân xem trang trọng khác vời,",
    bat: "Khuôn trăng đầy đặn, nét ngài nở nang.",
    tone: "good",
  },
  {
    luc: "Hoa cười ngọc thốt đoan trang,",
    bat: "Mây thua nước tóc, tuyết nhường màu da.",
    tone: "good",
  },
  { luc: "Kiều càng sắc sảo mặn mà,", bat: "So bề tài sắc lại là phần hơn.", tone: "good" },
  {
    luc: "Làn thu thủy, nét xuân sơn,",
    bat: "Hoa ghen thua thắm, liễu hờn kém xanh.",
    tone: "good",
  },
  {
    luc: "Một hai nghiêng nước nghiêng thành,",
    bat: "Sắc đành đòi một, tài đành họa hai.",
    tone: "good",
  },
  { luc: "Êm đềm trướng rủ màn che,", bat: "Tường đông ong bướm đi về mặc ai.", tone: "neutral" },
  {
    luc: "Ngày xuân con én đưa thoi,",
    bat: "Thiều quang chín chục đã ngoài sáu mươi.",
    tone: "neutral",
  },
  { luc: "Cỏ non xanh tận chân trời,", bat: "Cành lê trắng điểm một vài bông hoa.", tone: "good" },
  {
    luc: "Thanh minh trong tiết tháng ba,",
    bat: "Lễ là tảo mộ, hội là đạp thanh.",
    tone: "neutral",
  },
  { luc: "Gần xa nô nức yến anh,", bat: "Chị em sắm sửa bộ hành chơi xuân.", tone: "good" },
  { luc: "Dập dìu tài tử giai nhân,", bat: "Ngựa xe như nước, áo quần như nêm.", tone: "good" },
  { luc: "Tà tà bóng ngả về tây,", bat: "Chị em thơ thẩn dan tay ra về.", tone: "neutral" },
  {
    luc: "Nao nao dòng nước uốn quanh,",
    bat: "Dịp cầu nho nhỏ cuối ghềnh bắc ngang.",
    tone: "neutral",
  },
  { luc: "Sè sè nấm đất bên đàng,", bat: "Dàu dàu ngọn cỏ nửa vàng nửa xanh.", tone: "bad" },
  { luc: "Đau đớn thay phận đàn bà,", bat: "Lời rằng bạc mệnh cũng là lời chung.", tone: "bad" },
  {
    luc: "Người quốc sắc, kẻ thiên tài,",
    bat: "Tình trong như đã, mặt ngoài còn e.",
    tone: "good",
  },
  {
    luc: "Chập chờn cơn tỉnh cơn mê,",
    bat: "Rốn ngồi chẳng tiện, dứt về chỉn khôn.",
    tone: "neutral",
  },
  {
    luc: "Người đâu gặp gỡ làm chi,",
    bat: "Trăm năm biết có duyên gì hay không?",
    tone: "neutral",
  },
  {
    luc: "Ngoài song thỏ thẻ oanh vàng,",
    bat: "Nách tường bông liễu bay sang láng giềng.",
    tone: "good",
  },
  {
    luc: "Dưới cầu nước chảy trong veo,",
    bat: "Bên cầu tơ liễu bóng chiều thướt tha.",
    tone: "good",
  },
  { luc: "Tóc tơ căn vặn tấc lòng,", bat: "Trăm năm tạc một chữ đồng đến xương.", tone: "good" },
  {
    luc: "Duyên hội ngộ, đức cù lao,",
    bat: "Bên tình bên hiếu, bên nào nặng hơn?",
    tone: "neutral",
  },
  {
    luc: "Để lời thệ hải minh sơn,",
    bat: "Làm con trước phải đền ơn sinh thành.",
    tone: "neutral",
  },
  {
    luc: "Thoắt trông nàng đã biết tình,",
    bat: "Chim lồng khôn lẽ cất mình bay cao.",
    tone: "bad",
  },
  { luc: "Tiếc thay một đóa trà mi,", bat: "Con ong đã tỏ đường đi lối về.", tone: "bad" },
  {
    luc: "Trước lầu Ngưng Bích khóa xuân,",
    bat: "Vẻ non xa, tấm trăng gần ở chung.",
    tone: "neutral",
  },
  {
    luc: "Tưởng người dưới nguyệt chén đồng,",
    bat: "Tin sương luống những rày trông mai chờ.",
    tone: "neutral",
  },
  { luc: "Xót người tựa cửa hôm mai,", bat: "Quạt nồng ấp lạnh những ai đó giờ?", tone: "bad" },
  {
    luc: "Buồn trông cửa bể chiều hôm,",
    bat: "Thuyền ai thấp thoáng cánh buồm xa xa?",
    tone: "bad",
  },
  { luc: "Buồn trông ngọn nước mới sa,", bat: "Hoa trôi man mác biết là về đâu?", tone: "bad" },
  { luc: "Buồn trông nội cỏ rầu rầu,", bat: "Chân mây mặt đất một màu xanh xanh.", tone: "bad" },
  {
    luc: "Buồn trông gió cuốn mặt duềnh,",
    bat: "Ầm ầm tiếng sóng kêu quanh ghế ngồi.",
    tone: "bad",
  },
  {
    luc: "Khi tỉnh rượu lúc tàn canh,",
    bat: "Giật mình mình lại thương mình xót xa.",
    tone: "bad",
  },
  { luc: "Khi sao phong gấm rủ là,", bat: "Giờ sao tan tác như hoa giữa đường.", tone: "bad" },
  {
    luc: "Mặt sao dày gió dạn sương,",
    bat: "Thân sao bướm chán ong chường bấy thân.",
    tone: "bad",
  },
  { luc: "Một mình lưỡng lự canh chầy,", bat: "Đường xa nghĩ nỗi sau này mà kinh.", tone: "bad" },
  {
    luc: "Thương thay thân phận lạc loài,",
    bat: "Dẫu sao cũng ở tay người biết sao.",
    tone: "bad",
  },
  { luc: "Vầng trăng ai xẻ làm đôi,", bat: "Nửa in gối chiếc, nửa soi dặm trường.", tone: "bad" },
  { luc: "Người về chiếc bóng năm canh,", bat: "Kẻ đi muôn dặm một mình xa xôi.", tone: "bad" },
  { luc: "Cảnh nào cảnh chẳng đeo sầu,", bat: "Người buồn cảnh có vui đâu bao giờ.", tone: "bad" },
  { luc: "Sầu đong càng lắc càng đầy,", bat: "Ba thu dọn lại một ngày dài ghê.", tone: "bad" },
  {
    luc: "Quản bao tháng đợi năm chờ,",
    bat: "Nghĩ người ăn gió nằm mưa xót thầm.",
    tone: "neutral",
  },
  {
    luc: "Nàng rằng: Phận gái chữ tòng,",
    bat: "Chàng đi thiếp cũng một lòng xin đi.",
    tone: "neutral",
  },
  {
    luc: "Râu hùm, hàm én, mày ngài,",
    bat: "Vai năm tấc rộng, thân mười thước cao.",
    tone: "good",
  },
  { luc: "Triều đình riêng một góc trời,", bat: "Gồm hai văn võ, rạch đôi sơn hà.", tone: "good" },
  { luc: "Bây giờ trâm gãy gương tan,", bat: "Kể làm sao xiết muôn vàn ái ân!", tone: "bad" },
  {
    luc: "Chữ trinh còn một chút này,",
    bat: "Chẳng cầm cho vững, lại giày cho tan.",
    tone: "neutral",
  },
  {
    luc: "Gương trong chẳng chút bụi trần,",
    bat: "Một lời quyết hẳn muôn phần kính thêm.",
    tone: "good",
  },
  { luc: "Rằng: Hồng nhan tự thuở xưa,", bat: "Cái điều bạc mệnh có chừa ai đâu.", tone: "bad" },
  { luc: "Đã cho lấy chữ hồng nhan,", bat: "Làm cho cho hại, cho tàn, cho cân.", tone: "bad" },
  { luc: "Ngẫm hay muôn sự tại trời,", bat: "Trời kia đã bắt làm người có thân.", tone: "neutral" },
  {
    luc: "Bắt phong trần phải phong trần,",
    bat: "Cho thanh cao mới được phần thanh cao.",
    tone: "neutral",
  },
  { luc: "Có tài mà cậy chi tài,", bat: "Chữ tài liền với chữ tai một vần.", tone: "neutral" },
  {
    luc: "Đã mang lấy nghiệp vào thân,",
    bat: "Cũng đừng trách lẫn trời gần trời xa.",
    tone: "neutral",
  },
  { luc: "Thiện căn ở tại lòng ta,", bat: "Chữ tâm kia mới bằng ba chữ tài.", tone: "good" },
  { luc: "Một nhà sum họp trúc mai,", bat: "Càng sâu nghĩa bể càng dài tình sông.", tone: "good" },
  { luc: "Trời còn để có hôm nay,", bat: "Tan sương đầu ngõ, vén mây giữa trời.", tone: "good" },
  { luc: "Hoa tàn mà lại thêm tươi,", bat: "Trăng tàn mà lại hơn mười rằm xưa.", tone: "good" },
  {
    luc: "Lời quê chắp nhặt dông dài,",
    bat: "Mua vui cũng được một vài trống canh.",
    tone: "good",
  },
];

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
    "Hơn 60 cặp lục bát nổi tiếng chọn từ Truyện Kiều của Nguyễn Du (tác phẩm đã thuộc phạm vi công cộng), không phải toàn bộ 3.254 câu; ý thuận/nghịch của từng cặp do KOTES đánh dấu. Có thể thêm cả tác phẩm bằng gói JSON.",
  compute(input, { rng }) {
    const pick = KIEU[rng.int(KIEU.length)];
    const question = getText(input, "question").trim();
    return {
      title: pick.luc.replace(/,$/, ""),
      summary: `${pick.luc}\n${pick.bat}`,
      sections: [
        ...(question ? [{ heading: "Điều hỏi", items: [{ value: question }] }] : []),
        {
          heading: "Câu Kiều",
          items: [
            { label: "Câu lục", value: pick.luc },
            { label: "Câu bát", value: pick.bat },
          ],
        },
        { heading: "Ý câu", items: [{ value: KIEU_TONE_TEXT[pick.tone], tone: pick.tone }] },
      ],
    };
  },
};
