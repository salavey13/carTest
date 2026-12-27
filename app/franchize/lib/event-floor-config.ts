// Visual metadata only. Inventory, IDs and availability always come from the public layout RPC.
export type FloorShape = "round" | "square" | "long";
export type FloorTableStyle = { shape?: FloorShape; rotation?: number; zone?: string; x?: number; y?: number };
export type FloorDecoration = { label: string; x: number; y: number; width: number };
export type FloorConfig = { title?: string; subtitle?: string; stage?: FloorDecoration | null; tables: Record<string, FloorTableStyle> };
const obj = (v: unknown): Record<string, unknown> => v && typeof v === "object" && !Array.isArray(v) ? v as Record<string, unknown> : {};
const str = (v: unknown, max = 80) => typeof v === "string" && v.trim() ? v.trim().slice(0, max) : undefined;
const num = (v: unknown, fallback: number, min: number, max: number) => typeof v === "number" && Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : fallback;
function decoration(v: unknown): FloorDecoration | null {
  const d = obj(v), label = str(d.label);
  return label ? { label, x: num(d.x, 50, 15, 85), y: num(d.y, 10, 5, 95), width: num(d.width, 45, 15, 80) } : null;
}
export function eventFloorConfig(specs: unknown, occurrenceId: string): FloorConfig {
  const base = obj(obj(specs).event_floor), overrides = obj(obj(base.occurrences)[occurrenceId]);
  const tables = { ...obj(base.tables), ...obj(overrides.tables) };
  const styles: Record<string, FloorTableStyle> = Object.create(null);
  for (const [key, raw] of Object.entries(tables).slice(0, 200)) {
    if (key.length > 128) continue;
    const t = obj(raw);
    const shape = t.shape === "round" || t.shape === "square" || t.shape === "long" ? t.shape : undefined;
    styles[key] = { shape, rotation: num(t.rotation, 0, -180, 180), zone: str(t.zone, 48), ...(typeof t.x === "number" && Number.isFinite(t.x) ? { x: num(t.x, 50, 0, 100) } : {}), ...(typeof t.y === "number" && Number.isFinite(t.y) ? { y: num(t.y, 50, 0, 100) } : {}) };
  }
  const stage = "stage" in overrides ? overrides.stage : base.stage;
  return { title: str(overrides.title ?? base.title), subtitle: str(overrides.subtitle ?? base.subtitle), stage: stage === false ? null : decoration(stage) ?? { label: "СЦЕНА", x: 50, y: 10, width: 45 }, tables: styles };
}
export function enrichEventFloor(layout: unknown, specs: unknown) {
  const data = obj(layout);
  if (!Array.isArray(data.occurrences)) return layout;
  return { ...data, occurrences: data.occurrences.map(raw => {
    const o = obj(raw), config = eventFloorConfig(specs, String(o.id ?? ""));
    if (!Array.isArray(o.tables)) return { ...o, floor: { ...config, tables: undefined } };
    return { ...o, floor: { ...config, tables: undefined }, tables: o.tables.map(rawTable => {
      const t = obj(rawTable);
      const style = Object.hasOwn(config.tables, String(t.id)) ? config.tables[String(t.id)] : Object.hasOwn(config.tables, String(t.label)) ? config.tables[String(t.label)] : {};
      return { ...t, ...style };
    }) };
  }) };
}
