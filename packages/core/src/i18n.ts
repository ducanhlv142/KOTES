// Cách gọi ngày tháng, Can Chi, tiết khí theo từng ngôn ngữ giao diện.
// Lõi lịch luôn tính bằng tên tiếng Việt; các hàm ở đây chỉ đổi cách hiển thị.

import { CAN, CHI, SOLAR_TERMS } from "./lunar/cancchi";
import type { CanChi, LunarDate, SolarDate } from "./lunar/types";
import * as vi from "./vi";

export const LOCALES = ["vi", "en", "zh", "ja", "ko"] as const;
export type Locale = (typeof LOCALES)[number];
export const LOCALE_NAMES: Record<Locale, string> = {
  vi: "Tiếng Việt",
  en: "English",
  zh: "中文",
  ja: "日本語",
  ko: "한국어",
};
export const HTML_LANG: Record<Locale, string> = {
  vi: "vi",
  en: "en",
  zh: "zh-Hans",
  ja: "ja",
  ko: "ko",
};

export function isLocale(v: unknown): v is Locale {
  return typeof v === "string" && (LOCALES as readonly string[]).includes(v);
}

const HAN_CAN = ["甲", "乙", "丙", "丁", "戊", "己", "庚", "辛", "壬", "癸"];
const HAN_CHI = ["子", "丑", "寅", "卯", "辰", "巳", "午", "未", "申", "酉", "戌", "亥"];
const KO_CAN = ["갑", "을", "병", "정", "무", "기", "경", "신", "임", "계"];
const KO_CHI = ["자", "축", "인", "묘", "진", "사", "오", "미", "신", "유", "술", "해"];

type EastAsian = "zh" | "ja" | "ko";

const ZODIAC: Record<EastAsian | "en", string[]> = {
  en: [
    "Rat",
    "Ox",
    "Tiger",
    "Cat",
    "Dragon",
    "Snake",
    "Horse",
    "Goat",
    "Monkey",
    "Rooster",
    "Dog",
    "Pig",
  ],
  zh: ["鼠", "牛", "虎", "兔", "龙", "蛇", "马", "羊", "猴", "鸡", "狗", "猪"],
  ja: [
    "ねずみ",
    "うし",
    "とら",
    "うさぎ",
    "たつ",
    "へび",
    "うま",
    "ひつじ",
    "さる",
    "とり",
    "いぬ",
    "いのしし",
  ],
  ko: ["쥐", "소", "호랑이", "토끼", "용", "뱀", "말", "양", "원숭이", "닭", "개", "돼지"],
};

// Cùng thứ tự với SOLAR_TERMS (bắt đầu từ Xuân phân).
const TERMS: Record<EastAsian | "en", string[]> = {
  en: [
    "Spring Equinox",
    "Clear and Bright",
    "Grain Rain",
    "Start of Summer",
    "Grain Buds",
    "Grain in Ear",
    "Summer Solstice",
    "Minor Heat",
    "Major Heat",
    "Start of Autumn",
    "End of Heat",
    "White Dew",
    "Autumn Equinox",
    "Cold Dew",
    "Frost's Descent",
    "Start of Winter",
    "Minor Snow",
    "Major Snow",
    "Winter Solstice",
    "Minor Cold",
    "Major Cold",
    "Start of Spring",
    "Rain Water",
    "Awakening of Insects",
  ],
  zh: [
    "春分",
    "清明",
    "谷雨",
    "立夏",
    "小满",
    "芒种",
    "夏至",
    "小暑",
    "大暑",
    "立秋",
    "处暑",
    "白露",
    "秋分",
    "寒露",
    "霜降",
    "立冬",
    "小雪",
    "大雪",
    "冬至",
    "小寒",
    "大寒",
    "立春",
    "雨水",
    "惊蛰",
  ],
  ja: [
    "春分",
    "清明",
    "穀雨",
    "立夏",
    "小満",
    "芒種",
    "夏至",
    "小暑",
    "大暑",
    "立秋",
    "処暑",
    "白露",
    "秋分",
    "寒露",
    "霜降",
    "立冬",
    "小雪",
    "大雪",
    "冬至",
    "小寒",
    "大寒",
    "立春",
    "雨水",
    "啓蟄",
  ],
  ko: [
    "춘분",
    "청명",
    "곡우",
    "입하",
    "소만",
    "망종",
    "하지",
    "소서",
    "대서",
    "입추",
    "처서",
    "백로",
    "추분",
    "한로",
    "상강",
    "입동",
    "소설",
    "대설",
    "동지",
    "소한",
    "대한",
    "입춘",
    "우수",
    "경칩",
  ],
};

