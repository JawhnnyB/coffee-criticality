import { useEffect, useRef, useState } from "react";
import { playVoice } from "./audio";
import { MOUTHFUL, mouthFor, setMouth, setRevealing, subscribeSkip } from "./chatter";
import { prefersReducedMotion } from "./reducedMotion";

declare global {
  interface Window {
    __ccHold?: number;
    __ccOy?: number;
  }
}

const STEP = 28;

function spoken(ch: string) {
  return /[A-Za-z0-9]/.test(ch);
}

/** A question goes up at the end, and a sentence comes down. */
function lilt(text: string, i: number): number {
  const end = text.slice(i).search(/[.!?]/);
  if (end < 0 || end > 9) return 1;
  return text[i + end] === "?" ? 1 + (10 - end) * 0.022 : 1 - (10 - end) * 0.009;
}

function holdCount() {
  const n = window.__ccHold;
  return typeof n === "number" ? n : null;
}

/**
 * One element, one size, one baseline. Characters appear by slicing the string — never by transforming glyphs.
 * `lead` (a speaker's name, "PRIYA: ") is on screen at once and silent: only the speech types out and blips.
 */
export function Chatter({ text, voice, className, lead = "" }: { text: string; voice: string; className?: string; lead?: string }) {
  const [count, setCount] = useState(0);
  const gen = useRef(0);

  useEffect(() => {
    const id = ++gen.current;
    let i = 0;
    let beat = 0;
    let timer = 0;
    let dead = false;
    const alive = () => !dead && gen.current === id;
    const held = holdCount();
    if (held != null) {
      const n = Math.max(0, Math.min(text.length, held));
      setCount(n);
      setRevealing(n < text.length);
      const onHold = () => {
        if (!alive()) return;
        const next = holdCount();
        if (next == null) return;
        const c = Math.max(0, Math.min(text.length, next));
        setCount(c);
        setRevealing(c < text.length);
      };
      window.addEventListener("cc-hold", onHold);
      return () => {
        dead = true;
        window.removeEventListener("cc-hold", onHold);
        setRevealing(false);
      };
    }

    const reduce = prefersReducedMotion();
    const finish = (quiet: boolean) => {
      if (!alive()) return;
      window.clearTimeout(timer);
      setCount(text.length);
      setMouth("shut");
      setRevealing(false);
      if (!quiet && reduce && text.length) playVoice(voice);
    };

    if (reduce || text.length === 0) {
      finish(false);
      return () => {
        dead = true;
      };
    }

    setCount(0);
    setRevealing(true);
    const off = subscribeSkip(() => finish(true));

    const step = () => {
      if (!alive()) return;
      i += 1;
      setCount(i);
      const ch = text[i - 1] ?? "";
      if (spoken(ch)) {
        // A sound for every letter ran together into a buzz. Every other one, and the first of each word.
        if (!spoken(text[i - 2] ?? " ")) beat = 0;
        if (beat++ % 2 === 0) playVoice(voice, lilt(text, i));
      }
      if ((i - 1) % MOUTHFUL === 0 || !spoken(ch)) setMouth(mouthFor(text, i - 1));
      if (i >= text.length) {
        setMouth("shut");
        setRevealing(false);
        return;
      }
      const breath = /[.!?]/.test(ch) ? 110 : ch === "," || ch === "—" ? 50 : 0;
      timer = window.setTimeout(step, STEP + breath);
    };
    timer = window.setTimeout(step, 40);

    return () => {
      dead = true;
      window.clearTimeout(timer);
      off();
      setMouth("shut");
      setRevealing(false);
    };
  }, [text, voice]);

  return (
    <p className={className}>
      <span className="sr-only">{lead + text}</span>
      <span aria-hidden="true">{lead + text.slice(0, count)}</span>
    </p>
  );
}
