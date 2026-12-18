"use client";

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
} from "react";
import Confetti from "react-confetti";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { z } from "zod";
import { MAX_DRAW_CARDS, measureStage, type Winner } from "./packing";
import s from "./stage.module.css";

const resultSchema = z.object({
  sessionId: z.string(),
  drawId: z.string(),
  prize: z.object({ name: z.string() }),
  winners: z.array(z.object({ contestantId: z.string(), name: z.string() })),
});
type Result = z.infer<typeof resultSchema>;
const poolSchema = z.object({
  sessionId: z.string(),
  contestants: z.array(z.object({ id: z.string(), name: z.string() })),
});
type Participant = z.infer<typeof poolSchema>["contestants"][number];
type Sequence = { end: number; animate: boolean };
const empty: Winner[] = [];
const burstDuration = 1800;
// Milliseconds per shuffle, independent of the announcement countdown.
const SHUFFLE_INTERVAL_MS = 150;
function treatment(count: number) {
  return count === 1 ? "grand" : "kinetic";
}

function Star() {
  return (
    <div className={s.star} aria-hidden="true">
      <svg viewBox="0 0 100 100">
        <path
          fill="#b88b43"
          d="M19 19 50 40 81 19 60 50 81 81 50 60 19 81 40 50Z"
        />
        <path
          fill="#ffd681"
          d="M50 0 57 42 92 50 57 57 50 100 43 57 8 50 43 42Z"
        />
        <path fill="#fff8e8" d="m50 29 4 17 16 4-16 4-4 17-4-17-16-4 16-4Z" />
      </svg>
    </div>
  );
}

export default function DrawStage({
  sessionId,
  drawId,
  timing,
}: {
  sessionId: string;
  drawId: string;
  timing: "standard" | "quick" | "instant";
}) {
  const [result, setResult] = useState<Result | null>(null);
  const [pool, setPool] = useState<Participant[] | null>(null);
  const [message, setMessage] = useState("Menunggu hasil");
  const [sequence, setSequence] = useState<Sequence | null>(null);
  const storageKey = `christmas-reveal/${sessionId}/${drawId}${timing === "standard" ? "" : `/${timing}`}`;
  const durationMs = timing === "instant" ? 0 :
    result?.winners.length === 1 && timing === "standard" ? 10000 : 3000;

  useEffect(() => {
    const controller = new AbortController();
    let retry: ReturnType<typeof setTimeout>;
    async function loadParticipants() {
      try {
        const response = await fetch(
          `/api/sessions/${encodeURIComponent(sessionId)}/contestants?eligible=true`,
          { cache: "no-store", signal: controller.signal },
        );
        if (!response.ok) return;
        const data = poolSchema.parse(await response.json());
        if (controller.signal.aborted || data.sessionId !== sessionId) return;
        const deck = data.contestants;
        for (let i = deck.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [deck[i], deck[j]] = [deck[j], deck[i]];
        }
        setPool(deck);
      } catch {
        // A missing preview must never delay the authorized result.
      }
    }
    async function load() {
      try {
        const response = await fetch(
          `/api/sessions/${encodeURIComponent(sessionId)}/draws/${encodeURIComponent(drawId)}`,
          { cache: "no-store", signal: controller.signal },
        );
        if (!response.ok) throw new Error();
        const data = resultSchema.parse(await response.json());
        if (controller.signal.aborted) return;
        if (data.sessionId !== sessionId || data.drawId !== drawId)
          throw new Error();
        setResult(data);
        setMessage("Menunggu hasil");
        if (!data.winners.length) {
          retry = setTimeout(load, 2500);
          return;
        }
        const reload =
          (
            performance.getEntriesByType(
              "navigation",
            )[0] as PerformanceNavigationTiming
          )?.type === "reload";
        // Only restore a presentation that was explicitly started in this tab.
        try {
          if (reload) {
            const end = Number(sessionStorage.getItem(storageKey));
            if (end > 0) setSequence({ end, animate: end > Date.now() });
          } else {
            sessionStorage.removeItem(storageKey);
          }
        } catch {
          /* Storage is optional on restricted projection browsers. */
        }
      } catch {
        if (!controller.signal.aborted) setMessage("Hasil belum tersedia");
      }
    }
    if (timing !== "instant") void loadParticipants();
    void load();
    return () => {
      controller.abort();
      clearTimeout(retry);
    };
  }, [sessionId, drawId, storageKey, timing]);

  const start = useCallback(() => {
    if (!result?.winners.length) return;
    const end = Date.now() + durationMs;
    try {
      sessionStorage.setItem(storageKey, String(end));
    } catch {
      /* optional */
    }
    setSequence({ end, animate: true });
  }, [result, storageKey, durationMs]);
  return (
    <Presentation
      key={sequence?.end ?? "waiting"}
      result={result}
      pool={pool}
      sequence={sequence}
      durationMs={durationMs}
      message={message}
      start={start}
    />
  );
}

