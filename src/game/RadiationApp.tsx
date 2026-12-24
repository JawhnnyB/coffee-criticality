/**
 * Radiation: what the units mean, what stops what, how doses compare, and Pennsylvania's own background. Every figure
 * is in radiation.ts with its source, and each source opens in the game's Browser.
 */
import { useState, type ReactNode } from "react";
import { ARC } from "./arcadePalette";
import { ACADEMY } from "./content";
import type { Cite } from "./academy/refs";
import { Cites } from "./browser/BrowserApp";
import { CONTAMINATION, DOSES, HALF_LIFE_CITES, HALF_LIVES, LAYER_CITES, LAYERS, REGION_FACTS, SIGNS, STOPS, UNITS, doseNear, left, through, type RadFact, type Shield } from "./radiation";
import { REGION } from "./region";
import { Bar } from "./screens";

const LINK = ARC.steelDim;

function Panel({ title, children, testId, wide = false }: { title: string; children: ReactNode; testId?: string; wide?: boolean }) {
  return (
    <section className={"ps-panel" + (wide ? " ps-wide" : "")} data-testid={testId}>
      <h3 className="ps-h">{title}</h3>
      {children}
    </section>
  );
}

function Facts({ rows, testId }: { rows: RadFact[]; testId?: string }) {
  return (
    <dl data-testid={testId} className="mt-2 m-0">
      {rows.map((f) => (
        <div key={f.label} className="border-t border-surface-hot py-2">
          <dt className="text-[13px] text-subtle">{f.label}</dt>
          <dd className="m-0 text-fg">{f.value}</dd>
          {f.note ? <dd className="m-0 text-muted">{f.note}</dd> : null}
          <dd className="m-0 mt-1 text-[13px]"><Cites cites={f.cites} color={LINK} /></dd>
        </div>
      ))}
    </dl>
  );
}

/** 1 mrem to 5,000 mrem does not fit an ordinary ruler, so each step along this one is ten times the last. */
function DoseScale() {
  const at = (mrem: number) => (Math.log10(mrem) + 0.25) / (Math.log10(5000) + 0.25);
  return (
    <Panel title="How doses compare" testId="radiation-doses">
      <p className="ps-note">In millirem (mrem). Each step along the bars is ten times the one before. The light bars are legal limits.</p>
      <ul className="m-0 mt-3 grid list-none gap-3 p-0">
        {DOSES.map((d) => (
          <li key={d.label}>
            <div className="flex items-baseline justify-between gap-3">
              <span className="text-fg">{d.label}</span>
              <span className="ps-num text-fg">{d.mrem.toLocaleString("en-US")}</span>
            </div>
            <Bar value={at(d.mrem)} color={d.limit ? ARC.steel : ARC.pipe} />
            <div className="text-[13px]"><Cites cites={d.cites} color={LINK} /></div>
          </li>
        ))}
      </ul>
    </Panel>
  );
}

const pct = (v: number) => (v >= 0.1 ? `${Math.round(v * 100)}%` : v >= 0.001 ? `${(v * 100).toFixed(1)}%` : "under 0.1%");
const METALS: [Shield, string][] = [["concrete", "Concrete"], ["steel", "Steel"], ["lead", "Lead"]];

function ShieldLab() {
  const [src, setSrc] = useState<"cs137" | "co60">("co60");
  const [cm, setCm] = useState(5);
  return (
    <Panel title="Put something in the way" testId="radiation-shield">
      <div className="mt-2 flex flex-wrap gap-1" role="group" aria-label="Source">
        {(["co60", "cs137"] as const).map((k) => (
          <button key={k} type="button" className="ps-tab" aria-pressed={src === k} data-testid={`shield-${k}`} onClick={() => setSrc(k)}>
            {LAYERS[k].name}
          </button>
        ))}
      </div>
      <label className="mt-3 block text-muted">
        Thickness {cm} cm
        <input type="range" min={0} max={30} step={0.5} value={cm} data-testid="shield-cm" className="block w-full" onChange={(e) => setCm(Number(e.target.value))} />
      </label>
      <ul className="m-0 mt-2 grid list-none gap-3 p-0">
        {METALS.map(([m, name]) => {
          const v = through(cm, LAYERS[src].half[m]);
          return (
            <li key={m}>
              <div className="flex items-baseline justify-between gap-3">
                <span>{name}</span>
                <span className="ps-num" data-testid={`shield-${m}`}>{pct(v)} gets through</span>
              </div>
              <Bar value={v} color={ARC.pipe} />
              <p className="m-0 text-[13px] text-subtle">Every {LAYERS[src].half[m]} cm halves it.</p>
            </li>
          );
        })}
      </ul>
      <p className="ps-note">Gamma rays only. The halving rule is a good first guess. Real shields also count rays that scatter back in.</p>
      <div className="mt-1 text-[13px]"><Cites cites={LAYER_CITES} color={LINK} /></div>
    </Panel>
  );
}

