/** Thay {tên} trong chuỗi dịch bằng giá trị. */
export function fmt(s: string, vars: Record<string, string | number>): string {
  return s.replace(/\{(\w+)\}/g, (m, k: string) => (k in vars ? String(vars[k]) : m));
}

/** Kiểu cho bản dịch: cùng hình dạng với tiếng Việt, mọi lá là chuỗi. */
export type DeepStrings<T> = { [K in keyof T]: T[K] extends string ? string : DeepStrings<T[K]> };
