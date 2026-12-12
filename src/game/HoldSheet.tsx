import { useEffect, useRef } from "react";
import { UI } from "./uiStrings";

/**
 * The pause card for cabinets and night rotations (Escape opens it, Escape closes it).
 * In a cabinet it also offers Leave, so the keyboard and the pad can get out:
 * arrows or Tab move between the two buttons, Enter or Space presses one.
 * While it is up, no other key reaches the game underneath.
 */
export function HoldSheet({ onResume, onLeave }: { onResume: () => void; onLeave?: () => void }) {
  const resumeRef = useRef<HTMLButtonElement | null>(null);
  const leaveRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    resumeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.code === "Escape") return; // the game's own pause key closes the card
      const buttons = [resumeRef.current, leaveRef.current].filter((b): b is HTMLButtonElement => !!b);
      const at = buttons.findIndex((b) => b === document.activeElement);
      const move = (step: number) => {
        const next = buttons.at(((at < 0 ? 0 : at) + step + buttons.length) % buttons.length);
        next?.focus();
      };
      if (["ArrowLeft", "ArrowUp"].includes(e.code) || (e.code === "Tab" && e.shiftKey)) move(-1);
      else if (["ArrowRight", "ArrowDown", "Tab"].includes(e.code)) move(1);
      else if (e.code === "Enter" || e.code === "Space" || e.code === "NumpadEnter") (buttons.at(at < 0 ? 0 : at) ?? null)?.click();
      else {
        e.stopImmediatePropagation();
        return;
      }
      e.preventDefault();
      e.stopImmediatePropagation();
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [onLeave]);

  return (
    <div className="absolute inset-0 z-50 flex items-center justify-center bg-bg/80" data-testid="hold-pause">
      <div className="cc-sheet" role="dialog" aria-modal="true" aria-labelledby="hold-title">
        <h2 className="cc-title" id="hold-title">
          {UI.paused}
        </h2>
        <p className="mt-2 text-sm text-fg">{UI.clockStopped}</p>
        <div className="mt-3 flex flex-wrap gap-2">
          <button ref={resumeRef} type="button" className="btn-primary" data-testid="hold-resume" onClick={onResume}>
            {UI.resume}
          </button>
          {onLeave ? (
            <button ref={leaveRef} type="button" className="btn-ghost" data-testid="hold-leave" onClick={onLeave}>
              {UI.leaveCabinet}
            </button>
          ) : null}
        </div>
        <p className="mt-2 text-xs text-muted">{onLeave ? UI.holdKeysLeave : UI.holdKeys}</p>
      </div>
    </div>
  );
}
