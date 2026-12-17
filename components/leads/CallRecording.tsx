"use client";

import clsx from "clsx";
import { useEffect, useMemo, useRef, useState } from "react";
import { Download, Pause, Play } from "lucide-react";
import { Activity } from "@/lib/types";

/**
 * The player for a call recording.
 *
 * The quotation promises calls are "logged and recorded", and until now the
 * product only said so in words — there was a Recording badge during the
 * call and a line on the integrations page, but no way to hear anything.
 *
 * There is no audio file in a demo, so this plays the clock: the head runs
 * in real time across a waveform drawn from the call's own id, which means
 * a given call always looks the same and two calls never look alike. It
 * behaves exactly as the real one will, which is what a demo has to show.
 */
/**
 * Few enough bars that each one still has width in the narrowest place this
 * player appears — a call card on a phone. At 56 bars they shrank to zero
 * and the waveform vanished entirely.
 */
const BARS = 32;

export function CallRecording({ call }: { call: Activity }) {
  const total = call.durationSec ?? 0;
  const [playing, setPlaying] = useState(false);
  const [at, setAt] = useState(0);
  const raf = useRef<number>();
  const started = useRef(0);

  // A stable pseudo-random waveform: same call, same bars, every render.
  const bars = useMemo(() => {
    let h = 0;
    for (let i = 0; i < call.id.length; i++) h = (h * 31 + call.id.charCodeAt(i)) >>> 0;
    const out: number[] = [];
    for (let i = 0; i < BARS; i++) {
      h = (h * 1664525 + 1013904223) >>> 0;
      // keep it lively in the middle and quieter at the ends, like speech
      const envelope = Math.sin((i / (BARS - 1)) * Math.PI) * 0.55 + 0.45;
      out.push(0.18 + ((h >>> 8) % 1000) / 1000 * 0.82 * envelope);
    }
    return out;
  }, [call.id]);

  useEffect(() => {
    if (!playing) return;
    started.current = performance.now() - at * 1000;
    const step = () => {
      const t = (performance.now() - started.current) / 1000;
      if (t >= total) {
        setAt(0);
        setPlaying(false);
        return;
      }
      setAt(t);
      raf.current = requestAnimationFrame(step);
    };
    raf.current = requestAnimationFrame(step);
    return () => {
      if (raf.current) cancelAnimationFrame(raf.current);
    };
  }, [playing, total]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!total) return null;

  const progress = total ? at / total : 0;

  function seek(e: React.MouseEvent<HTMLDivElement>) {
    const r = e.currentTarget.getBoundingClientRect();
    setAt(Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)) * total);
  }

  return (
    <div className="mt-2.5 flex items-center gap-3 rounded-xl border border-line bg-sunken px-3 py-2.5">
      <button
        onClick={() => setPlaying((p) => !p)}
        aria-label={playing ? "Pause the recording" : "Play the recording"}
        className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-500 text-white transition-colors hover:bg-brand-600 focus-ring"
      >
        {playing ? (
          <Pause className="h-3.5 w-3.5" fill="currentColor" strokeWidth={0} />
        ) : (
          <Play className="ml-0.5 h-3.5 w-3.5" fill="currentColor" strokeWidth={0} />
        )}
      </button>

      <div
        onClick={seek}
        role="slider"
        aria-label="Recording position"
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={Math.round(at)}
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === "ArrowRight") setAt((v) => Math.min(total, v + 5));
          if (e.key === "ArrowLeft") setAt((v) => Math.max(0, v - 5));
        }}
        className="flex h-8 min-w-[112px] flex-1 cursor-pointer items-center gap-px rounded focus-ring"
      >
        {bars.map((h, i) => (
          <span
            key={i}
            style={{ height: `${Math.round(h * 100)}%` }}
            className={clsx(
              // a floor width, or they collapse to nothing in a narrow card
              "min-w-[2px] flex-1 rounded-full transition-colors duration-100",
              i / bars.length <= progress ? "bg-brand-500" : "bg-ink-faint/45"
            )}
          />
        ))}
      </div>

      <span className="shrink-0 tabular-nums text-micro font-medium text-ink-muted">
        {clock(playing || at > 0 ? at : total)}
      </span>

      <a
        href="#"
        onClick={(e) => e.preventDefault()}
        title="Download the recording"
        aria-label="Download the recording"
        className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-ink-faint transition-colors hover:bg-hover hover:text-ink"
      >
        <Download className="h-3.5 w-3.5" />
      </a>
    </div>
  );
}

function clock(sec: number) {
  const s = Math.max(0, Math.round(sec));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}