function Presentation({
  durationMs,
  result,
  pool,
  sequence,
  message,
  start,
}: {
  result: Result | null;
  durationMs: number;
  pool: Participant[] | null;
  sequence: Sequence | null;
  message: string;
  start: () => void;
}) {
  const stage = useRef<HTMLElement>(null);
  const probe = useRef<HTMLDivElement>(null);
  const [layout, setLayout] = useState<ReturnType<typeof measureStage>>();
  const [now, setNow] = useState(Date.now);
  const [anchor, setAnchor] = useState({ index: 0, part: 0 });
  const [turn, setTurn] = useState<1 | -1 | 0>(0);
  const [auto, setAuto] = useState(true);
  const [visible, setVisible] = useState(true);
  const reduced = useReducedMotion();
  const count = result?.winners.length ?? 0;
  const mode = treatment(count);
  const remaining = sequence ? Math.min(durationMs, sequence.end - now) : Infinity;
  const revealed = remaining <= 0;
  const celebrating =
    !!sequence?.animate && revealed && remaining > -burstDuration;
  const winners = revealed && result ? result.winners : empty;
  const prize = result ? `Pemenang ${result.prize.name}` : "";
  const seconds = Math.ceil(remaining / 1000);
  const counting = !!sequence && !revealed;
  const ready = !sequence && count > 0;
  const shuffleInterval = reduced
    ? Math.max(1000, SHUFFLE_INTERVAL_MS)
    : SHUFFLE_INTERVAL_MS;
  const tension = counting ? 1 - Math.min(1, remaining / durationMs) : 0;
  useEffect(() => {
    if (!sequence?.animate) return;
    let timer: ReturnType<typeof setTimeout>;
    function tick() {
      const time = Date.now();
      setNow(time);
      const left = end - time;
      if (left > 0) {
        const elapsed = Math.max(0, durationMs - left);
        const untilShuffle = shuffleInterval - (elapsed % shuffleInterval);
        timer = setTimeout(tick, Math.min(untilShuffle, left % 1000 || 1000));
      } else if (left > -burstDuration)
        timer = setTimeout(tick, left + burstDuration);
    }
    const end = sequence.end;
    timer = setTimeout(tick, 0);
    return () => clearTimeout(timer);
  }, [sequence, durationMs, shuffleInterval]);

  useLayoutEffect(() => {
    const element = stage.current!;
    const ruler = probe.current!;
    let active = true;
    function update() {
      if (!active || !element.clientWidth || !element.clientHeight) return;
      setLayout(
        measureStage(
          ruler,
          element.clientWidth,
          element.clientHeight,
          prize,
          winners,
        ),
      );
    }
    const observer = new ResizeObserver(update);
    void document.fonts.ready.then(() => {
      if (active) {
        update();
        observer.observe(element);
      }
    });
    return () => {
      active = false;
      observer.disconnect();
    };
  }, [prize, winners]);

  const frames = layout?.frames;
  const page = Math.max(
    0,
    frames?.findIndex((f) =>
      f.rows.some(
        (r) =>
          r.index === anchor.index &&
          r.part === Math.min(anchor.part, r.parts - 1),
      ),
    ) ?? 0,
  );
  const frame = frames?.[page];
  const move = useCallback(
    (direction: 1 | -1) => {
      if (!turn && frames?.[page + direction]) setTurn(direction);
    },
    [frames, page, turn],
  );
  useEffect(() => {
    if (!turn) return;
    const timer = setTimeout(() => {
      const first = frames?.[page + turn]?.rows[0];
      if (first) setAnchor({ index: first.index, part: first.part });
      setTurn(0);
    }, 185);
    return () => clearTimeout(timer);
  }, [frames, page, turn]);
  useEffect(() => {
    const visibility = () => setVisible(!document.hidden);
    document.addEventListener("visibilitychange", visibility);
    visibility();
    return () => document.removeEventListener("visibilitychange", visibility);
  }, []);
  useEffect(() => {
    if (!auto || !visible || !frame || !frames?.[page + 1]) return;
    const timer = setTimeout(() => move(1), 8650 + frame.extraLines * 2000);
    return () => clearTimeout(timer);
  }, [auto, visible, frame, frames, page, move]);
  useEffect(() => {
    function keydown(e: KeyboardEvent) {
      if (
        (!frame && !ready) ||
        e.defaultPrevented ||
        e.repeat ||
        e.altKey ||
        e.ctrlKey ||
        e.metaKey ||
        e.shiftKey ||
        (e.target instanceof HTMLElement &&
          (e.target.isContentEditable ||
            e.target.closest("input,select,textarea,button,a")))
      )
        return;
      if (ready) {
        if (e.key !== " ") return;
        e.preventDefault();
        start();
        return;
      }
      switch (e.key.toLowerCase()) {
        case "arrowright":
          move(1);
          break;
        case "arrowleft":
          move(-1);
          break;
        case " ":
          setAuto((value) => !value);
          break;
        case "r":
          start();
          break;
        default:
          return;
      }
      e.preventDefault();
    }
    window.addEventListener("keydown", keydown);
    return () => window.removeEventListener("keydown", keydown);
  }, [frame, move, ready, start]);

  const holding = !!frame && !!layout;
  // The saved result records this round's quantity. Eligible names exclude its winners.
  const lanes = Math.min(count, MAX_DRAW_CARDS);
  const deckSize = Math.max(lanes, pool?.length ?? 0);
  const shuffling = counting && lanes > 0;
  const step = deckSize === lanes ? 1 : lanes;
  const offset =
    Math.floor(Math.max(0, durationMs - remaining) / shuffleInterval) * step;
  const heading = holding || shuffling ? layout?.header : layout?.intro;
  const first = frame?.rows[0];
  return (
    <main
      ref={stage}
      lang="id"
      className={s.stage}
      data-mode={mode}
      data-hold={holding}
      data-static={sequence?.animate === false || durationMs === 0}
      data-counting={counting}
      data-shuffling={shuffling}
      data-burst={celebrating && page === 0}
      style={
        {
          "--pulse": `${1.8 - tension * 1.2}s`,
          "--charge": tension,
        } as CSSProperties
      }
    >
      <div className={s.sky} aria-hidden="true" />
      <div className={s.corner} aria-hidden="true" />
      <div className={`${s.corner} ${s.opposite}`} aria-hidden="true" />
      <Star />
      <div className={s.rays} aria-hidden="true" />
      <div className={s.ribbons} aria-hidden="true" />
      <h1 className={s.prize} style={{ fontSize: heading?.size }}>
        {heading?.title}
      </h1>
      {!sequence && (
        <p className={s.quantity} role="status">
          {ready ? `${count} pemenang` : message}
        </p>
      )}
      {shuffling && layout && (
        <section
          className={s.shuffle}
          aria-label="Peserta undian"
          style={{ top: layout.top }}
        >
          <span className={s.shuffleLabel}>Peserta undian</span>
          <div className={s.lanes} aria-live="off">
            {Array.from({ length: lanes }, (_, lane) => {
              const index = (offset + lane) % deckSize;
              const participant = pool?.[index];
              return (
                <div key={lane} className={s.lane}>
                  <AnimatePresence mode="wait" initial={false}>
                    <CardName
                      key={participant?.id ?? "empty"}
                      name={participant?.name ?? "✦"}
                      rolling
                    />
                  </AnimatePresence>
                </div>
              );
            })}
          </div>
        </section>
      )}
      {counting && (
        <div className={s.clock} role="timer">
          <span>Pengumuman dalam </span>
          <b key={seconds}>{seconds}</b>
          <span>s</span>
          <div className={s.track} aria-hidden="true" />
        </div>
      )}
      {holding && (
        <div className={s.result} aria-live="polite" aria-atomic="true">
          <div
            key={`${first?.index}/${first?.part}`}
            className={s.rows}
            data-exiting={!!turn}
            data-wrapped={frame.extraLines > 0}
            style={{
              top: layout.top,
              height:
                frame.rows.length === 1 &&
                frame.rows[0].height > layout.available
                  ? layout.extended
                  : layout.available,
              fontSize: layout.nameSize,
              gap: layout.gap,
            }}
          >
            {frame.rows.map((r, i) => (
              <motion.p
                key={r.index}
                data-winner-id={winners[r.index].contestantId}
                initial={
                  reduced || ((!sequence?.animate || durationMs === 0) && page === 0)
                    ? false
                    : { opacity: 0, y: 16, scale: 0.94 }
                }
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{
                  duration: reduced ? 0 : 0.36,
                  delay: !reduced && celebrating ? i * 0.06 : 0,
                }}
              >
                {frame.extraLines ? r.text : <CardName name={r.text} />}
              </motion.p>
            ))}
          </div>
          {first && first.parts > 1 && (
            <p className={s.footer}>
              BAGIAN {first.part + 1}/{first.parts}
            </p>
          )}
        </div>
      )}
      {holding && celebrating && page === 0 && !reduced && (
        <div aria-hidden="true" className={s.confetti}>
          <Confetti
            width={layout.width}
            height={layout.height}
            numberOfPieces={450}
            confettiSource={{ x: 0, y: -24, w: layout.width, h: 24 }}
            tweenDuration={350}
            initialVelocityY={-5}
            recycle={false}
            gravity={0.14}
            colors={["#E11D48", "#16A34A", "#FBBF24", "#FACC15", "#FFFFFF"]}
          />
        </div>
      )}
      <div className={s.probe} aria-hidden="true" ref={probe} />
    </main>
  );
}

