"use client";

import { useEffect, useRef, useState, type ReactNode, type CSSProperties } from "react";

type Stat = { value: number; suffix?: string; label: string; detail: string };

export function ToxicShell({ children }: { children: ReactNode }) {
  const [theme, setTheme] = useState<"auto" | "dark" | "light">("auto");
  useEffect(() => {
    try {
      const saved = window.localStorage.getItem("desinfection-theme");
      if (saved === "auto" || saved === "dark" || saved === "light") setTheme(saved);
    } catch { /* storage may be unavailable */ }
  }, []);
  const cycleTheme = () => {
    const next = theme === "auto" ? "dark" : theme === "dark" ? "light" : "auto";
    setTheme(next);
    try { window.localStorage.setItem("desinfection-theme", next); } catch { /* optional */ }
  };
  return <div className="toxic-shell" data-theme={theme}>
    <div className="toxic-theme" aria-label="Цветовая тема">
      <button type="button" aria-label="Сменить тему" title="Сменить тему" onClick={cycleTheme}>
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
    const observer = new IntersectionObserver(([entry]) => { if (entry?.isIntersecting) { setActive(true); observer.disconnect(); } }, { threshold: .25 });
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
    {stats.map((s, i) => <div key={s.label} className="toxic-stat" style={{ "--i": i } as CSSProperties}>
      <strong aria-hidden="true">{String(Math.round(s.value * progress)).padStart(2, "0")}{s.suffix}</strong>
      <span className="sr-only">{s.value}{s.suffix}</span>
      <span>{s.label}</span><small>{s.detail}</small>
    </div>)}
  </div>;
}
