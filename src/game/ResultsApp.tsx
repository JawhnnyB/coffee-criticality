/** Results: how Unit 1 is doing, the OpenMC runs (OpenmcResults.tsx) and the safety analysis. */
import { useState } from "react";
import { ARC } from "./arcadePalette";
import { openmcLadder } from "./academy/openmcDiagrams";
import { Cites } from "./browser/BrowserApp";
import { OpenmcResults } from "./OpenmcResults";
import { DEFAULT_PLANT, plantTitle, type PlantDesign } from "./plant";
import { coreHealth, fuelUseLine, inBandFraction, lookLine, partPercent } from "./reactorReadout";
import { runOf } from "./neutrons/model";
import { Bar, HeatScale, LineChart, Panel, PowerMap, Tabs, type Pt } from "./screens";
import { SafetyPage } from "./safety/SafetyPage";
import type { GameState } from "./sim";

export function healthOf(s: GameState, plant: PlantDesign) {
  return coreHealth({ inBandFrac: inBandFraction(s.run.history), incidentOpen: s.incidentOpen, residue: s.residue, k: runOf(plant).k });
}

export function ResultsApp({ s }: { s: GameState }) {
  const plant = s.plant ?? DEFAULT_PLANT;
  const [tab, setTab] = useState<"unit" | "openmc" | "safety">("unit");
  return (
    <div className="plant-screen ps-cq p-4" data-testid="app-results">
      <div className="mx-auto w-full max-w-[88rem]">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="ps-title">{plantTitle(plant)}</p>
          <Tabs value={tab} onPick={setTab} label="Results" testId="results-tab" options={[["unit", "Your unit"], ["openmc", "OpenMC runs"], ["safety", "Safety analysis"]]} />
        </div>
        {tab === "unit" ? <UnitResults s={s} plant={plant} onOpenmc={() => setTab("openmc")} /> : tab === "openmc" ? <OpenmcResults own={plant.type} /> : <div className="mt-4"><SafetyPage plant={plant} /></div>}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ the unit */

const tone = (v: number) => (v >= 0.8 ? ARC.green : v >= 0.5 ? ARC.purple : ARC.red);

function UnitResults({ s, plant, onOpenmc }: { s: GameState; plant: PlantDesign; onOpenmc: () => void }) {
  const health = healthOf(s, plant);
  const rows = (s.results.daily as { day: number; coreHealth: number; incidentCount: number }[]) ?? [];
  const last = s.run.history.slice(-60);
  const [spot, setSpot] = useState("Point at the map to read a spot.");
  return (
    <div className="ps-grid ps-two mt-4">
      <Panel title="Core health">
        <div className="mt-2 flex items-center gap-4">
          <span className="text-[40px] leading-none ps-num" data-testid="results-score">{health.score}</span>
          <div className="min-w-0 flex-1"><Bar value={health.score / 100} color={tone(health.score / 100)} height={16} /></div>
        </div>
        <table className="ps-table mt-3" data-testid="results-parts">
          <tbody>
            {health.parts.map((p) => (
              <tr key={p.id}>
                <td>{p.label}</td>
                <td className="ps-num text-subtle">{Math.round(p.weight * 100)}% of it</td>
                <td className="ps-num" style={{ textAlign: "right" }}>{partPercent(p.value)}</td>
                <td style={{ width: "34%", paddingRight: 0 }}><div className="pt-1"><Bar value={p.value} color={tone(p.value)} /></div></td>
              </tr>
            ))}
          </tbody>
        </table>
        <h4 className="mt-3 text-[13px] text-subtle">What to look at</h4>
        <p className="ps-p" style={{ marginTop: 2 }} data-testid="results-look">{lookLine(s.setup.stance, health.parts)}</p>
      </Panel>
      <Panel title="Day by day">
        {rows.length ? (
          <LineChart testId="results-trend" height={180} pts={rows.map((r) => [r.day, r.coreHealth] as Pt)} digits={0} xLabel="Day" yLabel="Core health" label="Core health by day. The table repeats the numbers." />
        ) : (
          <p className="ps-note">Close a day and it lands here.</p>
        )}
        <table className="ps-table mt-2" data-testid="results-table">
          <thead>
            <tr>
              <th>Day</th>
              <th>Health</th>
              <th>Incidents</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td colSpan={3}>No day closed yet.</td>
              </tr>
            ) : (
              rows.map((r) => (
                <tr key={r.day}>
                  <td>{r.day}</td>
                  <td>{r.coreHealth}</td>
                  <td>{r.incidentCount}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </Panel>
      <Panel title="Your core, from OpenMC" testId="results-own">
        <div className="ps-grid ps-two mt-2">
          <div className="min-w-0">
            <PowerMap kind={plant.type} state={plant.type === "pebble" ? 5 : 0} onRead={setSpot} testId="results-map" max={360} />
            <HeatScale flat />
          </div>
          <div className="min-w-0">
            {openmcLadder(plant.type).map(([label, x]) => (
              <p key={label} className="flex flex-wrap justify-between gap-x-3 border-b border-surface-hot py-1">
                <span className="text-muted">{label}</span>
                <span className="ps-num text-good">{x.v.toFixed(3)}</span>
              </p>
            ))}
            <p className="ps-note" aria-live="polite">{spot}</p>
            <button type="button" className="btn-ghost mt-3" data-testid="results-to-openmc" onClick={onOpenmc}>
              All the OpenMC results
            </button>
          </div>
        </div>
      </Panel>
      <div className="ps-grid">
      <Panel title="Fuel used" testId="results-fuel">
        <p className="ps-p">{fuelUseLine(plant).text}</p>
        {fuelUseLine(plant).cites.length ? <div className="mt-1 text-[13px]"><Cites cites={fuelUseLine(plant).cites} color={ARC.steelDim} /></div> : null}
      </Panel>
      <Panel title="Core ΔT, this shift">
        {last.length > 1 ? (
          <Strip pts={last.map((h) => h.dT)} />
        ) : (
          <p className="ps-note">Run Reactor Control and the last minute of it shows here.</p>
        )}
      </Panel>
      </div>
    </div>
  );
}

/** The last minute of the run: a plain trace with its lowest and highest reading written out. */
function Strip({ pts }: { pts: number[] }) {
  const lo = Math.min(...pts);
  const hi = Math.max(...pts);
  return (
    <div className="mt-2">
      <svg viewBox="0 0 300 60" preserveAspectRatio="none" className="block h-20 w-full" style={{ background: ARC.ground }} role="img" aria-label={`Core temperature rise from ${lo.toFixed(1)} to ${hi.toFixed(1)} degrees.`}>
        <polyline fill="none" stroke={ARC.pipe} strokeWidth={2} vectorEffect="non-scaling-stroke" points={pts.map((v, i) => `${(i / (pts.length - 1)) * 300},${55 - ((v - lo) / Math.max(hi - lo, 0.5)) * 50}`).join(" ")} />
      </svg>
      <p className="ps-note">Lowest {lo.toFixed(1)} °C, highest {hi.toFixed(1)} °C, now {pts[pts.length - 1].toFixed(1)} °C.</p>
    </div>
  );
}
