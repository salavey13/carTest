# Executor runbook
1. git fetch origin && git switch main && git pull --ff-only
2. cd docs/reels/plaid-bike-city
3. Verify current repository pipeline paths and asset inventory; don't assume sandbox state.
4. npm exec -- playwright --version (or repo equivalent); install browser only if missing.
5. node render.mjs
6. Inspect build/cards at phone scale. Fix only proven defects.
7. Music: new licensed track; store source/license metadata in report. No old track.
8. Analyze onset/climax on chosen audio, record frame/timestamp. Build low-res preview with existing pipeline.
9. Final encode after preview. Derive cutdowns and A/B hooks. Preserve approved master.
10. Write delivery-report.json with exact commands, SHA256, measured QA, limitations. Commit source/report. Never commit tokens or secret files.