function CardName({
  name,
  rolling = false,
}: {
  name: string;
  rolling?: boolean;
}) {
  const text = useRef<HTMLSpanElement>(null);
  const reduced = useReducedMotion();
  const spin = rolling && !reduced;
  const interval = SHUFFLE_INTERVAL_MS / 1000;
  useLayoutEffect(() => {
    const node = text.current!;
    const lane = node.parentElement!;
    function fit() {
      node.style.fontSize = "";
      let size = parseFloat(getComputedStyle(node).fontSize);
      while (node.offsetHeight > lane.clientHeight && size > 1) {
        size *= 0.85;
        node.style.fontSize = `${size}px`;
      }
    }
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(lane);
    return () => observer.disconnect();
  }, [name]);
  return (
    <motion.span
      ref={text}
      className={s.previewName}
      initial={spin ? { opacity: 0, y: 24, filter: "blur(5px)" } : false}
      animate={
        spin
          ? {
              opacity: 1,
              y: [24, -3, 1.5, 0],
              x: [0, 1, -1, 0],
              filter: "blur(0px)",
              transition: {
                duration: Math.min(0.18, interval * 0.45),
                times: [0, 0.5, 0.78, 1],
                ease: "easeOut",
                filter: { duration: Math.min(0.09, interval * 0.22) },
                opacity: { duration: Math.min(0.07, interval * 0.17) },
              },
            }
          : {
              opacity: 1,
              x: 0,
              y: 0,
              filter: "none",
              transition: { duration: 0 },
            }
      }
      exit={
        spin
          ? {
              opacity: 0,
              y: -24,
              filter: "blur(5px)",
              transition: {
                duration: Math.min(0.09, interval * 0.22),
                ease: "easeIn",
              },
            }
          : undefined
      }
    >
      {name}
    </motion.span>
  );
}