const WEEKDAYS: Record<Locale, string[]> = {
  vi: vi.WEEKDAYS,
  en: ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"],
  zh: ["星期日", "星期一", "星期二", "星期三", "星期四", "星期五", "星期六"],
  ja: ["日曜日", "月曜日", "火曜日", "水曜日", "木曜日", "金曜日", "土曜日"],
  ko: ["일요일", "월요일", "화요일", "수요일", "목요일", "금요일", "토요일"],
};
/** Nhãn cột lịch, bắt đầu từ thứ hai. */
const WEEKDAY_SHORT: Record<Locale, string[]> = {
  vi: vi.WEEKDAY_SHORT,
  en: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
  zh: ["一", "二", "三", "四", "五", "六", "日"],
  ja: ["月", "火", "水", "木", "金", "土", "日"],
  ko: ["월", "화", "수", "목", "금", "토", "일"],
};

const ZH_MONTHS = [
  "正月",
  "二月",
  "三月",
  "四月",
  "五月",
  "六月",
  "七月",
  "八月",
  "九月",
  "十月",
  "冬月",
  "腊月",
];
const ZH_DIGITS = ["", "一", "二", "三", "四", "五", "六", "七", "八", "九", "十"];
function zhDay(d: number): string {
  if (d <= 10) return `初${ZH_DIGITS[d]}`;
  if (d < 20) return `十${ZH_DIGITS[d - 10]}`;
  if (d === 20) return "二十";
  if (d < 30) return `廿${ZH_DIGITS[d - 20]}`;
  return "三十";
}

export interface CalendarText {
  locale: Locale;
  weekdays: string[];
  weekdayShort: string[];
  /** "tháng Mười một" / "冬月" / "11月" / "11월" */
  lunarMonth(month: number, isLeap?: boolean): string;
  lunarDay(day: number): string;
  /** Ngày âm đầy đủ, không kèm chữ "âm lịch". */
  lunar(l: LunarDate): string;
  /** Ngày âm kèm nhãn âm lịch: "mùng 4 tháng Mười một âm lịch", "农历冬月初四". */
  lunarLabeled(l: LunarDate): string;
  /** Ngày âm gọn cho danh sách: "mùng 4 tháng Mười một âm", "农历冬月初四". */
  lunarCompact(l: LunarDate): string;
  /** Nhãn ngắn "âm" để đặt cạnh ngày. */
  lunarTag: string;
  solar(d: SolarDate, withYear?: boolean): string;
  monthTitle(year: number, month: number): string;
  countdown(days: number): string;
  canChi(cc: CanChi): string;
  zodiac(chi: string): string;
  solarTerm(name: string): string;
  /** Tên chi (giờ): "Tý" / "子" / "자" */
  chi(name: string): string;
  /** Thần hoàng/hắc đạo và trực theo tên tiếng Việt. */
  god(name: string): string;
  truc(name: string): string;
}

