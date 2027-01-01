# UI CAPTURE PLAN — v6

Reference source plan: ../20270101-chisto-v5-family-broadcast/UI-CAPTURE-PLAN.md. This revision changes pacing and removes repeated service-detail modals.

## Preflight
- Re-resolve current successful production deployment/domain.
- Confirm current three service IDs, images, booking mode, prices and service text from live data.
- Viewport 390×844; force dark theme; assert .toxic-shell[data-theme="dark"] AND root .dark before every take.
- Wait network idle, preload every image, wait for img.complete && naturalWidth > 0.
- Capture timestamp, route, viewport, theme, filename and provenance. Hide personal data.

## Required takes
1. One continuous /franchize/desinfection?mode=service catalogue take showing all three current cards once. Scroll/crop deliberately so each actual service title and image is visible; use one moving focus highlight external to UI. Do not open all three item modals.
2. Genuine ToxicAreaCalculator on an actual service item with 45m² input and truthful no-rate state.
3. Preferred-date field only after app fix is deployed and payload value is verified.
4. Actual service enquiry/handoff surface, stopping before submission.

## Recording discipline
- For each clip, assert exact innerWidth=390 and innerHeight=844 immediately before recording. Reassert after any agent-browser close/restart.
- Record deliberate 3–6s takes, then trim. No idle scroll soup. Make one clean stable take and one with movement if useful.
- Capture production, not a preview, after the relevant app fix deploys. If production deployment is blocked, do not substitute fabricated UI.
- No fake Telegram chat, typing indicator, human reply, fake button or successful state.
