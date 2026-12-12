"use client";
import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";

/** depth 1 = an indented sub-item under a bold heading (depth 0 or none) */
type Option = [value: string, label: string, short?: string, depth?: number];

/**
 * Styled dropdown that replaces the browser's own select list, so it matches the shop.
 * Works with touch, mouse and keyboard (arrows, Enter, Escape).
 */
export function Dropdown({ value, options, onChange, label, variant = "field", align = "left" }: { value: string; options: Option[]; onChange: (v: string) => void; label: string; variant?: "field" | "bare"; align?: "left" | "right" }) {
  const [open, setOpen] = useState(false);
  const [hot, setHot] = useState(0);
  const box = useRef<HTMLDivElement>(null);
  const id = useId();
  const current = options.find(([v]) => v === value) ?? options[0];

  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => {
      if (!box.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", away);
    return () => document.removeEventListener("pointerdown", away);
  }, [open]);

  function toggle() {
    setHot(Math.max(0, options.findIndex(([v]) => v === value)));
    setOpen((o) => !o);
  }
  function pick(v: string) {
    onChange(v);
    setOpen(false);
  }
  function key(e: KeyboardEvent) {
    if (!open) {
      if (e.key === "ArrowDown" || e.key === "ArrowUp") (e.preventDefault(), toggle());
      return;
    }
    if (e.key === "Escape") setOpen(false);
    else if (e.key === "ArrowDown") (e.preventDefault(), setHot((h) => Math.min(options.length - 1, h + 1)));
    else if (e.key === "ArrowUp") (e.preventDefault(), setHot((h) => Math.max(0, h - 1)));
    else if (e.key === "Enter" || e.key === " ") (e.preventDefault(), pick(options[hot][0]));
  }

  return (
    <div ref={box} className={`relative ${variant === "field" ? "block w-full" : "inline-block"}`} onKeyDown={key}>
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={id}
        aria-label={`${label}: ${current[1]}`}
        onClick={toggle}
        className={
          variant === "field"
            ? "lux-link flex w-full items-center justify-between gap-3 rounded-xl border border-line bg-surface px-4 py-3 text-left text-sm normal-case tracking-normal"
            : "lux-link flex items-center gap-2 uppercase tracking-widest"
        }
      >
        <span className="truncate">{current[2] ?? current[1]}</span>
        <svg viewBox="0 0 12 8" className={`h-2 w-3 shrink-0 transition-transform duration-300 ${open ? "rotate-180" : ""}`} fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden>
          <path d="M1 1.5 6 6.5l5-5" />
        </svg>
      </button>
      {open && (
        <ul
          id={id}
          role="listbox"
          aria-label={label}
          className={`dd-in absolute z-40 mt-2 max-h-72 min-w-full overflow-auto rounded-2xl border border-line bg-surface p-1.5 text-sm normal-case tracking-normal shadow-[0_18px_40px_-12px_rgba(0,0,0,0.25)] ${align === "right" ? "right-0" : "left-0"} ${variant === "bare" ? "min-w-[14rem]" : ""}`}
        >
          {options.map(([v, text, , depth], i) => (
            <li
              key={v}
              role="option"
              aria-selected={v === value}
              onPointerEnter={() => setHot(i)}
              onClick={() => pick(v)}
              style={depth ? { paddingLeft: "1.75rem" } : undefined}
              className={`flex cursor-pointer items-center justify-between gap-4 whitespace-nowrap rounded-xl px-3.5 py-3 transition-colors ${i === hot ? "bg-ink/[0.06]" : ""} ${v === value ? "font-semibold" : depth === 0 ? "font-medium" : depth ? "text-muted" : ""}`}
            >
              <span>{text}</span>
              {v === value && (
                <svg viewBox="0 0 12 10" className="h-2.5 w-3 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
                  <path d="m1 5 3.5 3.5L11 1.5" />
                </svg>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
