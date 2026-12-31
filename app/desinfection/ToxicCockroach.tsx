"use client";

import { useEffect, useRef, useState, type CSSProperties, type AnimationEvent } from "react";
import { useAppContext } from "@/contexts/AppContext";
import { checkAndUnlockFeatureAchievement } from "@/hooks/cyberFitnessSupabase";

type Phase = "idle" | "squashing" | "second-wait" | "second-entering" | "complete";
type Position = { x: number; y: number };
type DocumentPoint = { x: number; y: number };
type PermanentStain = DocumentPoint & { id: number; rotation: number };
type TrailMark = { id: number; x: number; y: number; size: number; rotation: number; variant: number };
type AchievementNotice = {
  eyebrow: string;
  description: string;
  kind: "new" | "already" | "local";
};

const FOCUS_SELECTORS = ["#services", "#process", "#business", "#faq", ".toxic-cta"] as const;
const POSITION_SLOTS: Position[] = [
  { x: 52, y: 52 },
  { x: 70, y: 45 },
  { x: 34, y: 58 },
  { x: 63, y: 63 },
  { x: 27, y: 44 },
];

// The second pest deliberately enters from off-canvas and targets a remote zone.
const SECOND_POSITION_SLOTS: Position[] = [
  { x: 76, y: 30 },
  { x: 24, y: 70 },
  { x: 78, y: 70 },
  { x: 24, y: 28 },
];
const LOCAL_ACHIEVEMENT_KEY = "desinfection:achievement:debugger:v1";