const GODS_VI = [
  "Thanh Long",
  "Minh Đường",
  "Thiên Hình",
  "Chu Tước",
  "Kim Quỹ",
  "Thiên Đức (Bảo Quang)",
  "Bạch Hổ",
  "Ngọc Đường",
  "Thiên Lao",
  "Huyền Vũ",
  "Tư Mệnh",
  "Câu Trận",
];
const GODS: Record<EastAsian | "en", string[]> = {
  en: [
    "Azure Dragon",
    "Bright Hall",
    "Heavenly Punishment",
    "Vermilion Bird",
    "Golden Coffer",
    "Heavenly Virtue",
    "White Tiger",
    "Jade Hall",
    "Heavenly Prison",
    "Black Tortoise",
    "Life Controller",
    "Hook Array",
  ],
  zh: [
    "青龙",
    "明堂",
    "天刑",
    "朱雀",
    "金匮",
    "天德",
    "白虎",
    "玉堂",
    "天牢",
    "玄武",
    "司命",
    "勾陈",
  ],
  ja: [
    "青龍",
    "明堂",
    "天刑",
    "朱雀",
    "金匱",
    "天徳",
    "白虎",
    "玉堂",
    "天牢",
    "玄武",
    "司命",
    "勾陳",
  ],
  ko: [
    "청룡",
    "명당",
    "천형",
    "주작",
    "금궤",
    "천덕",
    "백호",
    "옥당",
    "천뢰",
    "현무",
    "사명",
    "구진",
  ],
};
const TRUC_VI = [
  "Kiến",
  "Trừ",
  "Mãn",
  "Bình",
  "Định",
  "Chấp",
  "Phá",
  "Nguy",
  "Thành",
  "Thâu",
  "Khai",
  "Bế",
];
const TRUC: Record<EastAsian | "en", string[]> = {
  en: [
    "Establish",
    "Remove",
    "Full",
    "Balance",
    "Settle",
    "Initiate",
    "Destruction",
    "Danger",
    "Success",
    "Receive",
    "Open",
    "Close",
  ],
  zh: ["建", "除", "满", "平", "定", "执", "破", "危", "成", "收", "开", "闭"],
  ja: ["建", "除", "満", "平", "定", "執", "破", "危", "成", "納", "開", "閉"],
  ko: ["건", "제", "만", "평", "정", "집", "파", "위", "성", "수", "개", "폐"],
};

const canIdx = (c: string) => CAN.indexOf(c as (typeof CAN)[number]);
const chiIdx = (c: string) => CHI.indexOf(c as (typeof CHI)[number]);
const termIdx = (t: string) => SOLAR_TERMS.indexOf(t as (typeof SOLAR_TERMS)[number]);
const pad = (n: number) => String(n).padStart(2, "0");

export function calendarText(locale: Locale): CalendarText {
  if (locale === "vi") {
    return {
      locale,
      weekdays: WEEKDAYS.vi,
      weekdayShort: WEEKDAY_SHORT.vi,
      lunarMonth: vi.lunarMonthName,
      lunarDay: vi.lunarDayName,
      lunar: vi.formatLunar,
      lunarLabeled: (l) => `${vi.formatLunar(l)} âm lịch`,
      lunarCompact: (l) => `${vi.formatLunar(l)} âm`,
      lunarTag: "âm",
      solar: vi.formatSolar,
      monthTitle: vi.solarMonthTitle,
      countdown: vi.countdownText,
      canChi: (cc) => cc.name,
      zodiac: (chi) => {
        const z = [
          "Chuột",
          "Trâu",
          "Hổ",
          "Mèo",
          "Rồng",
          "Rắn",
          "Ngựa",
          "Dê",
          "Khỉ",
          "Gà",
          "Chó",
          "Lợn",
        ];
        return z[chiIdx(chi)] ?? chi;
      },
      solarTerm: (t) => t,
      chi: (c) => c,
      god: (g) => g,
      truc: (x) => x,
    };
  }
  if (locale === "en") return englishCalendar();
  const leap = { zh: "闰", ja: "閏", ko: "윤" }[locale];
  const lunarMonth = (m: number, isLeap = false) =>
    locale === "zh"
      ? `${isLeap ? leap : ""}${ZH_MONTHS[m - 1]}`
      : `${isLeap ? leap : ""}${m}${locale === "ja" ? "月" : "월"}`;
  const lunarDay = (d: number) =>
    locale === "zh" ? zhDay(d) : `${d}${locale === "ja" ? "日" : "일"}`;
  const lunar = (l: LunarDate) =>
    locale === "ko"
      ? `${lunarMonth(l.month, l.isLeap)} ${lunarDay(l.day)}`
      : `${lunarMonth(l.month, l.isLeap)}${lunarDay(l.day)}`;
  const prefix = { zh: "农历", ja: "旧暦", ko: "음력 " }[locale];
  return {
    locale,
    weekdays: WEEKDAYS[locale],
    weekdayShort: WEEKDAY_SHORT[locale],
    lunarMonth,
    lunarDay,
    lunar,
    lunarLabeled: (l) => `${prefix}${lunar(l)}`,
    lunarCompact: (l) => `${prefix}${lunar(l)}`,
    lunarTag: { zh: "农历", ja: "旧暦", ko: "음력" }[locale],
    solar: (d, withYear = true) =>
      locale === "ko"
        ? `${withYear ? `${d.year}. ` : ""}${d.month}. ${d.day}.`
        : `${withYear ? `${d.year}/` : ""}${pad(d.month)}/${pad(d.day)}`,
    monthTitle: (y, m) => (locale === "ko" ? `${y}년 ${m}월` : `${y}年${m}月`),
    countdown: (n) => {
      const t = {
        zh: ["今天", "明天", "后天", (k: number) => `还有${k}天`, (k: number) => `${k}天前`],
        ja: ["今日", "明日", "明後日", (k: number) => `あと${k}日`, (k: number) => `${k}日前`],
        ko: ["오늘", "내일", "모레", (k: number) => `${k}일 남음`, (k: number) => `${k}일 전`],
      }[locale];
      if (n >= 0 && n <= 2) return t[n] as string;
      return n > 0 ? (t[3] as (k: number) => string)(n) : (t[4] as (k: number) => string)(-n);
    },
    canChi: (cc) =>
      locale === "ko"
        ? `${KO_CAN[canIdx(cc.can)]}${KO_CHI[chiIdx(cc.chi)]}`
        : `${HAN_CAN[canIdx(cc.can)]}${HAN_CHI[chiIdx(cc.chi)]}`,
    zodiac: (chi) => ZODIAC[locale][chiIdx(chi)] ?? chi,
    solarTerm: (t) => TERMS[locale][termIdx(t)] ?? t,
    chi: (c) => (locale === "ko" ? KO_CHI : HAN_CHI)[chiIdx(c)] ?? c,
    god: (g) => GODS[locale][GODS_VI.indexOf(g)] ?? g,
    truc: (x) => TRUC[locale][TRUC_VI.indexOf(x)] ?? x,
  };
}

