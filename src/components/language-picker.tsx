import { LOCALES, LOCALE_NAMES, type Locale } from "@/core/i18n";
import { setLocaleAction } from "@/i18n/actions";
import { cn } from "@/lib/utils";

/** Chọn ngôn ngữ bằng các nút nhỏ; mỗi nút là một form gửi server action. */
export function LanguagePicker({ current, label }: { current: Locale; label: string }) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-2">
      {LOCALES.map((l) => (
        <form key={l} action={setLocaleAction}>
          <input type="hidden" name="locale" value={l} />
          <button
            type="submit"
            lang={l}
            aria-pressed={l === current}
            className={cn(
              "rounded-full border px-3 py-1 text-sm",
              l === current
                ? "border-accent/60 bg-accent/15 font-semibold text-accent-ink"
                : "border-line text-muted hover:text-ink",
            )}
          >
            {LOCALE_NAMES[l]}
          </button>
        </form>
      ))}
    </div>
  );
}
