"use client";
/**
 * The safety analysis, on screen: each accident, the rule it's under, what this reactor got, and what the sum leaves out.
 * Opened from the last page of the builder and from the Results app. The cases and their words are in cases.ts.
 */
import { useEffect, useMemo, useRef, useState } from "react";
import { ARC } from "../arcadePalette";
import { Cites } from "../browser/BrowserApp";
import { plantTitle, type PlantDesign } from "../plant";
import { LineChart, useWidth } from "../screens";
import { BEYOND, CASES, ONLY, PULLS, tally, TRUST, VERDICT, type Case, type Chart, type Finding, type Verdict } from "./cases";

const TONE: Record<Verdict, string> = { meets: "text-good", short: "text-bad", open: "text-muted", unsure: "text-muted" };

/** Works the cases one at a time, so the page is up at once and fills in. */
function useFindings(plant: PlantDesign) {
  const cases = CASES[plant.type];
  const [done, setDone] = useState<Record<string, Finding>>({});
  useEffect(() => {
    setDone({});
    let i = 0;
    let id = 0;
    const next = () => {
      if (i >= cases.length) return;
      const c = cases[i++];
      const f = c.run(plant, false);
      setDone((d) => ({ ...d, [c.id]: f }));
      id = window.setTimeout(next, 16);
    };
    id = window.setTimeout(next, 16);
    return () => window.clearTimeout(id);
  }, [cases, plant]);
  return done;
}

export function SafetyPage({ plant, onClose }: { plant: PlantDesign; onClose?: () => void }) {
  const cases = CASES[plant.type];
  const done = useFindings(plant);
  const [pick, setPick] = useState(cases[0]?.id ?? "");
  const detail = useRef<HTMLDivElement>(null);
  const chosen = cases.find((c) => c.id === pick) ?? cases[0];
  const rows = cases.filter((c) => done[c.id]).map((c) => ({ c, f: done[c.id] }));
  const n = tally(rows);
  const all = rows.length === cases.length;
  return (
    <div className="ps-cq" data-testid="safety">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1 basis-60">
          <h2 className="teach-title">Safety analysis</h2>
          <p className="ps-note">{plantTitle(plant)}</p>
        </div>
        {onClose ? <button type="button" className="btn-ghost" data-testid="safety-close" onClick={onClose}>Back to the builder</button> : null}
      </div>
      <p className="ps-p">Before a reactor gets a license, its owner has to show the NRC what happens on its worst days. These are some of those days, worked for the reactor you designed.</p>
      {ONLY[plant.type] ? <p className="ps-p" data-testid="safety-only">{ONLY[plant.type]}</p> : null}
      {cases.length ? (
        <>
          <p className="ps-p" data-testid="safety-tally" aria-live="polite">
            {all ? (
              <>
                <span className="text-good">{n.meets} met</span>
                {" · "}
                <span className={n.short ? "text-bad" : "text-muted"}>{n.short} short</span>
                {n.open ? <span className="text-muted">{` · ${n.open} with no verdict`}</span> : null}
              </>
            ) : `Working through them, ${rows.length} of ${cases.length}`}
          </p>
          <div className="ps-grid sf-cols mt-3">
            <div className="flex min-w-0 flex-col gap-1" role="tablist" aria-label="Accidents" aria-orientation="vertical">
              {cases.map((c) => {
                const f = done[c.id];
                return (
                  <button key={c.id} type="button" role="tab" aria-selected={chosen?.id === c.id} className="ps-tab sf-case" data-testid={`safety-${c.id}`} data-verdict={f?.verdict}
                    onClick={() => {
                      setPick(c.id);
                      const at = detail.current;
                      if (at && at.getBoundingClientRect().top > window.innerHeight * 0.6) at.scrollIntoView({ block: "start" });
                    }}>
                    <span className="block text-fg">{c.name}</span>
                    <span className="flex flex-wrap justify-between gap-x-3 text-[14px] leading-snug">
                      <span className="text-subtle">{c.rule}</span>
                      <span className={f ? TONE[f.verdict] : "text-subtle"}>{f ? VERDICT[f.verdict] : "Working"}</span>
                    </span>
                  </button>
                );
              })}
              <p className="ps-note">GDC is the NRC’s General Design Criteria, 10 CFR Part 50, Appendix A.</p>
            </div>
            <div ref={detail} className="min-w-0" role="tabpanel" aria-label={chosen.name} data-testid="safety-detail">
              <Detail key={chosen.id} c={chosen} base={done[chosen.id]} plant={plant} />
            </div>
          </div>
        </>
      ) : null}
      {plant.type === "pwr" || plant.type === "bwr" ? <section className="ps-panel mt-4" data-testid="safety-beyond">
        <h3 className="ps-h">What this page can’t settle</h3>
        <p className="ps-p">These need codes checked against real experiments. The NRC shares its own only under an agreement.</p>
        <table className="ps-table mt-2">
          <thead><tr><th>The question</th><th>Rule</th><th>What it takes</th></tr></thead>
          <tbody>{BEYOND.map(([q, r, w]) => <tr key={q}><td>{q}</td><td>{r}</td><td className="text-muted">{w}</td></tr>)}</tbody>
        </table>
      </section> : null}
      <p className="ps-note">Teaching models. This is not a licensing analysis, and nobody should run a plant on it. The rules were read on 27 December 2026. The NRC proposed changes to 50.46 and 50.68 that July. They weren’t final at the end of the year, so check the current text.</p>
    </div>
  );
}

