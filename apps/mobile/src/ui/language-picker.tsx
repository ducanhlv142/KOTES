// Chọn ngôn ngữ: mỗi ngôn ngữ ghi bằng chính tiếng đó để ai cũng tìm được.

import { LOCALE_NAMES, LOCALES, useI18n } from "@/lib/i18n";
import { Chips } from "./kit";

export function LanguagePicker() {
  const { locale, setLocale } = useI18n();
  return (
    <Chips
      value={locale}
      options={LOCALES.map((l) => ({ value: l, label: LOCALE_NAMES[l] }))}
      onChange={(l) => void setLocale(l)}
    />
  );
}
