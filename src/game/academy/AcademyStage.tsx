/**
 * The Academy: one path through the physics, in the order a reactor works. Each topic opens with Priya's line, then
 * the floor (plain words, a diagram computed from physics.ts, "predict this" questions), the desk (the term lessons),
 * and the bench (the cabinet that lets you feel it). Progress is saved in flags; the frozen sim still owns the page
 * index, arrow-key paging and marking a page read on close.
 */
import { useEffect, useState, type ReactNode } from "react";
import { speak } from "../siteText";
import { LessonChartView } from "./LessonChartView";
import { TERM_LESSONS } from "./lessons";
import { TeachMeta, TeachPriya } from "../TeachFrame";
import { CURRICULUM, mastery, readFlag, rightFlag, type Bench, type Question, type Topic, type TopicId } from "./curriculum";
import { BarriersDiagram, DIAGRAMS, PebbleCriticalDiagram, RadialPowerDiagram, SpectraDiagram } from "./Diagrams";
import { REFS } from "./refs";
import { Cites, InLink } from "../browser/BrowserApp";

const BENCH_LABEL: Record<Bench, string> = {
  delay: "Play DELAY.CAB",
  rods: "Play ROD.BANK",
  phys: "Play PHYS.CAB",
  mc: "Run Monte Carlo in PHYS.CAB",
  load: "Play LOAD.CAB",
  trainer: "Open the ΔT bench",
  shuffle: "Open the fuel shuffle",
  lab: "Open Priya's design desk",
  export: "Export to OpenMC",
};

export function PredictQuestion({ q, onRight, done }: { q: Question; onRight: (id: string) => void; done: boolean }) {
  const [pick, setPick] = useState<number | null>(null);
  const answered = pick !== null;
  return (
    <div className="mt-3 border border-border p-3" data-testid={`q-${q.id}`}>
      <p className="text-sm text-fg">
        {done && <span className="mr-1 text-good" aria-label="answered right before">★</span>}
        {q.ask}
      </p>
      <div className="mt-2 grid gap-1">
        {q.choices.map((c, i) => {
          const chosen = pick === i;
          const tone = !answered ? "border-border text-fg" : c.ok ? "border-good text-fg" : chosen ? "border-bad text-fg" : "border-border text-muted";
          return (
            <button
              key={c.label}
              type="button"
              data-testid={`q-${q.id}-${i}`}
              aria-pressed={chosen}
              className={`border px-2 py-1 text-left text-[13px] ${tone}`}
              onClick={() => {
                setPick(i);
                if (c.ok) onRight(q.id);
              }}
            >
              {c.label}
              {answered && (chosen || c.ok) && <span className="mt-0.5 block text-[12px] text-muted">{c.why}</span>}
            </button>
          );
        })}
      </div>
      {answered && (
        <p className={"mt-2 text-[12px] " + (q.choices[pick].ok ? "text-good" : "text-bad")} data-testid={`q-${q.id}-verdict`}>
          {q.choices[pick].ok ? "Right." : "Not quite. The right answer is marked, with why."}
        </p>
      )}
    </div>
  );
}

function DeskLesson({ k, kind }: { k: string; kind: "pwr" | "bwr" | "pebble" | "msr" }) {
  const [open, setOpen] = useState(false); // the chart loads only when the lesson is opened
  const l = TERM_LESSONS[k];
  if (!l) return null;
  return (
    <details className="border-b border-border py-1" data-testid={`desk-${k}`} onToggle={(e) => setOpen(e.currentTarget.open)}>
      <summary className="cursor-pointer text-sm text-fg">
        {l.title} <span className="text-muted">· {l.what}</span>
      </summary>
      <p className="mt-1 text-[13px] leading-relaxed text-fg">{speak(kind, l.plain)}</p>
      {open && l.chart ? <div className="mt-2" data-testid={`lesson-chart-${k}`}><LessonChartView chart={l.chart} kind={kind} /></div> : null}
      <ul className="mt-1 list-disc pl-5 text-[13px] leading-relaxed text-muted">
        {l.steps.map((x) => (
          <li key={x}>{speak(kind, x)}</li>
        ))}
      </ul>
      <pre className="mt-1 whitespace-pre-wrap font-mono text-[13px] text-good">{l.equation}</pre>
    </details>
  );
}

function TopicDiagram({ t, kind, typesPanel }: { t: Topic; kind: "pwr" | "bwr" | "pebble" | "msr"; typesPanel?: ReactNode }) {
  if (t.diagram === "barriers") return <BarriersDiagram kind={kind} />;
  if (t.diagram === "types") return <>{typesPanel}</>;
  const D = DIAGRAMS[t.diagram];
  return <D />;
}

