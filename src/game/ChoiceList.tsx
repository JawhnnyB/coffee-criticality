import { useEffect, useRef, type ReactNode } from "react";
import { choiceKey } from "./choiceKeys";
import { isRevealing, requestSkip } from "./chatter";

const CONFIRM = new Set(["Enter", "NumpadEnter", "Space", "KeyE"]);
/** Space/Enter/E pick only after this long with no confirm press, so mashing Space through a talk finishes the
 *  question and then stops at the answers instead of choosing the first one unseen. Each press during the wait
 *  starts it again. Number keys pick at once. */
const SETTLE_MS = 450;

/**
 * The talk box's choices. The first choice has focus when they appear, each shows its number, and the keys in
 * choiceKeys.ts pick without the mouse. The listener runs in the capture phase and swallows only the keys it
 * uses, so the Space that picks a choice does not also skip the reply line that follows. Focus moves with W/S
 * and the arrows through screenNav.ts, which already owns those keys in the talk box.
 */
/** What sort of thing it is to say: it heats the floor or it cools it (floorCulture.ts). Never which one is right. */
export type Tone = { word: string; color: string };
export function ChoiceList<C extends { id: string; label: string }>({ choices, onChoice, you, tag }: { choices: C[]; onChoice: (c: C) => void; tag?: (id: string) => Tone | null; /** Your face, beside what you could say. */ you?: ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  const list = choices.slice(0, 3);
  const latest = useRef({ list, onChoice });
  latest.current = { list, onChoice };
  const ids = list.map((c) => c.id).join("|");

  useEffect(() => {
    const buttons = () => Array.from(box.current?.querySelectorAll<HTMLButtonElement>("button") ?? []);
    buttons()[0]?.focus({ preventScroll: true });
    // The press that brought the question up counts as the last confirm press.
    let lastConfirm = performance.now();
    const onKey = (e: KeyboardEvent) => {
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      if (CONFIRM.has(e.code)) {
        const now = performance.now();
        const mashed = e.repeat || isRevealing() || now - lastConfirm < SETTLE_MS;
        lastConfirm = now;
        if (mashed) {
          e.preventDefault();
          e.stopImmediatePropagation();
          if (!e.repeat && isRevealing()) requestSkip();
          return;
        }
      } else if (e.repeat) return;
      const all = buttons();
      const focused = all.indexOf(document.activeElement as HTMLButtonElement);
      const pick = choiceKey(e.code, latest.current.list.length, focused);
      if (pick == null) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      const c = latest.current.list[pick];
      if (c) latest.current.onChoice(c);
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [ids]);

  return (
    <div className="mt-3 flex items-start gap-2">
    {you}
    <div ref={box} className="flex min-w-0 flex-1 flex-col gap-2" data-testid="talk-choices">
      {list.map((c, i) => { const tone = tag?.(c.id); return (
        <button key={c.id} type="button" className="paper-btn text-left" onClick={() => onChoice(c)}>
          <span className="mr-2 font-mono text-[11px] opacity-60" aria-hidden="true">
            {i + 1}
          </span>
          {c.label}
          {tone ? <span data-testid="tone" className="float-right ml-3" style={{ color: tone.color, background: "#fff6e2", border: `1px solid ${tone.color}`, padding: "0 6px", fontSize: 14, lineHeight: 1.4 }}>{tone.word}</span> : null}
        </button>
      ); })}
      <p className="text-[11px] text-[#6a4a32]">Press 1–{list.length}, or W/S and Enter.</p>
    </div>
    </div>
  );
}
