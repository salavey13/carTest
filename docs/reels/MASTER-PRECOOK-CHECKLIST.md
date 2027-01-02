# Master → Executive: pre-cook gate v1
Effective 2026-12-29. Companion to Rustam preproduction v2.

## Handoff packet
Every mission gets a timestamped directory and adjacent HTML:
- `brief.md`: objective, audience, one CTA, truth/rights guards, approved copy.
- `scenario.json`: shot id, start/end frame, copy, asset id, transition, safe-zone notes.
- `assets.json`: each asset id, repo path, source type, provenance, SHA-256, width, height, focal point, shot IDs, rights status.
- `visuals/`: actual clean hero and section plates (not just reference boards), plus approved factual sources.
- `contact-sheet.png`: inspectable overview of the actual assets.
- `HANDOFF.html`: links, execution order, changed inputs, acceptance gate, known blockers.
- `qa-delta.md`: prior evidence links, checks to reuse, new checks, observed defects.

## Required asset categories
| Family | Hero | Section/title | Factual source |
| --- | --- | --- | --- |
| Product | authentic approved product photo | original atmospheric plate, no baked text | current verified product data |
| Editorial | original cinematic plate | original clean plate with negative space | verified UI where claims shown |
| Workflow | original visual metaphor | clean plate for actual UI overlay | verified workflow screenshots |

Do not pass a contact sheet as a hero. Do not pass a generated motorcycle as authentic inventory. Do not pass fake UI as a screenshot. Do not pass an unverified path. No final logo/QR/text baked into a background. Each mission manifest must identify which assets are reusable and which are new.

## Readability rule
- Focus: one product and one verified claim at a time; mobile-readable hold, suggested starting point 2.5 seconds, not a substitute for inspection.
- Breadth: fast montage of additional items, no specs or paired tiny copy. Visuals may communicate variety without requiring reading.
- The hero selection changes between product reels; no repeated inventory order by default.

## Executive quota policy
1. Inspect latest final and prior evidence before rerunning diagnostics.
2. Run final-mux visual/audio/mobile checks every time, or explicitly report inability.
3. Re-run typography/gradient diagnostics only when renderer/template/placement inputs changed.
4. Re-run audio deep diagnostics when soundtrack, timing engine or mix changed.
5. Re-run compatibility matrix when encoder/profile changes or target decoder changes.
6. Re-run QR checks only if QR is present or destination changed.
7. Record reused evidence with commit/path. Reopen any check if user sees a defect.
8. No duplicate test artifacts unless they demonstrate a changed risk.

## Executive report back to Master
Required request template:
- Mission/commit:
- Actual defects and user observations:
- Missing visual inputs: exact shot IDs, format, intended mood, negative-space zone.
- Missing factual sources: exact model/claim and required proof.
- Audio needs: mood, energy arc, rights, duration.
- Reusable components and evidence paths:
- Diagnostics eliminated/reused and why:
- Next mission proposal:
- Blockers and requested Master action:

Master accepts only specific requests. "Better visuals" is not sufficient: identify the shot, mood, focal point, crop and text zone.

## Done definition
A mission is complete when the final export is inspectable, actual QA and blockers are reported, rights status is explicit, and the next Master request is concrete. A mission can be technically complete while private-review-only.


## Hype-trick acceptance (mandatory from v10)

Use [HYPE-TRICK-LEDGER.md](./HYPE-TRICK-LEDGER.md). Every requested trick needs a shot, implementation, target frame/time, final-video proof and explicit status. Code presence is not proof; a 2-frame flash is not a whip-pan; a blurred background behind a static card is not parallax. Render 0.5–1s proof clips and a low-res animatic before the full master. Do not start the full render while any requested trick lacks a visible-pass.

## Reproducible mission input

The renderer must be mission-root-relative or config-driven. Hardcoded machine paths and hidden dependencies on prior mission extraction folders are preflight failures. Resolve and hash all assets/fonts/audio once, freeze the scenario and beat map, then render. A clean checkout must have enough declared inputs to reproduce the cut.