export function ToxicCockroach() {
  const { dbUser } = useAppContext();
  const [visible, setVisible] = useState(false);
  const [position, setPosition] = useState<Position>(POSITION_SLOTS[0]);
  const [phase, setPhase] = useState<Phase>("idle");
  const [squashCount, setSquashCount] = useState(0);
  const [notice, setNotice] = useState<AchievementNotice | null>(null);
  const [trailMarks, setTrailMarks] = useState<TrailMark[]>([]);
  const [permanentStains, setPermanentStains] = useState<PermanentStain[]>([]);

  const phaseRef = useRef<Phase>("idle");
  const squashCountRef = useRef(0);
  const lastFocusIndexRef = useRef(-1);
  const lastRoachPositionRef = useRef<DocumentPoint | null>(null);
  const firstSquashPositionRef = useRef<Position | null>(null);
  const squashDocumentPointRef = useRef<DocumentPoint | null>(null);
  const permanentStainIdRef = useRef(0);
  const trailIdRef = useRef(0);
  const trailTimersRef = useRef<number[]>([]);
  const localAchievementRef = useRef(false);
  const squashTimerRef = useRef<number | null>(null);
  const entryTimerRef = useRef<number | null>(null);
  const noticeTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const hero = document.querySelector<HTMLElement>(".toxic-hero");
    const focusTargets = FOCUS_SELECTORS
      .map((selector) => document.querySelector<HTMLElement>(selector))
      .filter((target): target is HTMLElement => target !== null);

    if (!hero) return;

    let frame = 0;
    const updatePosition = () => {
      if (frame) return;
      frame = window.requestAnimationFrame(() => {
        frame = 0;
        const pastHero = hero.getBoundingClientRect().bottom <= 84;
        setVisible((current) => current === pastHero ? current : pastHero);

        if (!pastHero) {
          lastFocusIndexRef.current = -1;
          lastRoachPositionRef.current = null;
          return;
        }

        const focusY = window.innerHeight * 0.52;
        let focusIndex = -1;
        let nearestDistance = Number.POSITIVE_INFINITY;

        focusTargets.forEach((target, index) => {
          const rect = target.getBoundingClientRect();
          if (rect.top <= focusY && rect.bottom >= focusY) {
            focusIndex = index;
            nearestDistance = -1;
            return;
          }
          if (nearestDistance !== -1) {
            const distance = Math.min(Math.abs(rect.top - focusY), Math.abs(rect.bottom - focusY));
            if (distance < nearestDistance) {
              nearestDistance = distance;
              focusIndex = index;
            }
          }
        });

        if (focusIndex < 0) focusIndex = 0;
        if (focusIndex !== lastFocusIndexRef.current) {
          lastFocusIndexRef.current = focusIndex;
          const nextPosition = POSITION_SLOTS[focusIndex % POSITION_SLOTS.length];
          const nextDocumentPosition: DocumentPoint = {
            x: window.innerWidth * nextPosition.x / 100,
            y: window.scrollY + window.innerHeight * nextPosition.y / 100,
          };
          const previousPosition = lastRoachPositionRef.current;

          // These stains belong to the document, not the moving viewport sprite.
          if (
            previousPosition &&
            phaseRef.current !== "squashing" &&
            phaseRef.current !== "complete" &&
            (previousPosition.x !== nextDocumentPosition.x || previousPosition.y !== nextDocumentPosition.y)
          ) {
            const sizes = [28, 22, 31, 24, 29];
            const marks = Array.from({ length: 5 }, (_, index) => {
              const t = (index + 1) / 6;
              const jitter = (((focusIndex * 11 + index * 7) % 7) - 3) * 3.2;
              return {
                id: ++trailIdRef.current,
                x: previousPosition.x + (nextDocumentPosition.x - previousPosition.x) * t + jitter,
                y: previousPosition.y + (nextDocumentPosition.y - previousPosition.y) * t - jitter * 0.42,
                size: sizes[index],
                rotation: (focusIndex * 23 + index * 41) % 360,
                variant: index % 3,
              };
            });
            const markIds = new Set(marks.map((mark) => mark.id));
            setTrailMarks((current) => [...current, ...marks].slice(-25));
            const timer = window.setTimeout(() => {
              setTrailMarks((current) => current.filter((mark) => !markIds.has(mark.id)));
            }, 7600);
            trailTimersRef.current.push(timer);
          }

          lastRoachPositionRef.current = nextDocumentPosition;
          setPosition(nextPosition);
        }
      });
    };

    updatePosition();
    window.addEventListener("scroll", updatePosition, { passive: true });
    window.addEventListener("resize", updatePosition);

    return () => {
      window.removeEventListener("scroll", updatePosition);
      window.removeEventListener("resize", updatePosition);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, []);

  useEffect(() => {
    try {
      localAchievementRef.current = window.localStorage.getItem(LOCAL_ACHIEVEMENT_KEY) !== null;
    } catch {
      localAchievementRef.current = false;
    }
  }, []);

  useEffect(() => () => {
    if (squashTimerRef.current !== null) window.clearTimeout(squashTimerRef.current);
    if (entryTimerRef.current !== null) window.clearTimeout(entryTimerRef.current);
    if (noticeTimerRef.current !== null) window.clearTimeout(noticeTimerRef.current);
    trailTimersRef.current.forEach((timer) => window.clearTimeout(timer));
  }, []);

  const showNotice = (nextNotice: AchievementNotice) => {
    setNotice(nextNotice);
    if (noticeTimerRef.current !== null) window.clearTimeout(noticeTimerRef.current);
    noticeTimerRef.current = window.setTimeout(() => setNotice(null), 6800);
  };

  const awardDebugger = async () => {
    if (dbUser?.user_id) {
      try {
        const result = await checkAndUnlockFeatureAchievement(
          dbUser.user_id,
          "desinfection_debugger",
          true
        );
        if (result.success) {
          const newlyUnlocked = result.newAchievements?.some(
            (achievement) => achievement.id === "desinfection_debugger"
          );
          showNotice({
            eyebrow: newlyUnlocked ? "ACHIEVEMENT UNLOCKED" : "ALREADY IN YOUR PROFILE",
            description: newlyUnlocked
              ? "Две цели устранены. Награда записана в ваш профиль."
              : "Debugger уже есть в вашей коллекции. Повторно награду не начисляем.",
            kind: newlyUnlocked ? "new" : "already",
          });
          return;
        }
      } catch {
        // A playful bonus must never interrupt the landing or its core actions.
      }
    }

    const wasAlreadyEarned = localAchievementRef.current;
    try {
      window.localStorage.setItem(LOCAL_ACHIEVEMENT_KEY, new Date().toISOString());
      localAchievementRef.current = true;
    } catch {
      // The visual reward still works when browser storage is unavailable.
    }
    showNotice({
      eyebrow: wasAlreadyEarned ? "ALREADY IN THIS BROWSER" : "BROWSER ACHIEVEMENT",
      description: wasAlreadyEarned
        ? "Debugger уже сохранён в этом браузере."
        : "Две цели устранены. Debugger сохранён в этом браузере.",
      kind: wasAlreadyEarned ? "already" : "local",
    });
  };

  const finishSquash = () => {
    if (phaseRef.current !== "squashing") return;
    if (squashTimerRef.current !== null) {
      window.clearTimeout(squashTimerRef.current);
      squashTimerRef.current = null;
    }

    const stainPoint = squashDocumentPointRef.current;
    if (stainPoint) {
      setPermanentStains((current) => [
        ...current,
        {
          ...stainPoint,
          id: ++permanentStainIdRef.current,
          rotation: (permanentStainIdRef.current * 29) % 18 - 9,
        },
      ]);
    }

    const nextCount = squashCountRef.current + 1;
    squashCountRef.current = nextCount;
    setSquashCount(nextCount);

    if (nextCount === 1) {
      // Leave the first toxic mark behind. The next bug does not respawn here.
      phaseRef.current = "second-wait";
      setPhase("second-wait");
      if (entryTimerRef.current !== null) window.clearTimeout(entryTimerRef.current);
      entryTimerRef.current = window.setTimeout(() => {
        if (phaseRef.current !== "second-wait") return;

        const first = firstSquashPositionRef.current ?? position;
        const second = SECOND_POSITION_SLOTS.reduce((best, candidate) => {
          const distance = Math.hypot(candidate.x - first.x, candidate.y - first.y);
          const bestDistance = Math.hypot(best.x - first.x, best.y - first.y);
          return distance > bestDistance ? candidate : best;
        }, SECOND_POSITION_SLOTS[0]);

        setPosition(second);
        phaseRef.current = "second-entering";
        setPhase("second-entering");

        // The run-in animation normally ends this phase. Keep a fallback for
        // reduced-motion settings or browsers that suppress animation events.
        const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        if (entryTimerRef.current !== null) window.clearTimeout(entryTimerRef.current);
        entryTimerRef.current = window.setTimeout(() => {
          if (phaseRef.current === "second-entering") {
            phaseRef.current = "idle";
            setPhase("idle");
          }
        }, reducedMotion ? 0 : 1450);
      }, 2200);
      return;
    }

    phaseRef.current = "complete";
    setPhase("complete");
    void awardDebugger();
  };

  const handleSquashAnimationEnd = (event: AnimationEvent<HTMLSpanElement>) => {
    if (event.animationName === "toxic-roach-splat") finishSquash();
  };

  const handleSecondEntryAnimationEnd = (event: AnimationEvent<HTMLDivElement>) => {
    if (event.target !== event.currentTarget || event.animationName !== "toxic-roach-run-in") return;
    if (entryTimerRef.current !== null) {
      window.clearTimeout(entryTimerRef.current);
      entryTimerRef.current = null;
    }
    if (phaseRef.current === "second-entering") {
      phaseRef.current = "idle";
      setPhase("idle");
    }
  };

  const handleSquash = () => {
    if (phaseRef.current !== "idle") return;

    const documentPoint = {
      x: window.innerWidth * position.x / 100,
      y: window.scrollY + window.innerHeight * position.y / 100,
    };
    squashDocumentPointRef.current = documentPoint;
    if (squashCountRef.current === 0) {
      firstSquashPositionRef.current = { ...position };
    }

    phaseRef.current = "squashing";
    setPhase("squashing");
    if (squashTimerRef.current !== null) window.clearTimeout(squashTimerRef.current);

    // animationend finishes the hit; watchdog covers suppressed CSS events.
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    squashTimerRef.current = window.setTimeout(finishSquash, reducedMotion ? 0 : 900);
  };

  const actorStyle = {
    left: position.x + "%",
    top: position.y + "%",
  } as CSSProperties;

  return (
    <>
      {trailMarks.length > 0 || permanentStains.length > 0 ? (
        <div className="toxic-roach-trail" aria-hidden="true">
          {permanentStains.map((stain) => (
            <span
              key={stain.id}
              className="toxic-roach-impact-stain"
              style={{
                left: stain.x + "px",
                top: stain.y + "px",
                "--stain-rotation": stain.rotation + "deg",
              } as CSSProperties}
            >
              <svg viewBox="0 0 120 78" focusable="false">
                <path d="M8 43c-7-9 2-21 15-19 2-14 20-20 29-9 9-15 30-11 33 3 16-1 24 13 16 24 10 12-1 26-15 25-10 13-28 11-34 1-14 10-29 1-28-11-11 1-20-5-16-14Z" fill="#080b04" stroke="#9bbd00" strokeWidth="3"/>
                <path d="M20 43c-2-8 7-13 15-9 2-10 16-13 22-5 7-8 20-5 22 5 12-1 17 9 10 16-7 9-19 8-26 1-11 8-24 3-24-5-8 4-17 3-19-3Z" fill="#526600"/>
                <path d="M31 42c7-8 15-9 23-4 7-7 17-7 24-1M28 51c14 4 34 4 49-1" fill="none" stroke="#d8ff00" strokeWidth="3.5" strokeLinecap="round" opacity=".82"/>
                <path d="m17 29-7-8m88 8 9-7M28 63l-5 8m60-8 5 9" fill="none" stroke="#9dbb00" strokeWidth="4" strokeLinecap="round"/>
                <circle cx="56" cy="38" r="3" fill="#e6ff73"/><circle cx="71" cy="48" r="2.2" fill="#e6ff73"/>
              </svg>
            </span>
          ))}
          {trailMarks.map((mark) => (
            <span
              key={mark.id}
              className={"toxic-roach-poop toxic-roach-poop--" + mark.variant}
              style={{
                left: mark.x + "px",
                top: mark.y + "px",
                width: mark.size + "px",
                "--poop-rotation": mark.rotation + "deg",
              } as CSSProperties}
            >
{mark.variant === 0 ? (
                <svg viewBox="0 0 72 54" focusable="false">
                  <path d="M8 35C3 29 7 20 16 19c-1-9 9-16 18-10 7-9 22-4 22 7 9 1 13 10 7 17 2 8-5 14-13 13H20C10 46 5 42 8 35Z" fill="#28150d" stroke="#160b07" strokeWidth="2.3"/>
                  <path d="M13 34c-2-7 3-11 10-11-1-8 9-11 14-5 5-7 16-3 15 5 7 2 9 8 4 13H19c-4 0-7-1-6-2Z" fill="#70401f"/>
                  <path d="M23 33c-2-7 3-10 9-8 0-5 8-7 11-2 5-2 10 2 8 7 4 3 2 7-3 8H30c-5 0-8-2-7-5Z" fill="#a56837"/>
                  <path d="M27 27c5-4 11-4 15-1M24 36c8 3 17 2 23-1" fill="none" stroke="#d19a60" strokeWidth="2" strokeLinecap="round" opacity=".72"/>
                  <circle cx="8" cy="12" r="2.8" fill="#754326"/><circle cx="61" cy="12" r="2" fill="#754326"/><circle cx="67" cy="38" r="2.5" fill="#754326"/>
                </svg>
              ) : mark.variant === 1 ? (
                <svg viewBox="0 0 72 54" focusable="false">
                  <path d="m8 32 6-8-2-8 11 2 7-10 8 8 11-3 3 11 12 5-8 8-2 10-13-3-10 6-5-9-14 1Z" fill="#29140c" stroke="#140a06" strokeWidth="2.4" strokeLinejoin="round"/>
                  <path d="M16 31c2-8 11-12 18-7 4-8 17-6 18 2 8 1 10 8 4 12H22c-6 0-9-3-6-7Z" fill="#70401f"/>
                  <path d="M27 31c0-6 8-9 12-4 5-4 12 0 11 6H29c-2 0-3-1-2-2Z" fill="#b17842"/>
                  <path d="m17 12-5-5m46 7 6-5m-3 35 7 3M12 43l-6 5" stroke="#87512c" strokeWidth="3" strokeLinecap="round"/>
                  <path d="M30 27c4-3 8-3 11-1" fill="none" stroke="#dfaa70" strokeWidth="1.8" strokeLinecap="round"/>
                </svg>
              ) : (
                <svg viewBox="0 0 72 54" focusable="false">
                  <path d="M12 37c-5-6-1-14 7-15 0-8 9-12 15-6 5-6 16-3 17 4 9-1 15 8 9 15-1 7-8 11-16 9l-22 2c-8 0-13-3-10-9Z" fill="#251209" stroke="#130905" strokeWidth="2.4"/>
                  <path d="M18 34c-1-7 5-10 11-8-1-6 7-9 11-4 6-3 12 2 10 8 7 3 4 9-3 10H24c-5 0-7-2-6-6Z" fill="#80502c"/>
                  <path d="M28 35c0-5 6-8 10-4 5-3 10 1 8 6H30Z" fill="#bc8049"/>
                  <path d="M23 29c4-3 7-3 10-1m9 8 7-2" fill="none" stroke="#e1ae72" strokeWidth="2" strokeLinecap="round" opacity=".72"/>
                  <circle cx="8" cy="20" r="2.2" fill="#754326"/><circle cx="64" cy="37" r="2.4" fill="#754326"/>
                </svg>
              )}
            </span>
          ))}
        </div>
      ) : null}

      {visible && phase !== "complete" && phase !== "second-wait" ? (
        <div
          className={"toxic-roach-anchor is-visible" + (phase === "second-entering" ? " is-second-entering" : "") + (squashCount > 0 ? " has-been-entering" : "")}
          style={actorStyle}
          onAnimationEnd={handleSecondEntryAnimationEnd}
        >
          <button
            key={squashCount}
            type="button"
            className="toxic-roach-button"
            data-phase={phase}
            onClick={handleSquash}
            disabled={phase !== "idle"}
            aria-label={squashCount === 0 ? "Прихлопнуть первого таракана" : "Прихлопнуть второго таракана"}
            title="Поймать таракана"
          >
            <span className="toxic-roach__sprite" aria-hidden="true" onAnimationEnd={handleSquashAnimationEnd}>
              <svg viewBox="0 0 240 150" role="presentation">
                <defs>
                  <linearGradient id="toxic-roach-shell" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0" stopColor="#b87536" />
                    <stop offset=".38" stopColor="#67371e" />
                    <stop offset=".75" stopColor="#2a1a13" />
                    <stop offset="1" stopColor="#0e0c09" />
                  </linearGradient>
                  <linearGradient id="toxic-roach-wing" x1="0" y1="0" x2="0.9" y2="1">
                    <stop offset="0" stopColor="#d18b45" />
                    <stop offset=".3" stopColor="#80502b" />
                    <stop offset="1" stopColor="#21150f" />
                  </linearGradient>
                  <linearGradient id="toxic-roach-shield" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0" stopColor="#dca05a" />
                    <stop offset=".45" stopColor="#704324" />
                    <stop offset="1" stopColor="#21140e" />
                  </linearGradient>
                </defs>

                <g fill="none" stroke="#21140f" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M76 79 51 94 32 119 16 125" />
                  <path d="M91 93 72 111 61 133 45 138" />
                  <path d="M126 99 133 119 151 137 169 138" />
                  <path d="M144 81 164 96 178 118 195 124" />
                  <path d="M91 66 70 48 49 43 37 30" />
                  <path d="M132 62 150 43 171 39 184 26" />
                </g>
                <g fill="none" stroke="#a66a39" strokeWidth="2.2" strokeLinecap="round" opacity=".9">
                  <path d="M76 79 51 94 32 119 16 125" />
                  <path d="M91 93 72 111 61 133 45 138" />
                  <path d="M126 99 133 119 151 137 169 138" />
                  <path d="M144 81 164 96 178 118 195 124" />
                </g>
                <path d="M177 73 C198 48 212 25 229 10" fill="none" stroke="#4b2b1a" strokeWidth="3" strokeLinecap="round" />
                <path d="M181 84 C205 81 221 91 236 110" fill="none" stroke="#4b2b1a" strokeWidth="3" strokeLinecap="round" />
                <path d="M178 72 C198 46 213 25 229 10" fill="none" stroke="#c18b53" strokeWidth="1" strokeLinecap="round" opacity=".75" />
                <path d="M181 84 C205 81 221 91 236 110" fill="none" stroke="#c18b53" strokeWidth="1" strokeLinecap="round" opacity=".75" />

                <ellipse cx="111" cy="80" rx="73" ry="38" fill="url(#toxic-roach-shell)" stroke="#120d09" strokeWidth="3" />
                <path d="M47 80 C57 43 106 38 149 49 C178 57 186 79 172 104 C137 130 80 121 47 80Z" fill="url(#toxic-roach-wing)" stroke="#2b190f" strokeWidth="2.5" />
                <path d="M111 47 C117 66 119 91 111 118" fill="none" stroke="#e1ad6c" strokeWidth="2.4" opacity=".5" />
                <path d="M63 67 C82 55 112 54 141 62" fill="none" stroke="#f3c17d" strokeWidth="2" opacity=".43" />
                <g fill="none" stroke="#c38a50" strokeWidth="2" opacity=".65">
                  <path d="M58 70 64 97" />
                  <path d="M75 57 82 112" />
                  <path d="M94 47 99 117" />
                  <path d="M127 47 128 113" />
                  <path d="M147 54 145 105" />
                  <path d="M163 66 157 94" />
                </g>
                <path d="M151 54 C165 43 186 45 196 58 C203 70 193 87 176 91 C162 88 150 73 151 54Z" fill="url(#toxic-roach-shield)" stroke="#28170e" strokeWidth="3" />
                <path d="M167 54 C177 49 188 53 192 61" fill="none" stroke="#efc17d" strokeWidth="2" opacity=".56" />
                <ellipse cx="201" cy="76" rx="16" ry="13" fill="#321c12" stroke="#170e09" strokeWidth="3" />
                <ellipse cx="208" cy="71" rx="4.5" ry="4" fill="#d8ff00" />
                <circle cx="209" cy="70" r="1.7" fill="#182000" />
                <circle cx="196" cy="82" r="2.6" fill="#bc8050" />
                <path d="M35 30 27 22 M184 26 190 17" stroke="#c18b53" strokeWidth="2" strokeLinecap="round" />
                <path d="M16 125 7 129 M45 138 36 143 M169 138 181 143 M195 124 207 127" stroke="#2a1a13" strokeWidth="5" strokeLinecap="round" />
              </svg>
            </span>
            {phase === "second-entering" && <span className="toxic-roach__hint">ROUND 2 · HERE I COME</span>}
          </button>
        </div>
      ) : null}

      {notice ? (
        <div className={"toxic-achievement-toast is-" + notice.kind} role="status" aria-live="polite">
          <span className="toxic-achievement-toast__mark" aria-hidden="true">★</span>
          <div>
            <p className="toxic-achievement-toast__eyebrow">{notice.eyebrow}</p>
            <h2>Debugger</h2>
            <p className="toxic-achievement-toast__description">{notice.description}</p>
          </div>
          <span className="toxic-achievement-toast__close" aria-hidden="true">✓</span>
        </div>
      ) : null}
    </>
  );
}
