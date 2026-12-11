// Nơi sinh cho chiêm tinh (giờ địa phương → UTC, vĩ độ/kinh độ cho cung Mọc).
export interface Place {
  id: string;
  name: string;
  lat: number;
  lon: number;
  tz: string;
}

export const PLACES: Place[] = [
  { id: "hanoi", name: "Hà Nội", lat: 21.0285, lon: 105.8542, tz: "Asia/Ho_Chi_Minh" },
  { id: "hcm", name: "TP. Hồ Chí Minh", lat: 10.7769, lon: 106.7009, tz: "Asia/Ho_Chi_Minh" },
  { id: "danang", name: "Đà Nẵng", lat: 16.0544, lon: 108.2022, tz: "Asia/Ho_Chi_Minh" },
  { id: "hue", name: "Huế", lat: 16.4637, lon: 107.5909, tz: "Asia/Ho_Chi_Minh" },
  { id: "haiphong", name: "Hải Phòng", lat: 20.8449, lon: 106.6881, tz: "Asia/Ho_Chi_Minh" },
  { id: "cantho", name: "Cần Thơ", lat: 10.0452, lon: 105.7469, tz: "Asia/Ho_Chi_Minh" },
  { id: "nhatrang", name: "Nha Trang", lat: 12.2388, lon: 109.1967, tz: "Asia/Ho_Chi_Minh" },
  { id: "dalat", name: "Đà Lạt", lat: 11.9404, lon: 108.4583, tz: "Asia/Ho_Chi_Minh" },
  { id: "vinh", name: "Vinh", lat: 18.6796, lon: 105.6813, tz: "Asia/Ho_Chi_Minh" },
  { id: "tokyo", name: "Tokyo", lat: 35.6762, lon: 139.6503, tz: "Asia/Tokyo" },
  { id: "osaka", name: "Osaka", lat: 34.6937, lon: 135.5023, tz: "Asia/Tokyo" },
  { id: "seoul", name: "Seoul", lat: 37.5665, lon: 126.978, tz: "Asia/Seoul" },
  { id: "beijing", name: "Bắc Kinh", lat: 39.9042, lon: 116.4074, tz: "Asia/Shanghai" },
  { id: "shanghai", name: "Thượng Hải", lat: 31.2304, lon: 121.4737, tz: "Asia/Shanghai" },
  { id: "taipei", name: "Đài Bắc", lat: 25.033, lon: 121.5654, tz: "Asia/Taipei" },
  { id: "bangkok", name: "Bangkok", lat: 13.7563, lon: 100.5018, tz: "Asia/Bangkok" },
  { id: "singapore", name: "Singapore", lat: 1.3521, lon: 103.8198, tz: "Asia/Singapore" },
  { id: "delhi", name: "New Delhi", lat: 28.6139, lon: 77.209, tz: "Asia/Kolkata" },
  { id: "sydney", name: "Sydney", lat: -33.8688, lon: 151.2093, tz: "Australia/Sydney" },
  { id: "london", name: "London", lat: 51.5074, lon: -0.1278, tz: "Europe/London" },
  { id: "paris", name: "Paris", lat: 48.8566, lon: 2.3522, tz: "Europe/Paris" },
  { id: "berlin", name: "Berlin", lat: 52.52, lon: 13.405, tz: "Europe/Berlin" },
  { id: "amsterdam", name: "Amsterdam", lat: 52.3676, lon: 4.9041, tz: "Europe/Amsterdam" },
  { id: "moscow", name: "Moskva", lat: 55.7558, lon: 37.6173, tz: "Europe/Moscow" },
  { id: "newyork", name: "New York", lat: 40.7128, lon: -74.006, tz: "America/New_York" },
  {
    id: "losangeles",
    name: "Los Angeles",
    lat: 34.0522,
    lon: -118.2437,
    tz: "America/Los_Angeles",
  },
  { id: "toronto", name: "Toronto", lat: 43.6532, lon: -79.3832, tz: "America/Toronto" },
  { id: "mexico", name: "Mexico City", lat: 19.4326, lon: -99.1332, tz: "America/Mexico_City" },
  { id: "saopaulo", name: "São Paulo", lat: -23.5505, lon: -46.6333, tz: "America/Sao_Paulo" },
];

export const getPlace = (id: unknown) => PLACES.find((p) => p.id === id);