export function AcademyStage({
  index,
  flags,
  kind,
  stance,
  onFlag,
  onJump,
  onPrev,
  onNext,
  onClose,
  onBench,
  canShuffle,
  hasPlant,
  extra,
}: {
  index: number;
  flags: Record<string, unknown>;
  kind: "pwr" | "bwr" | "pebble" | "msr";
  stance?: string | null;
  onFlag: (key: string) => void;
  onJump: (i: number) => void;
  onPrev: () => void;
  onNext: () => void;
  onClose: () => void;
  onBench: (b: Bench) => void;
  canShuffle: boolean;
  hasPlant: boolean;
  /** Plant-specific content the Academy borrows from the rest of the game (site lines, type thumbnails, the desk). */
  extra: (id: TopicId) => { left?: ReactNode; right?: ReactNode };
}) {
  const t = CURRICULUM[Math.max(0, Math.min(CURRICULUM.length - 1, index))];
  useEffect(() => {
    if (!flags[readFlag(t.id)]) onFlag(readFlag(t.id));
  }, [t.id, flags, onFlag]);
  const m = mastery(flags, t);
  const readCount = CURRICULUM.filter((x) => flags[readFlag(x.id)]).length;
  const doneCount = CURRICULUM.filter((x) => mastery(flags, x).done).length;
  const rec = CURRICULUM.findIndex((x) => x.track === ({ cautious: "safety", steady: "heat", bold: "physics" } as Record<string, string>)[stance ?? "steady"]);
  const ex = extra(t.id);
  const right = (id: string) => onFlag(rightFlag(id));
  return (
    <div className="teach-cq absolute inset-0 z-30 overflow-y-auto bg-bg/90 px-4 pb-28 pt-16 sm:px-8" data-testid="academy-stage">
      <div className="teach-grid">
        <div className="teach-span-12">
          <TeachMeta>
            ACADEMY · PRIYA · {index + 1}/{CURRICULUM.length} · {readCount} read · {doneCount} mastered
          </TeachMeta>
          <p className="mt-1 text-[11px] text-muted" data-testid="academy-disclaimer">
            A teaching course, not a license. Numbers are typical Westinghouse 4-loop values. Anything marked ≈ approx. is close to the expected value but not exact, and says how close. A real plant runs on its own COLR and procedures.
          </p>
          <ol className="mt-2 flex flex-wrap gap-1" data-testid="academy-path" aria-label="The path">
            {CURRICULUM.map((x, i) => {
              const mx = mastery(flags, x);
              const on = i === index;
              return (
                <li key={x.id}>
                  <button
                    type="button"
                    data-testid={`academy-topic-${x.id}`}
                    aria-current={on ? "step" : undefined}
                    title={x.title}
                    onClick={() => onJump(i)}
                    className={"min-w-[2rem] px-2 py-1 font-mono text-[11px] " + (on ? "instrument text-fg" : mx.done ? "border border-good text-good" : mx.read ? "border border-border text-fg" : "border border-border text-muted")}
                  >
                    {i + 1}
                    {mx.done ? "★" : ""}
                  </button>
                </li>
              );
            })}
          </ol>
          <div className="mt-3 flex flex-wrap items-baseline gap-2">
            <h2 className="teach-title" data-testid="academy-title">
              {t.title}
            </h2>
            <span className="font-mono text-[11px] text-muted" data-testid="academy-tier">
              Level {t.tier} · {m.right}/{m.of} answered
            </span>
          </div>
          {rec >= 0 && readCount === 0 && rec !== index && (
            <button type="button" className="mt-1 text-left text-[12px] text-muted underline" onClick={() => onJump(rec)} data-testid="academy-recommended">
              For your stance, Priya suggests starting at: {CURRICULUM[rec].title}
            </button>
          )}
        </div>
        <div className="teach-span-7">
          <TeachPriya line={t.priya} size={64} />
          <div className="mt-3 space-y-2" data-testid="academy-plain">
            {t.plain.map((p) => (
              <p key={p.slice(0, 32)} className="text-[14px] leading-relaxed text-fg">
                {p}
              </p>
            ))}
          </div>
          {ex.left}
          <h3 className="mt-4 font-mono text-[11px] tracking-widest text-muted">PREDICT</h3>
          {t.questions.map((q) => (
            <PredictQuestion key={q.id} q={q} onRight={right} done={!!flags[rightFlag(q.id)]} />
          ))}
          {t.floor && (
            <div className="mt-4 border-l-2 border-accent pl-3" data-testid="academy-floor">
              <h3 className="font-mono text-[11px] tracking-widest text-muted">ON THE FLOOR · {t.floor.skill.toUpperCase()}</h3>
              <p className="mt-1 text-[13px] leading-relaxed text-fg">{t.floor.text}</p>
              <PredictQuestion q={t.floor.question} onRight={right} done={!!flags[rightFlag(t.floor.question.id)]} />
            </div>
          )}
          {t.desk.length > 0 && (
            <div className="mt-4" data-testid="academy-desk">
              <h3 className="font-mono text-[11px] tracking-widest text-muted">DESK · THE EQUATIONS</h3>
              {t.desk.map((k) => (
                <DeskLesson key={k} k={k} kind={kind} />
              ))}
            </div>
          )}
          {t.bench.length > 0 && (
            <div className="mt-4 flex flex-wrap gap-2" data-testid="academy-bench">
              {t.bench.map((b) => {
                const blocked = (b === "shuffle" && !canShuffle) || ((b === "lab" || b === "export") && !hasPlant);
                return (
                  <button key={b} type="button" className="btn-primary" disabled={blocked} onClick={() => onBench(b)} data-testid={`bench-${b}`}>
                    {BENCH_LABEL[b]}
                  </button>
                );
              })}
              {t.bench.includes("shuffle") && !canShuffle && <p className="w-full text-[12px] text-muted">The shuffle opens on Friday, or once the full-core lattice is unlocked in the designer.</p>}
              {(t.bench.includes("lab") || t.bench.includes("export")) && !hasPlant && <p className="w-full text-[12px] text-muted">Sign a unit with Priya first. The desk needs a design.</p>}
            </div>
          )}
          <p className="mt-4 text-[12px] text-muted" data-testid="academy-seen">
            <span className="font-mono text-[11px] tracking-widest text-muted">IN THE GAME · </span>
            {t.seen}
          </p>
          <div className="mt-6 flex flex-wrap gap-2">
            <button type="button" className="btn-ghost" onClick={onPrev} data-testid="academy-prev">
              Previous
            </button>
            <button type="button" className="btn-ghost" onClick={onNext} data-testid="academy-next">
              Next
            </button>
            <button type="button" className="btn-primary" onClick={onClose} data-testid="academy-close">
              Close
            </button>
          </div>
        </div>
        <div className="teach-span-5">
          <div className="teach-ink" data-testid="academy-diagram">
            <p className="teach-kicker">{t.title}</p>
            <p className="mt-1 text-[12px] leading-snug text-muted">{t.diagramNote}</p>
            <div className="mt-2">
              <TopicDiagram t={t} kind={kind} typesPanel={ex.right} />
            </div>
            {t.id === "types" && (
              <div className="mt-4 border-t border-border pt-2">
                <p className="teach-kicker">From this game's OpenMC run</p>
                <SpectraDiagram />
              </div>
            )}
            {t.id === "limits" && (
              <div className="mt-4 border-t border-border pt-2">
                <p className="teach-kicker">From this game's OpenMC run</p>
                <RadialPowerDiagram />
              </div>
            )}
            {t.id === "criticality" && (
              <div className="mt-4 border-t border-border pt-2">
                <p className="teach-kicker">From this game's OpenMC run</p>
                <PebbleCriticalDiagram />
              </div>
            )}
            {t.approx.length > 0 && (
              <div className="mt-2 border-t border-border pt-2" data-testid="academy-approx">
                <p className="font-mono text-[10px] tracking-widest text-warn">≈ APPROXIMATIONS IN THIS PICTURE</p>
                {t.approx.map((a) => (
                  <p key={a.slice(0, 24)} className="mt-1 text-[12px] leading-snug text-muted">
                    {a}
                  </p>
                ))}
              </div>
            )}
          </div>
          <div className="mt-3 border border-border p-3" data-testid="academy-numbers">
            <h3 className="font-mono text-[11px] tracking-widest text-muted">KEY NUMBERS</h3>
            <table className="mt-1 w-full text-[12px]">
              <tbody>
                {t.numbers.map((n) => (
                  <tr key={n.label} className="border-b border-border align-top" data-approx={n.approx ? "yes" : undefined}>
                    <td className="w-[42%] py-1.5 pr-3 text-muted">{n.label}</td>
                    <td className="py-1.5 text-fg">
                      {n.value}
                      {n.approx && (
                        <span className="block text-warn" title="Close to the expected value, not exact">
                          ≈ approx.
                        </span>
                      )}
                      {(n.approx || n.prints) && <span className="block text-muted">{n.approx ?? n.prints}</span>}
                      {n.cites && (
                        <span className="block">
                          <Cites cites={n.cites} color="#8cb094" />
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <details className="mt-2" data-testid="academy-sources">
              <summary className="cursor-pointer font-mono text-[11px] tracking-widest text-muted">SOURCES</summary>
              <ul className="mt-1 space-y-2 text-[12px]">
                {t.refs.map((r) => (
                  <li key={r}>
                    <InLink to={`cc://source/${r}`} style={{ color: "#8cb094" }}>
                      {REFS[r].title}
                    </InLink>
                  </li>
                ))}
              </ul>
            </details>
          </div>
        </div>
      </div>
    </div>
  );
}
