# Code-native screen overlay prototype

Entry: scenes.tsx. Commit 030808c introduced the renderer.

Goal: deterministic transparent SVG overlay over an existing 9:16 capture.
Six seconds, 30 fps, 1080x1920. No asset preparation, no runtime randomness,
no external renderer dependency. The caller supplies capture URL and
optionally measured beat timestamps. Demo beats are synthetic, not music analysis.

Prototype primitives:
- translucent screen grid and border
- beat-reactive spatial displacement
- two typographic phases
- progress line and impact ring
- final fade to untouched capture

Usage (TypeScript with JSX factory h):
  renderOverlay(seconds, beats) returns SVG string
  htmlAt(seconds, captureUrl) returns preview HTML
Use SVG as a transparent overlay or rasterize frames for FFmpeg composition.
Do not use htmlAt with untrusted URLs. For production use a local capture
and enforce media path allowlisting. Do not capture private customer data.

QA contract: verify deterministic same-time output, alpha/transparency,
title bounds, full decode, phone-sized playback and unchanged source legibility.
This is a technical demo, not a finished branded reel or live streamer integration.
