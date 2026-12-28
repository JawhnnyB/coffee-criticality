"use client";

/**
 * Between one day and the next. The evening used to cut straight to the café with somebody already talking. Now the sun
 * comes up over the same lake it went down over, with the day's name on it, and then the café door. Two seconds, and any
 * key or tap goes straight in.
 */
import { useEffect, useRef, useState } from "react";
import { LivePainting } from "../motion/LivePainting";
import { DAY_NAME } from "./days";

const HOLD = 2000;
const OUT = 500;

export function Sunrise({ day, onOpen, onGone }: { day: number; /** The café is starting to show. */ onOpen: () => void; onGone: () => void }) {
  const [out, setOut] = useState(false);
  const calls = useRef({ onOpen, onGone });
  calls.current = { onOpen, onGone };
  useEffect(() => {
    if (out) {
      calls.current.onOpen();
      const t = window.setTimeout(() => calls.current.onGone(), OUT);
      return () => window.clearTimeout(t);
    }
    const t = window.setTimeout(() => setOut(true), HOLD);
    const skip = (e: KeyboardEvent) => {
      if (e.repeat || !["Space", "Enter", "KeyE", "Escape"].includes(e.code)) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      setOut(true);
    };
    window.addEventListener("keydown", skip, true);
    return () => {
      window.clearTimeout(t);
      window.removeEventListener("keydown", skip, true);
    };
  }, [out]);
  return (
    <div data-testid="sunrise" className="absolute inset-0 z-50 overflow-hidden bg-[#16110d]" onClick={() => setOut(true)} style={{ opacity: out ? 0 : 1, transition: `opacity ${OUT}ms ease-in`, pointerEvents: out ? "none" : "auto" }}>
      <LivePainting src="/art/scenes/title-dawn.png" alt="Sunrise over the lake. Two cooling towers are steaming across the water." className="cc-backdrop-in absolute inset-0 h-full w-full object-cover" style={{ objectPosition: "68% 50%" }} />
      <div className="absolute inset-x-0 top-[12%] flex flex-col items-center px-4 text-center">
        <p style={{ fontFamily: "var(--font-title)", fontSize: 48, lineHeight: 1.1, color: "#f3e6d0", background: "#16110d", padding: "6px 18px", margin: 0 }}>{DAY_NAME[day]}</p>
        <p style={{ fontFamily: "var(--font-body)", fontSize: 17, lineHeight: 1.4, color: "#16110d", background: "#f3e6d0", padding: "3px 12px", margin: 0 }}>06:40</p>
      </div>
    </div>
  );
}