const EN_MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

/** 1st, 2nd, 3rd, 4th, 11th, 12th, 13th, 21st… */
export function ordinal(n: number): string {
  const t = n % 100;
  if (t >= 11 && t <= 13) return `${n}th`;
  return `${n}${["th", "st", "nd", "rd"][n % 10] ?? "th"}`;
}

function englishCalendar(): CalendarText {
  // Can Chi, giờ theo chi giữ tên tiếng Việt: đó là tên riêng, người dùng nước ngoài
  // vẫn đọc được và khớp với nội dung huyền học (viết bằng tiếng Việt).
  const lunarMonth = (m: number, isLeap = false) => `${isLeap ? "leap " : ""}month ${m}`;
  const lunarDay = (d: number) => `day ${d}`;
  const lunar = (l: LunarDate) => `${lunarDay(l.day)} of ${lunarMonth(l.month, l.isLeap)}`;
  return {
    locale: "en",
    weekdays: WEEKDAYS.en,
    weekdayShort: WEEKDAY_SHORT.en,
    lunarMonth,
    lunarDay,
    lunar,
    lunarLabeled: (l) => `${lunarDay(l.day)} of lunar ${lunarMonth(l.month, l.isLeap)}`,
    lunarCompact: (l) => `lunar ${l.isLeap ? "leap " : ""}${l.month}/${l.day}`,
    lunarTag: "lunar",
    solar: (d, withYear = true) =>
      `${EN_MONTHS[d.month - 1].slice(0, 3)} ${d.day}${withYear ? `, ${d.year}` : ""}`,
    monthTitle: (y, m) => `${EN_MONTHS[m - 1]} ${y}`,
    countdown: (n) => {
      if (n === 0) return "Today";
      if (n === 1) return "Tomorrow";
      if (n === -1) return "Yesterday";
      return n > 0 ? `In ${n} days` : `${-n} days ago`;
    },
    canChi: (cc) => cc.name,
    zodiac: (chi) => ZODIAC.en[chiIdx(chi)] ?? chi,
    solarTerm: (t) => TERMS.en[termIdx(t)] ?? t,
    chi: (c) => c,
    god: (g) => GODS.en[GODS_VI.indexOf(g)] ?? g,
    truc: (x) => TRUC.en[TRUC_VI.indexOf(x)] ?? x,
  };
}