function TimeDistance() {
  const [m, setM] = useState(1);
  const [min, setMin] = useState(30);
  const dose = doseNear(100, m, min);
  return (
    <Panel title="Time and distance" testId="radiation-distance">
      <p className="ps-note">A small source gives 100 mrem an hour at 1 meter. The source is an example.</p>
      <label className="mt-3 block text-muted">
        You stand {m} m away
        <input type="range" min={0.5} max={6} step={0.5} value={m} data-testid="dist-m" className="block w-full" onChange={(e) => setM(Number(e.target.value))} />
      </label>
      <label className="mt-2 block text-muted">
        For {min} minutes
        <input type="range" min={5} max={120} step={5} value={min} data-testid="dist-min" className="block w-full" onChange={(e) => setMin(Number(e.target.value))} />
      </label>
      <p className="mt-2 text-[24px] leading-tight text-fg ps-num" data-testid="dist-dose">{dose < 10 ? dose.toFixed(1) : Math.round(dose)} mrem</p>
      <p className="ps-note">Half the time is half the dose. Twice the distance is a quarter of it, because the same rays spread over four times the area.</p>
    </Panel>
  );
}

function HalfLife() {
  const [id, setId] = useState("co60");
  const [n, setN] = useState(3);
  const h = HALF_LIVES.find((x) => x.id === id) ?? HALF_LIVES[0];
  return (
    <Panel title="Half-life" testId="radiation-halflife">
      <p className="ps-note">Every half-life, half of what is left is gone. Pick one.</p>
      <div className="mt-2 grid gap-1">
        {HALF_LIVES.map((x) => (
          <button key={x.id} type="button" className="ps-tab flex flex-wrap items-baseline justify-between gap-x-3 text-left" aria-pressed={id === x.id} data-testid={`hl-${x.id}`} onClick={() => setId(x.id)}>
            <span>{x.name}</span>
            <span className="ps-num">{x.print}</span>
          </button>
        ))}
      </div>
      <p className="ps-note">{h.where}.</p>
      <label className="mt-2 block text-muted">
        After {n} {n === 1 ? "half-life" : "half-lives"}
        <input type="range" min={0} max={10} step={1} value={n} data-testid="hl-n" className="block w-full" onChange={(e) => setN(Number(e.target.value))} />
      </label>
      <Bar value={left(n)} color={ARC.green} height={14} />
      <p className="mt-1" data-testid="hl-left">{pct(left(n))} of it is left, after {span(h.seconds * n)}.</p>
      <div className="mt-1 text-[13px]"><Cites cites={HALF_LIFE_CITES} color={LINK} /></div>
    </Panel>
  );
}

function span(s: number) {
  const years = s / 31557600;
  if (years >= 1e9) return `${(years / 1e9).toFixed(1)} billion years`;
  if (years >= 1e6) return `${Math.round(years / 1e6).toLocaleString("en-US")} million years`;
  if (years >= 100) return `${Math.round(years).toLocaleString("en-US")} years`;
  if (years >= 2) return `${years.toFixed(1)} years`;
  if (s >= 2 * 86400) return `${(s / 86400).toFixed(1)} days`;
  return `${(s / 3600).toFixed(1)} hours`;
}

export function RadiationApp({ onAcademy }: { onAcademy: (page: number) => void }) {
  const alara = ACADEMY.findIndex((p) => p.extra === "barriers");
  const signs: Cite[] = SIGNS[0].cites;
  return (
    <div className="plant-screen ps-cq p-4" data-testid="app-radiation">
      <div className="mx-auto w-full max-w-[88rem]">
        <div className="ps-grid ps-main">
          <DoseScale />
          <div className="ps-grid">
            <Panel title={`Your region: ${REGION}`} testId="radiation-region">
              <p className="ps-note">Unit 1 and Lake Master are made up. The state around them is real.</p>
              <Facts rows={REGION_FACTS} testId="region-facts" />
            </Panel>
          </div>
        </div>
        <div className="ps-grid ps-two ps-three mt-4">
          <ShieldLab />
          <TimeDistance />
          <HalfLife />
        </div>
        <div className="ps-grid ps-two ps-three mt-4">
          <Panel title="Units">
            <Facts rows={UNITS} testId="radiation-units" />
          </Panel>
          <Panel title="What stops it">
            <Facts rows={STOPS} testId="radiation-stops" />
          </Panel>
          <Panel title="Contamination">
            <Facts rows={CONTAMINATION} testId="radiation-contamination" />
            <h3 className="ps-h mt-3">The signs on the doors</h3>
            <table className="ps-table mt-1">
              <tbody>
                {SIGNS.map((x) => (
                  <tr key={x.label}>
                    <td>{x.label}</td>
                    <td>{x.value}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="mt-1 text-[13px]"><Cites cites={signs} color={LINK} /></div>
          </Panel>
        </div>
        <button type="button" className="btn-ghost mt-4" data-testid="radiation-alara" onClick={() => onAcademy(alara)}>
          Academy: barriers, the pool and ALARA
        </button>
      </div>
    </div>
  );
}
