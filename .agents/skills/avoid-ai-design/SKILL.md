---
name: avoid-ai-design
description: Audit and humanize a real landing page without breaking its product behavior or chosen brand.
---

# Avoid AI design — project adaptation

This is a project-local, concise adaptation of the workflow in [funboy322/avoid-ai-design](https://github.com/funboy322/avoid-ai-design) (MIT; upstream skill version 0.6.0, checked 2026-12-20). Read the upstream skill and its tell catalog when doing a full audit; this file preserves our local guardrails.

## Trigger

Use when creating or polishing a landing, public crew page, portfolio, catalogue, dashboard, or any UI explicitly described as AI-looking, generic, sloppy, or needing humanization.

## Workflow

1. Inspect the actual route, source, design tokens, neighboring pages, existing data and user journey before proposing a redesign.
2. Identify the vertical's materials, environment, vocabulary and proof artifacts; derive the design from those rather than choosing a trendy preset.
3. Keep the existing brand contract. Do not replace one default (purple gradients, cream/terracotta, black/lime, mono chrome) with another.
4. Audit hierarchy, composition, typography, spacing rhythm, repeated cards, decorative icon boxes, gradient/glass overuse, generic CTA copy, fake metrics, testimonials, and nonfunctional controls.
5. Prefer subtraction and structural fixes over adding decoration. Use one memorable visual idea and give each image a clear job.
6. Preserve routes, data flow, permissions, forms, consent, accessibility and truthful copy.
7. Render desktop and mobile when possible. Check keyboard access, focus, contrast, reduced motion, loading/empty states, image crops and broken URLs.
8. Re-scan after edits; distinguish code-certain findings from visual judgments. A clean scanner is not proof of good design.

## Required output

- Brief audit with severity and evidence.
- Vertical-specific art direction and design contract for multi-page work.
- Implemented changes and retained behavior.
- Desktop/mobile QA evidence and remaining limitations.
- No claim of browser QA without an actual rendered check.

## Bike City / Technoliga / SLY13 guardrail

Do not reuse one visual identity across unrelated verticals. Bike City is a rock bar; Technoliga is technical automotive engineering; SLY13 is the creator/platform flagship. Each needs its own art direction, while shared product navigation and interaction conventions remain consistent.