// ───── Ngày lễ, loại sự kiện, nhãn kỷ niệm ─────

const HOLIDAY_NAMES: Record<Exclude<Locale, "vi">, Record<string, string>> = {
  en: {
    "tet-duong-lich": "New Year's Day",
    "thanh-lap-dang": "Communist Party of Vietnam Founding Day",
    valentine: "Valentine's Day",
    "quoc-te-phu-nu": "International Women's Day",
    "giai-phong-mien-nam": "Reunification Day",
    "quoc-te-lao-dong": "International Workers' Day",
    "sinh-nhat-bac": "President Ho Chi Minh's Birthday",
    "quoc-te-thieu-nhi": "International Children's Day",
    "thuong-binh-liet-si": "War Invalids and Martyrs' Day",
    "quoc-khanh": "National Day",
    "phu-nu-viet-nam": "Vietnamese Women's Day",
    "nha-giao-viet-nam": "Vietnamese Teachers' Day",
    "van-hoa-viet-nam": "Vietnamese Culture Day",
    "quan-doi-nhan-dan": "Vietnam People's Army Day",
    "giang-sinh": "Christmas",
    "thay-thuoc-viet-nam": "Vietnamese Doctors' Day",
    "valentine-trang": "White Day",
    "ca-thang-tu": "April Fools' Day",
    "ngay-cua-me": "Mother's Day",
    "ngay-cua-cha": "Father's Day",
    "gia-dinh-viet-nam": "Vietnamese Family Day",
    "doanh-nhan-viet-nam": "Vietnamese Entrepreneurs' Day",
    halloween: "Halloween",
    "quoc-te-nam-gioi": "International Men's Day",
    "dem-giang-sinh": "Christmas Eve",
    "giao-thua-duong-lich": "New Year's Eve",
    "giao-thua": "Lunar New Year's Eve",
    "tet-nguyen-dan": "Lunar New Year (Tết)",
    "ram-thang-gieng": "Lantern Festival (first full moon)",
    "tet-han-thuc": "Cold Food Festival",
    "gio-to-hung-vuong": "Hung Kings' Commemoration Day",
    "phat-dan": "Vesak (Buddha's Birthday)",
    "doan-ngo": "Mid-year Festival (Đoan Ngọ)",
    "vu-lan": "Vu Lan (Ghost Festival)",
    "trung-thu": "Mid-Autumn Festival",
    "trung-cuu": "Double Ninth Festival",
    "trung-thap": "Double Tenth Festival",
    "ong-cong-ong-tao": "Kitchen Gods' Day",
    "mung-1": "1st of the lunar month",
    ram: "Full moon (15th)",
  },
  zh: {
    "tet-duong-lich": "元旦",
    "thanh-lap-dang": "越南共产党成立日",
    valentine: "情人节",
    "quoc-te-phu-nu": "国际妇女节",
    "giai-phong-mien-nam": "南方解放日",
    "quoc-te-lao-dong": "国际劳动节",
    "sinh-nhat-bac": "胡志明主席诞辰",
    "quoc-te-thieu-nhi": "国际儿童节",
    "thuong-binh-liet-si": "祖国感恩日（荣军烈士节）",
    "quoc-khanh": "越南国庆节",
    "phu-nu-viet-nam": "越南妇女节",
    "nha-giao-viet-nam": "越南教师节",
    "van-hoa-viet-nam": "越南文化日",
    "quan-doi-nhan-dan": "越南人民军建军节",
    "giang-sinh": "圣诞节",
    "thay-thuoc-viet-nam": "越南医生节",
    "valentine-trang": "白色情人节",
    "ca-thang-tu": "愚人节",
    "ngay-cua-me": "母亲节",
    "ngay-cua-cha": "父亲节",
    "gia-dinh-viet-nam": "越南家庭日",
    "doanh-nhan-viet-nam": "越南企业家日",
    halloween: "万圣节",
    "quoc-te-nam-gioi": "国际男性节",
    "dem-giang-sinh": "平安夜",
    "giao-thua-duong-lich": "跨年夜",
    "giao-thua": "除夕",
    "tet-nguyen-dan": "春节",
    "ram-thang-gieng": "元宵节",
    "tet-han-thuc": "寒食节",
    "gio-to-hung-vuong": "雄王祭",
    "phat-dan": "佛诞节",
    "doan-ngo": "端午节",
    "vu-lan": "盂兰节（中元）",
    "trung-thu": "中秋节",
    "trung-cuu": "重阳节",
    "trung-thap": "重十节",
    "ong-cong-ong-tao": "送灶神",
    "mung-1": "初一",
    ram: "十五",
  },
  ja: {
    "tet-duong-lich": "元日",
    "thanh-lap-dang": "ベトナム共産党創立記念日",
    valentine: "バレンタインデー",
    "quoc-te-phu-nu": "国際女性デー",
    "giai-phong-mien-nam": "南部解放記念日",
    "quoc-te-lao-dong": "メーデー",
    "sinh-nhat-bac": "ホー・チ・ミン主席生誕日",
    "quoc-te-thieu-nhi": "国際子どもの日",
    "thuong-binh-liet-si": "傷病兵と烈士の日",
    "quoc-khanh": "ベトナム建国記念日",
    "phu-nu-viet-nam": "ベトナム女性の日",
    "nha-giao-viet-nam": "ベトナム教師の日",
    "van-hoa-viet-nam": "ベトナム文化の日",
    "quan-doi-nhan-dan": "ベトナム人民軍創設記念日",
    "giang-sinh": "クリスマス",
    "thay-thuoc-viet-nam": "ベトナム医師の日",
    "valentine-trang": "ホワイトデー",
    "ca-thang-tu": "エイプリルフール",
    "ngay-cua-me": "母の日",
    "ngay-cua-cha": "父の日",
    "gia-dinh-viet-nam": "ベトナム家族の日",
    "doanh-nhan-viet-nam": "ベトナム企業家の日",
    halloween: "ハロウィン",
    "quoc-te-nam-gioi": "国際男性デー",
    "dem-giang-sinh": "クリスマスイブ",
    "giao-thua-duong-lich": "大晦日",
    "giao-thua": "旧暦の大晦日",
    "tet-nguyen-dan": "旧正月（テト）",
    "ram-thang-gieng": "小正月（元宵）",
    "tet-han-thuc": "寒食",
    "gio-to-hung-vuong": "フン王の命日",
    "phat-dan": "仏誕節",
    "doan-ngo": "端午",
    "vu-lan": "盂蘭盆（中元）",
    "trung-thu": "中秋節",
    "trung-cuu": "重陽",
    "trung-thap": "重十節",
    "ong-cong-ong-tao": "かまど神送り",
    "mung-1": "朔日",
    ram: "十五日（望）",
  },
  ko: {
    "tet-duong-lich": "신정",
    "thanh-lap-dang": "베트남 공산당 창건일",
    valentine: "밸런타인데이",
    "quoc-te-phu-nu": "세계 여성의 날",
    "giai-phong-mien-nam": "남부 해방 기념일",
    "quoc-te-lao-dong": "노동절",
    "sinh-nhat-bac": "호찌민 주석 탄신일",
    "quoc-te-thieu-nhi": "국제 어린이날",
    "thuong-binh-liet-si": "상이군인과 열사의 날",
    "quoc-khanh": "베트남 국경일",
    "phu-nu-viet-nam": "베트남 여성의 날",
    "nha-giao-viet-nam": "베트남 스승의 날",
    "van-hoa-viet-nam": "베트남 문화의 날",
    "quan-doi-nhan-dan": "베트남 인민군 창건일",
    "giang-sinh": "크리스마스",
    "thay-thuoc-viet-nam": "베트남 의사의 날",
    "valentine-trang": "화이트데이",
    "ca-thang-tu": "만우절",
    "ngay-cua-me": "어머니의 날",
    "ngay-cua-cha": "아버지의 날",
    "gia-dinh-viet-nam": "베트남 가족의 날",
    "doanh-nhan-viet-nam": "베트남 기업인의 날",
    halloween: "핼러윈",
    "quoc-te-nam-gioi": "국제 남성의 날",
    "dem-giang-sinh": "크리스마스이브",
    "giao-thua-duong-lich": "새해 전야",
    "giao-thua": "섣달그믐",
    "tet-nguyen-dan": "설날 (뗏)",
    "ram-thang-gieng": "정월대보름",
    "tet-han-thuc": "한식",
    "gio-to-hung-vuong": "훙왕 기일",
    "phat-dan": "부처님오신날",
    "doan-ngo": "단오",
    "vu-lan": "백중 (우란분절)",
    "trung-thu": "추석 (중추절)",
    "trung-cuu": "중양절",
    "trung-thap": "중십절",
    "ong-cong-ong-tao": "조왕신 보내는 날",
    "mung-1": "초하루",
    ram: "보름",
  },
};

