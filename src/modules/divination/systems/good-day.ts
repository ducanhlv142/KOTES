// Xem kỹ một ngày: thần, trực, 28 sao, việc nên làm/nên tránh, ngày kiêng, tuổi xung, giờ xuất hành.

import { CHI, getDayInfo } from "@/core/lunar";
import { formatLunar, formatSolar, WEEKDAYS } from "@/lib/vi";
import { ACTIVITIES, almanacOf, clashYears, type Taboo } from "@/modules/almanac/day";
import { getDate } from "../fields";
import type { DivinationSystem, ReadingItem } from "../types";
import { goodHours, HOURS, lucDieu } from "./vn-calendar";

const TABOO: Record<Taboo, string> = {
  tamNuong: "Tam Nương (mùng 3, 7, 13, 18, 22, 27 âm)",
  nguyetKy: "Nguyệt Kỵ (mùng 5, 14, 23 âm)",
  nguyetTan: "Nguyệt Tận (ngày cuối tháng âm)",
  duongCong: "Dương Công kỵ nhật",
};
const names = (ids: number[]) =>
  ids.map((i) => ACTIVITIES[i].vi).join("; ") || "Không ghi việc nào";

export const ngayTotXau: DivinationSystem = {
  id: "ngay-tot-xau",
  name: "Xem ngày giờ tốt xấu",
  nameEn: "Auspicious days & hours",
  category: "calendar",
  purposes: ["day", "general"],
  origin: "Việt Nam / Trung Hoa",
  summary:
    "Một ngày nên làm gì, nên tránh gì: hoàng đạo, trực, 28 sao, ngày kiêng, tuổi xung, giờ hoàng đạo và giờ xuất hành Lý Thuần Phong.",
  mode: "compute",
  fields: [{ name: "date", type: "date", label: "Ngày cần xem", required: true }],
  dataSource:
    "Việc nên/tránh theo can chi ngày và tháng tiết khí (bảng lunar-javascript, MIT); 28 tú xoay vòng 28 ngày; thập nhị thần khởi theo chi tháng; 12 trực theo chi ngày so với chi tháng tiết; Tam Nương, Nguyệt Kỵ, Dương Công theo ngày âm; Lục Diệu theo tháng, ngày âm và giờ. Các sách lịch có thể ghi khác nhau.",
  compute(input) {
    const d = getDate(input, "date")!;
    const info = getDayInfo(d);
    const a = almanacOf(info);
    const day: ReadingItem[] = [
      {
        label: "Thần trực nhật",
        value: `${a.god}: ngày ${a.goodDay ? "hoàng đạo" : "hắc đạo"}`,
        tone: a.goodDay ? "good" : "bad",
      },
      {
        label: "Trực",
        value: a.truc,
        tone: a.trucTone,
        note: {
          good: "Trực tốt cho khởi sự",
          bad: "Trực xấu, tránh việc lớn",
          neutral: "Trực trung bình",
        }[a.trucTone],
      },
      {
        label: "Sao (28 tú)",
        value: `${a.star.vi} (${a.star.zh})`,
        tone: a.star.good ? "good" : "bad",
        note: a.star.good ? "Sao tốt" : "Sao xấu",
      },
      ...a.taboos.map((t): ReadingItem => ({ label: "Ngày kiêng", value: TABOO[t], tone: "bad" })),
      {
        label: "Xung tuổi",
        value: CHI[a.clash],
        note: `Sinh năm ${clashYears(a.clash, d.year).join(", ")}`,
      },
      { label: "Tiết khí", value: info.solarTerm },
    ];
    return {
      title: `${WEEKDAYS[info.weekday]}, ${formatSolar(d)}`,
      summary: `${formatLunar(info.lunar)} âm lịch, ngày ${info.dayCanChi.name}. Ngày ${a.goodDay ? "hoàng đạo" : "hắc đạo"} (${a.god}), trực ${a.truc}, sao ${a.star.vi}.`,
      sections: [
        { heading: "Ngày", items: day },
        {
          heading: "Nên và tránh",
          items: [
            ...(a.allBad
              ? [
                  {
                    value: "Lịch xưa khuyên tránh mọi việc lớn trong ngày này",
                    tone: "bad" as const,
                  },
                ]
              : []),
            { label: "Nên làm", value: names(a.should), tone: "good" },
            { label: "Nên tránh", value: names(a.avoid), tone: "bad" },
            ...(a.othersBad ? [{ value: "Ngoài các việc trên thì để ngày khác" }] : []),
          ],
        },
        {
          heading: "Giờ hoàng đạo",
          items: goodHours(a.chi)
            .filter((h) => h.god.good)
            .map((h) => ({
              label: `Giờ ${h.chi}`,
              value: h.range,
              note: h.god.name,
              tone: "good" as const,
            })),
        },
        {
          heading: "Giờ xuất hành (Lý Thuần Phong)",
          items: HOURS.map((h, i) => {
            const l = lucDieu(info.lunar.month, info.lunar.day, i);
            return { label: `${h.chi} ${h.range}`, value: l.name, note: l.text, tone: l.tone };
          }),
        },
        {
          heading: "Bành Tổ bách kỵ",
          collapsed: true,
          items: a.pengzu.map((value) => ({ value })),
        },
      ],
    };
  },
};
