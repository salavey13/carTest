"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

type Stat = { value: number; suffix?: string; label: string; detail: string };

export function ToxicShell({ children }: { children: ReactNode }) {
  const [theme, setTheme] = useState<"auto" | "dark" | "light">("auto");
  return <div className="toxic-shell" data-theme={theme}>
    <div className="toxic-theme" aria-label="Цветовая тема">
      <button type="button" aria-label="Сменить тему" title="Сменить тему" onClick={() => setTheme(theme === "auto" ? "dark" : theme === "dark" ? "light" : "auto")}>
        {theme === "auto" ? "◐" : theme === "dark" ? "☾" : "☀"} <span>{theme === "auto" ? "Авто" : theme === "dark" ? "Тёмная" : "Светлая"}</span>
      </button>
    </div>
    {children}
  </div>;
}

export function ToxicStats({ stats }: { stats: Stat[] }) {
  const ref = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(false);
  const [progress, setProgress] = useState(0);
  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) { setProgress(1); return; }
    const observer = new IntersectionObserver(([entry]) => { if (entry.isIntersecting) { setActive(true); observer.disconnect(); } }, { threshold: .25 });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  useEffect(() => {
    if (!active) return;
    let frame = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / 1100);
      setProgress(1 - Math.pow(1 - t, 3));
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [active]);
  return <div ref={ref} className="toxic-stats" aria-label="Структура сервиса">
    {stats.map((s, i) => <div key={s.label} className="toxic-stat" style={{ "--i": i } as React.CSSProperties}>
      <strong aria-hidden="true">{String(Math.round(s.value * progress)).padStart(2, "0")}{s.suffix}</strong>
      <span className="sr-only">{s.value}{s.suffix}</span>
      <span>{s.label}</span><small>{s.detail}</small>
    </div>)}
  </div>;
}