export function holidayName(locale: Locale, key: string, fallback: string): string {
  return locale === "vi" ? fallback : (HOLIDAY_NAMES[locale][key] ?? fallback);
}

const KIND_LABELS: Record<Exclude<Locale, "vi">, Record<string, string>> = {
  en: {
    memorial: "Death anniversary",
    birthday: "Birthday",
    wedding: "Wedding anniversary",
    anniversary: "Anniversary",
    holiday: "Holiday",
    other: "Other",
  },
  zh: {
    memorial: "忌日",
    birthday: "生日",
    wedding: "结婚纪念日",
    anniversary: "纪念日",
    holiday: "节日",
    other: "其他",
  },
  ja: {
    memorial: "命日",
    birthday: "誕生日",
    wedding: "結婚記念日",
    anniversary: "記念日",
    holiday: "祝日",
    other: "その他",
  },
  ko: {
    memorial: "기일",
    birthday: "생일",
    wedding: "결혼기념일",
    anniversary: "기념일",
    holiday: "명절",
    other: "기타",
  },
};
export function kindLabel(locale: Locale, kind: string): string {
  return locale === "vi" ? (vi.KIND_LABELS[kind] ?? kind) : (KIND_LABELS[locale][kind] ?? kind);
}

const RECURRENCE: Record<Exclude<Locale, "vi">, Record<string, string>> = {
  en: { yearly: "Every year", monthly: "Every month", once: "Once" },
  zh: { yearly: "每年", monthly: "每月", once: "一次" },
  ja: { yearly: "毎年", monthly: "毎月", once: "一回のみ" },
  ko: { yearly: "매년", monthly: "매월", once: "한 번" },
};
export function recurrenceLabel(locale: Locale, r: string): string {
  return locale === "vi" ? (vi.RECURRENCE_LABELS[r] ?? r) : (RECURRENCE[locale][r] ?? r);
}

