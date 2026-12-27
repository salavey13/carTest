import { describe, expect, it } from "vitest";
import { enrichEventFloor, eventFloorConfig } from "../../app/franchize/lib/event-floor-config";

describe("event floor metadata", () => {
  const layout = { occurrences: [{ id: "o1", remaining: 4, tables: [{ id: "t1", label: "VIP 1", x: 25, y: 30, seats: 4, remaining: 2 }] }] };
  it("decorates only real inventory, preserves IDs, coordinates and availability", () => {
    const result = enrichEventFloor(layout, { event_floor: { tables: { "VIP 1": { shape: "long", zone: "VIP", remaining: 99, x: 90 }, phantom: { shape: "square" } } } }) as any;
    expect(result.occurrences[0].tables).toEqual([{ ...layout.occurrences[0].tables[0], shape: "long", rotation: 0, zone: "VIP", x: 90 }]);
    expect(result.occurrences[0].remaining).toBe(4);
  });
  it("uses UUID before label and supports occurrence-specific styling", () => {
    const result = enrichEventFloor(layout, { event_floor: { tables: { "VIP 1": { shape: "round" }, t1: { shape: "square" } }, occurrences: { o1: { stage: false, tables: { t1: { shape: "long" } } } } } }) as any;
    expect(result.occurrences[0].floor.stage).toBeNull();
    expect(result.occurrences[0].tables[0].shape).toBe("long");
  });
  it("clamps malformed visual values and keeps a default stage", () => {
    const c = eventFloorConfig({ event_floor: { stage: { label: "  Main ", x: -100, y: 1000, width: 999 }, tables: { T: { shape: "invalid", rotation: 999 } } } }, "o");
    expect(c.stage).toEqual({ label: "Main", x: 15, y: 95, width: 80 });
    expect(c.tables.T).toEqual({ shape: undefined, rotation: 180, zone: undefined });
    expect(eventFloorConfig(null, "o").stage?.label).toBe("СЦЕНА");
  });
  it("does not interpret inherited property names as styles", () => {
    const result = enrichEventFloor({ occurrences: [{ id: "o", tables: [{ id: "t", label: "constructor" }] }] }, {}) as any;
    expect(result.occurrences[0].tables[0]).toEqual({ id: "t", label: "constructor" });
  });
  it("leaves unexpected layout payloads unchanged", () => {
    expect(enrichEventFloor(null, {})).toBeNull();
    expect(enrichEventFloor({ occurrences: null }, {})).toEqual({ occurrences: null });
  });
});
