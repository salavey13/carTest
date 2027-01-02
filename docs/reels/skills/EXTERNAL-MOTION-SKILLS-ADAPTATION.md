# External motion-design skill mining — v10 adaptation

Research date: 2027-01-02. Goal: import practical craft into the existing CHISTO renderer, not replace the pipeline or its deterministic frame model.

## Sources inspected

1. [akais-alt/ai-motion-design-skills](https://github.com/akais-alt/ai-motion-design-skills) — MIT. Inspected README and the `kinetic-typography`, `beat-sync`, `social-video`, `cinematic-video`, `transitions`, and `creative-direction` skill files.
2. [2boysfromtown/hyperframes-motion](https://github.com/2boysfromtown/hyperframes-motion) — MIT. Inspected README and `SKILL.md`. Useful technique catalogue: word/character splitting, typewriter, scramble/decode, mask wipe, wave, text-on-path, count-up, gradient text, staggered reveal; camera dolly/pan/tilt/orbit; film grain, light leaks, lens flare, chromatic aberration and motivated transitions. This repository does not include its own frame-accurate renderer; do not adopt its HTML recording workflow.
3. [igorls/motion-graphics](https://github.com/igorls/motion-graphics) — inspected the skill workflow. Useful for deterministic composition, cinematic direction, continuity and proof-first rendering. Treat as a reference only; inspect the exact upstream license before copying any implementation.
4. [Boriwatopal/agent-skill-remotion-motion-graphics](https://github.com/Boriwatopal/agent-skill-remotion-motion-graphics) — inspected the skill workflow. Useful scene-per-beat organization, reusable animation helpers and contact-sheet QA. Do not import Remotion or copy assets/code into this Python renderer; use the workflow ideas only unless license and compatibility are separately checked.

## What we are actually stealing

### Typography as performance
- Give each important word an acting verb: slam, recoil, stretch, scramble, decode, wipe, orbit, stack, split, or get physically stamped.
- Animate semantic units, not every line identically. A legal objection should hit like a rubber stamp; a loophole should unravel; a verdict should lock into a rigid grid.
- Use character-level motion only for short hero words. Use word-level timing for dialogue and captions.
- Keep a readable settled state after the flourish. A moving word that cannot be read is not a successful typography shot.
- Use text-on-path / perspective / tracking changes only when they reinforce the courtroom evidence-board language.

### Beat hierarchy
- Major downbeat: scene change, reveal, verdict or major prop action.
- Secondary beat: subject or prop movement.
- Subdivision: word stagger, accent flash, small chip or micro-reaction.
- Phrase boundary: camera/composition change.
- Do not cut on every beat. Reserve silence/space for the joke and the final reveal.

### Transition grammar
Choose one motivated transition per boundary: evidence-card handoff, stamp wipe, page fold, scale-through, directional whip, object occlusion, shape match or light reveal. Anticipate, travel, settle. No effect stacking for its own sake.

### Cinematic staging
Every shot specifies subject, framing, depth, camera, light, action, duration and transition. Separate foreground / subject / background with independently moving planes. A blurred background behind a static card is not parallax. Use a rack-focus or focus-plane shift only when the focal subject changes.

### Social retention
- Frame 1 already contains a problem and motion; no logo intro.
- Hook should create a concrete unanswered question.
- Change visuals when information changes, not merely when time passes.
- Compose for a phone, keep critical content in safe zones, and leave enough hold to read.
- Check the film muted, audio-only, and then together.

## Adaptation boundary

The CHISTO pipeline remains the renderer of record. Reimplement techniques in its existing renderer using deterministic frame/time functions. Do not add GSAP, Remotion, browser capture, or a second rendering stack just to imitate an upstream demo. No hardcoded machine paths; no prior-mission hidden dependencies. The v10 hype ledger is authoritative: a technique is not complete until visible in the final encoded file with timestamped proof.

## v10 techniques selected

1. Semantic kinetic typography: objection / evidence / verdict roles (not a repeated pop-caption preset).
2. Stamp-impact typography with anticipation, squash, ink spread and settle.
3. Scramble-to-legible reveal for a short legal “case number”.
4. Evidence-card shape handoff into the next scene.
5. Three-plane parallax with different motion vectors and foreground occlusion.
6. Match-cut / scale-through transition from courtroom evidence to real CHISTO operator/hero.
7. Beat hierarchy with deliberate comedy hold and a final drop/reveal.
8. Mobile-safe captions and CTA with a clean QR quiet zone.

Each must have a shot ID, exact output time, implementation path and final-video proof. See sibling mission `hype-tricks.json`.