/** "Giỗ lần thứ 9" / "第9周年忌" / "没後9年" / "9주기" */
export function anniversaryText(locale: Locale, kind: string, n: number | null): string | null {
  if (n == null || n <= 0) return null;
  const t: Record<Locale, Record<string, string>> = {
    vi: {
      memorial: `Giỗ lần thứ ${n}`,
      birthday: `${n} tuổi`,
      wedding: `Kỷ niệm ${n} năm ngày cưới`,
      anniversary: `Kỷ niệm ${n} năm`,
    },
    en: {
      memorial: `${ordinal(n)} death anniversary`,
      birthday: `Turns ${n}`,
      wedding: `${ordinal(n)} wedding anniversary`,
      anniversary: `${ordinal(n)} anniversary`,
    },
    zh: {
      memorial: `第${n}周年忌`,
      birthday: `${n}岁`,
      wedding: `结婚${n}周年`,
      anniversary: `${n}周年`,
    },
    ja: {
      memorial: `没後${n}年`,
      birthday: `${n}歳`,
      wedding: `結婚${n}周年`,
      anniversary: `${n}周年`,
    },
    ko: {
      memorial: `${n}주기`,
      birthday: `${n}세`,
      wedding: `결혼 ${n}주년`,
      anniversary: `${n}주년`,
    },
  };
  return t[locale][kind] ?? null;
}
