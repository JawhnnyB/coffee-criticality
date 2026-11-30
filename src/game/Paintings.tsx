"use client";

import { useEffect, useRef, useState } from "react";

/** The six painted beats, in story order. Same files the endings and the scrapbook use. */
const PAINTINGS = [
  { src: "/art/plates/plate-standdown.png", title: "Holt calls a stand-down", line: "The break room. The crew faces him. A notice is on the wall." },
  { src: "/art/plates/plate-regroup.png", title: "Colt calls everyone in", line: "The same room. He bought the coffee. There is no notice." },
  { src: "/art/plates/plate-transfer.png", title: "You request a transfer", line: "Friday dusk. Mabel walks you to the car." },
  { src: "/art/plates/plate-finale.png", title: "The last walk", line: "Holt's plant. You and Priya at the rail." },
  { src: "/art/plates/plate-finale-colt.png", title: "The last walk, Colt's plant", line: "The same hall. Colt is the one at the rail." },
  { src: "/art/scenes/crew-together.png", title: "After shift", line: "Everyone at the café." },
];

export function Paintings({ onClose }: { onClose: () => void }) {
  const [i, setI] = useState(0);
  const startX = useRef(0);
  const pic = PAINTINGS[i];
  const go = (n: number) => setI((n + PAINTINGS.length) % PAINTINGS.length);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        onClose();
      } else if (e.key === "ArrowRight") go(i + 1);
      else if (e.key === "ArrowLeft") go(i - 1);
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [i, onClose]);

  return (
    <div
      className="fixed inset-0 z-[70] flex flex-col bg-[#16110d] text-[#f3e6d0]"
      role="dialog"
      aria-label="Paintings"
      data-testid="paintings"
      data-index={i}
    >
      <div className="flex items-center justify-between gap-3 px-3 pt-3">
        <p className="font-mono text-[11px] tracking-widest">
          {i + 1} / {PAINTINGS.length}
        </p>
        <button type="button" className="paper-btn" style={{ minHeight: 44, width: "auto" }} data-testid="paintings-close" onClick={onClose}>
          Close
        </button>
      </div>
      <div
        className="flex min-h-0 flex-1 items-center px-3"
        onPointerDown={(e) => {
          startX.current = e.clientX;
        }}
        onPointerUp={(e) => {
          const dx = e.clientX - startX.current;
          if (dx > 40) go(i - 1);
          else if (dx < -40) go(i + 1);
        }}
      >
        <img
          src={pic.src}
          alt={pic.title}
          width={320}
          height={180}
          draggable={false}
          data-testid="painting"
          className="mx-auto block h-auto w-full max-w-[640px] border-2 border-[#3b2318]"
          style={{ imageRendering: "pixelated" }}
        />
      </div>
      <div className="px-4 pb-6 pt-3">
        <h2 className="font-display text-2xl">{pic.title}</h2>
        <p className="mt-1 text-sm text-[#cbbba6]">{pic.line}</p>
        <div className="mt-3 flex gap-2">
          <button type="button" className="paper-btn flex-1" style={{ minHeight: 44, width: "auto", textAlign: "center" }} data-testid="paintings-prev" onClick={() => go(i - 1)}>
            Previous
          </button>
          <button type="button" className="paper-btn-primary flex-1" style={{ minHeight: 44, width: "auto" }} data-testid="paintings-next" onClick={() => go(i + 1)}>
            Next
          </button>
        </div>
      </div>
    </div>
  );
}
