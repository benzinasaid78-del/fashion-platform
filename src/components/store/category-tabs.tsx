"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";

type Tab = { href: string; label: string; active: boolean };

/**
 * Sub-category tabs: they slide sideways smoothly, run to the screen edge so the next tab is always partly visible,
 * fade out where more tabs are waiting, and bring the selected tab into view.
 */
export function CategoryTabs({ tabs }: { tabs: Tab[] }) {
  const box = useRef<HTMLElement>(null);
  const [edge, setEdge] = useState({ start: true, end: false });

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const update = () => setEdge({ start: el.scrollLeft < 8, end: el.scrollLeft + el.clientWidth >= el.scrollWidth - 8 });
    el.querySelector<HTMLElement>("[aria-current=page]")?.scrollIntoView({ inline: "center", block: "nearest" });
    update();
    el.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      el.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, []);

  const mask = `linear-gradient(90deg, ${edge.start ? "#000" : "transparent"}, #000 28px, #000 calc(100% - 44px), ${edge.end ? "#000" : "transparent"})`;
  return (
    <nav
      ref={box}
      aria-label="Subcategorías"
      className="-mx-4 mt-5 flex snap-x scroll-px-4 gap-2 overflow-x-auto scroll-smooth whitespace-nowrap px-4 pb-1 text-sm [scrollbar-width:none] lg:-mx-8 lg:scroll-px-8 lg:px-8 xl:-mx-12 xl:scroll-px-12 xl:px-12 [&::-webkit-scrollbar]:hidden"
      style={{ WebkitMaskImage: mask, maskImage: mask }}
    >
      {tabs.map((t) => (
        <Link
          key={t.href}
          href={t.href}
          aria-current={t.active ? "page" : undefined}
          className={`lux-link shrink-0 snap-start rounded-full border px-4 py-2 ${t.active ? "border-ink bg-ink text-paper" : "border-line text-muted hover:text-ink"}`}
        >
          {t.label}
        </Link>
      ))}
    </nav>
  );
}
