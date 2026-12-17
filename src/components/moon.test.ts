import * as Astro from "astronomy-engine";
import { describe, expect, it } from "vitest";
import { jdToSolar } from "@kotes/core/lunar";
import { moonName, moonPhase } from "@kotes/core/moon";
import { getDayInfo } from "@kotes/core/lunar";

const diff = (a: number, b: number) => Math.abs(((a - b + 540) % 360) - 180);

describe("pha trăng tính thuần toán", () => {
  it("lệch astronomy-engine dưới 0,5° trong 10 năm", () => {
    let worst = 0;
    for (let jd = 2459945; jd < 2459945 + 3653; jd += 3) {
      const d = jdToSolar(jd);
      const ref = Astro.MoonPhase(new Date(Date.UTC(d.year, d.month - 1, d.day, 12)));
      worst = Math.max(worst, diff(moonPhase(d), ref));
    }
    expect(worst).toBeLessThan(0.5);
  });

  it("ngày Rằm là trăng tròn hoặc gần tròn, mùng 1 là trăng non hoặc lưỡi liềm", () => {
    for (let jd = 2461041; jd < 2461041 + 400; jd++) {
      const d = jdToSolar(jd);
      const lunar = getDayInfo(d).lunar.day;
      if (lunar === 15)
        expect(["full", "waxingGibbous", "waningGibbous"]).toContain(moonName(moonPhase(d)));
      if (lunar === 1)
        expect(["new", "waxingCrescent", "waningCrescent"]).toContain(moonName(moonPhase(d)));
    }
  });
});
