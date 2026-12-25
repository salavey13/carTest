# Event floor visual configuration (no inventory changes)
Set `cars.specs.event_floor` on an existing event. This is presentation metadata, not a booking API. No database changes are required by this implementation.
```json
{
  "title": "Выберите столик",
  "subtitle": "VIP ближе к сцене",
  "stage": { "label": "СЦЕНА", "x": 50, "y": 10, "width": 45 },
  "tables": {
    "VIP 1": { "shape": "long", "rotation": 0, "zone": "VIP", "x": 30, "y": 45 },
    "T2": { "shape": "round", "zone": "Партер" }
  },
  "occurrences": {
    "<occurrence UUID>": {
      "stage": false,
      "tables": { "VIP 1": { "shape": "square", "zone": "Терраса" } }
    }
  }
}
```
Table keys match the actual table UUID first, then its label. Occurrence overrides replace the style for matching keys; repeat fields you want to retain. Shapes: round, square, long. Rotation: -180..180. Stage false hides it. Optional table x/y override the stored map coordinates for presentation only; values are percentages (0–100), with additional edge clamping in the picker. Unknown keys cannot create bookable tables. Existing table rows own coordinates, capacity, and IDs. Do not copy the example to production without replacing labels with actual inventory. Both public layout methods use this metadata; GET is cached briefly. If metadata lookup fails, default styling remains usable.
