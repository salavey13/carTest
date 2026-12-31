"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { useAppContext } from "@/contexts/AppContext";
import { checkAndUnlockFeatureAchievement } from "@/hooks/cyberFitnessSupabase";

type Phase = "idle" | "squashing" | "entering" | "complete";
type Position = { x: number; y: number };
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
const LOCAL_ACHIEVEMENT_KEY = "desinfection:achievement:debugger:v1";

export function ToxicCockroach() {
  const { dbUser } = useAppContext();
  const [visible, setVisible] = useState(false);
  const [position, setPosition] = useState<Position>(POSITION_SLOTS[0]);
  const [phase, setPhase] = useState<Phase>("idle");
  const [squashCount, setSquashCount] = useState(0);
  const [notice, setNotice] = useState<AchievementNotice | null>(null);
  const [trailMarks, setTrailMarks] = useState<TrailMark[]>([]);

  const phaseRef = useRef<Phase>("idle");
  const squashCountRef = useRef(0);
  const lastFocusIndexRef = useRef(-1);
  const lastRoachPositionRef = useRef<Position | null>(null);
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
          trailTimersRef.current.forEach((timer) => window.clearTimeout(timer));
          trailTimersRef.current = [];
          setTrailMarks([]);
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
          const previousPosition = lastRoachPositionRef.current;

          // Leave a tiny cartoon trail along the route between reading zones.
          // The marks are decorative and never intercept clicks or scrolling.
          if (
            previousPosition &&
            phaseRef.current !== "squashing" &&
            phaseRef.current !== "complete" &&
            (previousPosition.x !== nextPosition.x || previousPosition.y !== nextPosition.y)
          ) {
            const sizes = [17, 13, 20, 15, 18];
            const marks = Array.from({ length: 5 }, (_, index) => {
              const t = (index + 1) / 6;
              const jitter = ((focusIndex * 11 + index * 7) % 7) - 3;
              return {
                id: ++trailIdRef.current,
                x: previousPosition.x + (nextPosition.x - previousPosition.x) * t + jitter,
                y: previousPosition.y + (nextPosition.y - previousPosition.y) * t - jitter * 0.45,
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

          lastRoachPositionRef.current = nextPosition;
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

  const handleSquash = () => {
    if (phaseRef.current !== "idle") return;

    phaseRef.current = "squashing";
    setPhase("squashing");
    trailTimersRef.current.forEach((timer) => window.clearTimeout(timer));
    trailTimersRef.current = [];
    setTrailMarks([]);
    lastRoachPositionRef.current = position;

    if (squashTimerRef.current !== null) window.clearTimeout(squashTimerRef.current);
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    squashTimerRef.current = window.setTimeout(() => {
      const nextCount = squashCountRef.current + 1;
      squashCountRef.current = nextCount;
      setSquashCount(nextCount);

      if (nextCount === 1) {
        phaseRef.current = "entering";
        setPhase("entering");
        entryTimerRef.current = window.setTimeout(() => {
          if (phaseRef.current === "entering") {
            phaseRef.current = "idle";
            setPhase("idle");
          }
        }, reducedMotion ? 0 : 760);
        return;
      }

      phaseRef.current = "complete";
      setPhase("complete");
      void awardDebugger();
    }, reducedMotion ? 0 : 470);
  };

  const actorStyle = {
    left: position.x + "%",
    top: position.y + "%",
  } as CSSProperties;

  return (
    <>
      {visible && trailMarks.length > 0 ? (
        <div className="toxic-roach-trail" aria-hidden="true">
          {trailMarks.map((mark) => (
            <span
              key={mark.id}
              className={"toxic-roach-poop toxic-roach-poop--" + mark.variant}
              style={{
                left: mark.x + "%",
                top: mark.y + "%",
                width: mark.size + "px",
                "--poop-rotation": mark.rotation + "deg",
              } as CSSProperties}
            >
              <svg viewBox="0 0 54 42" focusable="false">
                <path d="M7 29c-4-4-2-10 4-12 0-7 7-11 13-7 4-8 17-7 19 2 7 1 9 7 6 12 4 5 1 11-6 12H15c-5 0-9-2-8-7Z" fill="#3f2114"/>
                <path d="M16 25c-2-5 3-9 7-6-1-6 7-9 10-4 5-4 11 1 8 6 5 2 5 8 0 9H19c-4 0-6-2-3-5Z" fill="#87502e"/>
                <path d="M24 27c-4-4-1-8 3-8 0-3 5-4 7-1 3 2 2 6-1 7 3 2 2 5-1 5h-6c-3 0-4-2-2-3Z" fill="#b27a4b"/>
                <circle cx="7" cy="11" r="2.2" fill="#704126"/>
                <circle cx="46" cy="7" r="1.8" fill="#704126"/>
                <circle cx="49" cy="31" r="2" fill="#704126"/>
              </svg>
            </span>
          ))}
        </div>
      ) : null}

      {visible && phase !== "complete" ? (
        <div
          className={"toxic-roach-anchor is-visible" + (phase === "entering" ? " is-entering" : "") + (squashCount > 0 ? " has-been-entering" : "")}
          style={actorStyle}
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
            <span className="toxic-roach__sprite" aria-hidden="true">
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

                <ellipse cx="117" cy="126" rx="83" ry="9" fill="#000" opacity=".42" />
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
            <span className="toxic-roach__hint">
              {phase === "entering" ? "ROUND 2 · READY?" : "TAP TO DEBUG"}
            </span>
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
