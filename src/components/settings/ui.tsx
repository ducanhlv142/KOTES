import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

/** Một khối trong trang Cài đặt: ô biểu tượng màu, tiêu đề, mô tả, nội dung. */
export function SettingsSection({
  id,
  icon: Icon,
  tone,
  title,
  description,
  children,
}: {
  id: string;
  icon: LucideIcon;
  /** Màu ô biểu tượng (giá trị CSS). */
  tone: string;
  title: string;
  description?: string;
  children: React.ReactNode;
}) {
  return (
    <section
      id={id}
      aria-labelledby={`${id}-h`}
      className="glass scroll-mt-24 rounded-2xl p-5 sm:p-6"
    >
      <header className="mb-5 flex items-start gap-3.5">
        <span
          className="grid size-10 shrink-0 place-items-center rounded-xl"
          style={{
            color: tone,
            background: `color-mix(in srgb, ${tone} 16%, transparent)`,
            boxShadow: `inset 0 0 0 1px color-mix(in srgb, ${tone} 30%, transparent)`,
          }}
          aria-hidden
        >
          <Icon className="size-5" />
        </span>
        <div className="min-w-0">
          <h2 id={`${id}-h`} className="text-lg leading-tight font-bold">
            {title}
          </h2>
          {description ? <p className="mt-1 text-sm text-muted">{description}</p> : null}
        </div>
      </header>
      <div className="space-y-5">{children}</div>
    </section>
  );
}

/** Một dòng cài đặt: nhãn + gợi ý bên trái, điều khiển bên phải (xuống dòng trên màn hẹp). */
export function SettingRow({
  label,
  hint,
  children,
  stack,
}: {
  label: string;
  hint?: string;
  children: React.ReactNode;
  /** Đặt điều khiển xuống dưới nhãn (cho nhóm nút dài). */
  stack?: boolean;
}) {
  return (
    <div
      className={cn(
        "gap-3 border-t border-line/60 pt-4 first:border-t-0 first:pt-0",
        stack ? "space-y-3" : "flex flex-wrap items-center justify-between",
      )}
    >
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold">{label}</p>
        {hint ? <p className="mt-0.5 text-xs leading-relaxed text-muted">{hint}</p> : null}
      </div>
      <div className={stack ? "" : "shrink-0"}>{children}</div>
    </div>
  );
}

/**
 * Công tắc bật/tắt dạng nút submit cho server action (chạy cả khi chưa có JS).
 * Gửi `enabled` = giá trị ngược với trạng thái hiện tại.
 */
export function SwitchForm({
  action,
  on,
  label,
  extra,
}: {
  action: (fd: FormData) => Promise<void>;
  on: boolean;
  label: string;
  extra?: Record<string, string>;
}) {
  return (
    <form action={action}>
      {extra
        ? Object.entries(extra).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)
        : null}
      <input type="hidden" name="enabled" value={on ? "0" : "1"} />
      <button type="submit" role="switch" aria-checked={on} aria-label={label} className="switch" />
    </form>
  );
}

/** Ô tick kiểu công tắc dùng trong form có nút Lưu. */
export function SwitchInput({
  name,
  value,
  defaultChecked,
  children,
}: {
  name: string;
  value?: string;
  defaultChecked?: boolean;
  children: React.ReactNode;
}) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-4 py-1 text-sm">
      <span>{children}</span>
      <input
        type="checkbox"
        role="switch"
        name={name}
        value={value}
        defaultChecked={defaultChecked}
        className="switch"
      />
    </label>
  );
}
