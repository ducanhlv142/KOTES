export interface SolarDate {
  year: number;
  month: number; // 1–12
  day: number; // 1–31
}

export interface LunarDate {
  year: number;
  month: number; // 1–12
  day: number; // 1–30
  isLeap: boolean;
}

export interface CanChi {
  can: string;
  chi: string;
  name: string; // "Giáp Tý"
}
