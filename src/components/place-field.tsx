"use client";

// Ô chọn nơi sinh: gõ tên (có dấu hay không dấu, tên cũ, chữ Hán…) rồi chọn trong gợi ý.
// Tìm trong kho GeoNames trên máy chủ; ít kết quả thì máy chủ tra thêm OpenStreetMap.
// Giá trị gửi đi là JSON nơi đã chọn (tên, tọa độ, múi giờ) để tính lá số.

import { useEffect, useId, useRef, useState } from "react";
import { MapPin, X } from "lucide-react";
import { useI18n } from "@/i18n/client";
import type { Place, PlaceOption } from "@/modules/divination/place-types";
import { cn } from "@/lib/utils";

/** "UTC+7", "UTC−3:30" của múi giờ vào lúc này. */
function utcOffset(tz: string): string {
  try {
    const part = new Intl.DateTimeFormat("en", { timeZone: tz, timeZoneName: "shortOffset" })
      .formatToParts(new Date())
      .find((p) => p.type === "timeZoneName")?.value;
    return (part ?? "").replace("GMT", "UTC").replace("-", "−") || "UTC";
  } catch {
    return "";
  }
}

const parse = (v: string | undefined): Place | null => {
  if (!v) return null;
  try {
    return JSON.parse(v) as Place;
  } catch {
    return null;
  }
};

export function PlaceField({
  name,
  id,
  defaultValue,
  required,
  className,
}: {
  name: string;
  id?: string;
  /** JSON nơi đã lưu (placeValue trên máy chủ). */
  defaultValue?: string;
  required?: boolean;
  className?: string;
}) {
  const { t, locale } = useI18n();
  const pl = t.places;
  const [picked, setPicked] = useState<Place | null>(() => parse(defaultValue));
  const [text, setText] = useState(picked?.name ?? "");
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<PlaceOption[]>([]);
  const [online, setOnline] = useState(false);
  const [loading, setLoading] = useState(false);
  const [active, setActive] = useState(0);
  const autoId = useId();
  const inputId = id ?? autoId;
  const listId = `${inputId}-list`;
  const box = useRef<HTMLDivElement>(null);
  const seq = useRef(0);

  // Tìm sau khi ngừng gõ 200 ms; bỏ kết quả của lượt cũ về muộn.
  useEffect(() => {
    if (!open) return;
    const n = ++seq.current;
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await fetch(
          `/api/places?${new URLSearchParams({ q: picked && text === picked.name ? "" : text, lang: locale })}`,
        );
        const data = (await res.json()) as { items: PlaceOption[]; online: boolean };
        if (n !== seq.current) return;
        setItems(data.items ?? []);
        setOnline(Boolean(data.online));
        setActive(0);
      } catch {
        if (n === seq.current) setItems([]);
      } finally {
        if (n === seq.current) setLoading(false);
      }
    }, 200);
    return () => clearTimeout(timer);
  }, [text, open, locale, picked]);

  useEffect(() => {
    if (!open) return;
    const down = (e: PointerEvent) => {
      if (!box.current?.contains(e.target as Node)) {
        setOpen(false);
        if (picked) setText(picked.name);
      }
    };
    document.addEventListener("pointerdown", down);
    return () => document.removeEventListener("pointerdown", down);
  }, [open, picked]);

  const choose = (o: PlaceOption) => {
    const place: Place = { id: o.id, name: o.label, lat: o.lat, lon: o.lon, tz: o.tz, cc: o.cc };
    setPicked(place);
    setText(place.name);
    setOpen(false);
  };

  const clear = () => {
    setPicked(null);
    setText("");
    setItems([]);
    document.getElementById(inputId)?.focus();
  };

  return (
    <div ref={box} className={cn("relative", className)}>
      <div className="flex items-center rounded-md border border-line bg-surface transition-colors focus-within:border-accent focus-within:ring-2 focus-within:ring-accent/25">
        <MapPin className="ml-3 size-4 shrink-0 text-muted" aria-hidden />
        <input
          id={inputId}
          type="text"
          role="combobox"
          aria-expanded={open}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={open && items[active] ? `${listId}-${active}` : undefined}
          autoComplete="off"
          spellCheck={false}
          value={text}
          required={required}
          placeholder={pl.placeholder}
          onFocus={() => setOpen(true)}
          onChange={(e) => {
            setText(e.target.value);
            setOpen(true);
          }}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown") {
              e.preventDefault();
              setOpen(true);
              setActive((a) => Math.min(a + 1, items.length - 1));
            } else if (e.key === "ArrowUp") {
              e.preventDefault();
              setActive((a) => Math.max(a - 1, 0));
            } else if (e.key === "Enter" && open && items[active]) {
              e.preventDefault();
              choose(items[active]);
            } else if (e.key === "Escape") {
              setOpen(false);
              if (picked) setText(picked.name);
            }
          }}
          className="w-full min-w-0 bg-transparent px-2 py-2 text-base outline-none placeholder:text-muted/60 focus-visible:outline-none"
        />
        {picked ? (
          <span className="hidden shrink-0 pr-1 text-xs text-kim/80 sm:block">
            {utcOffset(picked.tz)}
          </span>
        ) : null}
        {picked || text ? (
          <button
            type="button"
            onClick={clear}
            aria-label={pl.clear}
            className="grid size-9 shrink-0 place-items-center text-muted hover:text-ink"
          >
            <X className="size-4" />
          </button>
        ) : null}
      </div>
      <input type="hidden" name={name} value={picked ? JSON.stringify(picked) : ""} />
      {open ? (
        <div className="popover-in absolute inset-x-0 top-full z-50 mt-2 overflow-hidden rounded-xl border border-line bg-surface shadow-2xl shadow-black/60">
          {!text.trim() || (picked && text === picked.name) ? (
            <p className="px-3 pt-2.5 pb-1 text-[11px] font-medium text-muted">{pl.suggested}</p>
          ) : null}
          <ul
            id={listId}
            role="listbox"
            aria-label={t.divination.birthPlace}
            className="max-h-72 overflow-y-auto py-1"
          >
            {items.map((o, i) => (
              <li
                key={o.id}
                id={`${listId}-${i}`}
                role="option"
                aria-selected={i === active}
                onPointerDown={(e) => e.preventDefault()}
                onClick={() => choose(o)}
                onPointerEnter={() => setActive(i)}
                className={cn(
                  "flex cursor-pointer items-center gap-3 px-3 py-2 transition-colors",
                  i === active ? "bg-accent/15" : "",
                  picked?.id === o.id && "text-accent-ink",
                )}
              >
                <span className="min-w-0 flex-1">
                  <span className="block truncate">{o.label.split(", ")[0]}</span>
                  <span className="block truncate text-xs text-muted">{o.detail}</span>
                </span>
                <span className="shrink-0 text-[11px] text-muted tabular-nums">
                  {utcOffset(o.tz)}
                </span>
              </li>
            ))}
            {!loading && items.length === 0 && text.trim() ? (
              <li className="px-3 py-3 text-sm text-muted">{pl.none}</li>
            ) : null}
            {loading && items.length === 0 ? (
              <li className="px-3 py-3 text-sm text-muted">{pl.searching}</li>
            ) : null}
          </ul>
          <p className="border-t border-line px-3 py-1.5 text-[10px] text-muted/80">
            {online ? `${pl.online} · ` : ""}
            {pl.source}
          </p>
        </div>
      ) : null}
    </div>
  );
}
