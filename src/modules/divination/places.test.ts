import { afterEach, describe, expect, it, vi } from "vitest";
import { getPlace, placeValue, searchPlaces } from "./places";
import { searchPlacesOnline } from "./places-online";

const first = (q: string, l: Parameters<typeof searchPlaces>[1] = "vi") => searchPlaces(q, l)[0];

describe("tìm nơi sinh trong kho GeoNames", () => {
  it("có dấu, không dấu, viết liền, chữ đầu từ đều ra Đà Nẵng", () => {
    for (const q of ["Đà Nẵng", "da nang", "danang", "nang", "Da Nang"]) {
      const p = first(q);
      expect(p.name, q).toBe("Đà Nẵng");
      expect(p.cc).toBe("VN");
      expect(p.tz).toBe("Asia/Ho_Chi_Minh");
      expect(p.label).toBe("Đà Nẵng, Việt Nam");
    }
  });
  it("tên cũ và tên tiếng Việt của thành phố nước ngoài", () => {
    expect(first("Sài Gòn").name).toBe("TP. Hồ Chí Minh");
    expect(first("bac kinh").name).toBe("Bắc Kinh");
    expect(first("Matxcơva").cc).toBe("RU");
    expect(first("Paris").tz).toBe("Europe/Paris");
  });
  it("chữ Hán, tiếng Nhật, tiếng Hàn và tên theo ngôn ngữ người dùng", () => {
    expect(first("北京", "zh").cc).toBe("CN");
    expect(first("tokyo", "ja").cc).toBe("JP");
    expect(first("서울", "ko").name).toBe("서울");
    expect(first("hanoi", "en").label).toBe("Hanoi, Vietnam");
  });
  it("thị xã, huyện nhỏ ở Việt Nam vẫn có", () => {
    expect(first("Sa Đéc").cc).toBe("VN");
    expect(first("Bảo Lộc").cc).toBe("VN");
  });
  it("ô trống gợi ý thành phố lớn của nước quen thuộc", () => {
    expect(searchPlaces("", "vi").every((p) => p.cc === "VN")).toBe(true);
    expect(searchPlaces("", "ja")[0].cc).toBe("JP");
  });
});

describe("đọc nơi sinh đã lưu", () => {
  it("JSON mới, id GeoNames và id cũ", () => {
    const p = first("da nang");
    expect(getPlace(JSON.stringify(p))?.lat).toBeCloseTo(16.07, 1);
    expect(getPlace(p.id)?.tz).toBe("Asia/Ho_Chi_Minh");
    expect(getPlace("danang")?.name).toBe("Đà Nẵng");
    expect(JSON.parse(placeValue("hanoi")).tz).toBe("Asia/Ho_Chi_Minh");
  });
  it("từ chối dữ liệu sai", () => {
    expect(getPlace('{"id":"x","name":"X","lat":95,"lon":0,"tz":"UTC"}')).toBeUndefined();
    expect(getPlace('{"id":"x","name":"X","lat":1,"lon":0,"tz":"Mars/Base"}')).toBeUndefined();
    expect(getPlace("{bad")).toBeUndefined();
    expect(getPlace("nowhere")).toBeUndefined();
  });
});

describe("tra thêm OpenStreetMap", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    delete process.env.PLACES_ONLINE;
  });
  it("lấy nơi có người ở, tính múi giờ từ tọa độ", async () => {
    const fetchMock = vi.fn(async () =>
      Response.json({
        features: [
          {
            geometry: { coordinates: [106.3, 20.6] },
            properties: {
              osm_id: 1,
              osm_type: "N",
              type: "village",
              name: "Xã Nhỏ",
              state: "Thái Bình",
              countrycode: "vn",
            },
          },
          {
            geometry: { coordinates: [106.3, 20.6] },
            properties: { osm_id: 2, osm_type: "W", type: "street", name: "Phố" },
          },
        ],
      }),
    );
    vi.stubGlobal("fetch", fetchMock);
    const r = await searchPlacesOnline("xa nho", "vi");
    expect(r).toHaveLength(1);
    expect(r[0]).toMatchObject({
      id: "osm:N1",
      tz: "Asia/Bangkok",
      cc: "VN",
      label: "Xã Nhỏ, Việt Nam",
      source: "osm",
    });
    expect(getPlace(JSON.stringify(r[0]))?.tz).toBe("Asia/Bangkok");
  });
  it("tắt được, lỗi mạng thì trả rỗng", async () => {
    process.env.PLACES_ONLINE = "0";
    expect(await searchPlacesOnline("xa nho", "vi")).toEqual([]);
    delete process.env.PLACES_ONLINE;
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => {
        throw new Error("offline");
      }),
    );
    expect(await searchPlacesOnline("xa nho", "vi")).toEqual([]);
  });
});