function Detail({ c, base, plant }: { c: Case; base?: Finding; plant: PlantDesign }) {
  const [tried, setTried] = useState(false);
  const f = useMemo(() => (tried && base ? c.run(plant, true) : base), [tried, base, c, plant]);
  if (!f) return <div className="ps-panel"><h3 className="ps-h">{c.name}</h3><p className="ps-p text-muted">Working it out.</p></div>;
  return (
    <div className="ps-panel">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4">
        <h3 className="ps-h">{c.name}</h3>
        <span className={"text-[18px] " + TONE[f.verdict]} data-testid="safety-verdict">{VERDICT[f.verdict]}</span>
      </div>
      <dl className="sf-nums mt-2">
        <div><dt>We got</dt><dd className="ps-num" data-testid="safety-got">{f.got}</dd></div>
        <div><dt>It needs</dt><dd className="ps-num">{f.limit}</dd></div>
      </dl>
      <p className="ps-p text-[18px] leading-snug" data-testid="safety-says">{f.says}</p>
      {f.chart ? <Plot c={c} f={f} chart={f.chart} /> : null}
      {f.rows ? (
        <table className="ps-table mt-3" data-testid="safety-rows">
          <tbody>
            {f.rows.map((r) => (
              <tr key={r.label}>
                <td>{r.label}</td>
                <td className={"ps-num " + (r.ok === undefined ? "" : r.ok ? "text-good" : "text-bad")} style={{ textAlign: "right", paddingRight: 0 }}>{r.got}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : null}
      {c.tryIt ? <button type="button" className="btn-ghost mt-3" aria-pressed={tried} data-testid="safety-try" onClick={() => setTried(!tried)}>{tried ? "Put it back" : c.tryIt}</button> : null}
      <div className="ps-grid ps-two mt-4">
        <Part h="What happens">{c.what}</Part>
        <Part h="Why the NRC asks">{c.why}</Part>
        <Part h={`The rule, ${c.rule}`}>{c.law}</Part>
        <Part h="How we worked it out">{c.how}</Part>
      </div>
      <div className="mt-3"><Part h="What this leaves out">{c.missing}</Part></div>
      <p className="ps-note mt-3" data-testid="safety-trust">{TRUST[c.trust]}.</p>
      <div className="mt-2" data-testid="safety-cites"><Cites cites={c.cites} color="#cdc4b8" /></div>
    </div>
  );
}

function Plot({ c, f, chart }: { c: Case; f: Finding; chart: Chart }) {
  const [box, wide] = useWidth<HTMLDivElement>();
  return (
    <div ref={box} className="mt-3">
      <p className="text-subtle">{chart.y}</p>
      <LineChart pts={chart.pts} xLabel={chart.x} yLabel="" mark={chart.mark} digits={chart.digits} height={210} line={ARC.pipe} floor={0} values={wide >= 480}
        xText={c.id === "pull" ? (x) => String(PULLS[x] ?? "") : undefined} label={`${c.name}. ${chart.y} against ${chart.x}. ${f.says}`} testId="safety-chart" />
      <p className="ps-note">{chart.note}</p>
    </div>
  );
}

function Part({ h, children }: { h: string; children: string }) {
  return (
    <div className="min-w-0">
      <h4 className="text-subtle">{h}</h4>
      <p className="ps-p">{children}</p>
    </div>
  );
}
