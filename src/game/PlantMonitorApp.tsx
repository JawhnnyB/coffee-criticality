/**
 * Plant Monitor: the passive board, day and night. Live from the day's run (nightwatch/monitor.ts).
 * When something is wrong its tile flashes, and so do its taskbar tab and desktop icon.
 */
import type { CSSProperties } from "react";
import { ARC } from "./arcadePalette";
import type { GameState } from "./sim";
import { siteKind } from "./plantLoops";
import { monitorState } from "./nightwatch/monitor";
import { nightsDone } from "./nightwatch/progress";

const MONO: CSSProperties = { fontFamily: "var(--font-mono, monospace)" };

export function PlantMonitorApp({ s }: { s: GameState }) {
  const site = siteKind(s.plant);
  const st = monitorState(site, s.run, s.minutes);
  const hour = (s.minutes / 60) % 24;
  const hist = s.run.history.slice(-60);
  const done = nightsDone(s.flags);
  return (
    <div className="plant-screen app-pad" data-testid="app-monitor" style={MONO}>
      <style>{`@keyframes pmflash { 0%,49% { background: ${ARC.red}; color: ${ARC.ground} } 50%,100% { background: ${ARC.graphiteMid}; color: ${ARC.steel} } }`}</style>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 12, alignItems: "baseline" }}>
        <span style={{ fontSize: 16, color: ARC.steel }}>PLANT MONITOR · UNIT 1</span>
        <span data-testid="pm-shift">{st.shift.toUpperCase()} SHIFT</span>
        <span role="status">{st.alarms.length ? `${st.alarms.length} ALARM${st.alarms.length > 1 ? "S" : ""}` : "ALL NORMAL"}</span>
      </div>

      {/* 24 hours: night shaded, now marked. */}
      <div style={{ position: "relative", height: 20, margin: "8px 0", background: ARC.graphiteMid }} aria-label="Day and night" data-testid="pm-day">
        <div style={{ position: "absolute", left: 0, width: `${(6 / 24) * 100}%`, top: 0, bottom: 0, background: ARC.graphiteDeep }} />
        <div style={{ position: "absolute", left: `${(22 / 24) * 100}%`, right: 0, top: 0, bottom: 0, background: ARC.graphiteDeep }} />
        <div style={{ position: "absolute", left: `${(hour / 24) * 100}%`, top: -2, bottom: -2, width: 2, background: ARC.steel }} />
        {[0, 6, 12, 18].map((h) => (
          <span key={h} style={{ position: "absolute", left: `${(h / 24) * 100}%`, top: 1, fontSize: 13, lineHeight: "18px", paddingLeft: 2, color: ARC.steel }}>
            {String(h).padStart(2, "0")}
          </span>
        ))}
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(190px, 1fr))", gap: 4, marginTop: 14 }}>
        <div data-testid="pm-tile-trip" role="status" aria-label={st.tripped ? "Reactor trip, alarm" : "Reactor trip, normal"} style={{ padding: "4px 6px", border: `1px solid ${ARC.graphiteMid}`, animation: st.tripped ? "pmflash 0.8s infinite" : undefined }}>
          <div style={{ fontSize: 13 }}>{st.tripped ? "▲ " : ""}REACTOR TRIP</div>
          <div style={{ fontSize: 16 }}>{st.tripped ? "TRIPPED" : "NORMAL"}</div>
        </div>
        {st.values.map(({ m, v, alarm }) => (
          <div key={m.id} data-testid={`pm-tile-${m.id}`} data-alarm={alarm ? "1" : "0"} role="status" aria-label={alarm ? `${m.label}, alarm` : m.label} style={{ padding: "4px 6px", border: `1px solid ${ARC.graphiteMid}`, animation: alarm ? "pmflash 0.8s infinite" : undefined }}>
            <div style={{ fontSize: 13, opacity: 0.9 }}>{alarm ? "▲ " : ""}{m.label.toUpperCase()}</div>
            <div style={{ fontSize: 16 }}>{m.ratio ? `×${v.toFixed(1)} normal` : `${v.toFixed(m.digits)} ${m.unit}`}</div>
          </div>
        ))}
      </div>

      {hist.length > 1 ? (
        <svg viewBox="0 0 300 50" width="100%" style={{ maxWidth: 420, marginTop: 10, background: ARC.graphiteDeep }} aria-label="Core ΔT, last run">
          <polyline
            fill="none"
            stroke={ARC.pipe}
            strokeWidth={1.5}
            points={hist.map((h, i) => `${(i / (hist.length - 1)) * 296 + 2},${48 - Math.min(46, Math.max(0, (h.dT / Math.max(1, ...hist.map((x) => x.dT))) * 44))}`).join(" ")}
          />
          <text x={296} y={46} fontSize={10} textAnchor="end" fill={ARC.steel}>
            CORE ΔT, LAST RUN
          </text>
        </svg>
      ) : null}
      <p style={{ fontSize: "var(--text-small)", marginTop: 10 }}>
        Alarms here: a reactor trip, core ΔT above its band, power above 104%. Night Watch: {done} of 5 nights watched.
      </p>
    </div>
  );
}

/** The same board, small, in the corner of a day shift. It does not take clicks. */
export function CornerMonitor({ s, calm }: { s: GameState; calm?: boolean }) {
  const st = monitorState(siteKind(s.plant), s.run, s.minutes);
  const alarm = st.alarms.length > 0;
  return (
    <aside
      data-testid="corner-monitor"
      className="pointer-events-none absolute left-2 top-2 z-20"
      style={{ ...MONO, width: 158, padding: "4px 6px", background: "rgba(16,12,20,0.92)", color: ARC.steel, border: `2px solid ${ARC.graphiteMid}`, lineHeight: 1.35, fontSize: 13 }}
    >
      <style>{`@keyframes pmflash { 0%,49% { background: ${ARC.red}; color: ${ARC.ground} } 50%,100% { background: ${ARC.graphiteMid}; color: ${ARC.steel} } }`}</style>
      <div style={{ color: ARC.steel }}>MONITOR · {st.shift.toUpperCase()}</div>
      <div data-testid="corner-monitor-state" style={{ animation: alarm && !calm ? "pmflash 0.8s infinite" : undefined }}>
        {alarm ? `${st.alarms.length} ALARM` : "ALL NORMAL"} · {Math.round(st.power)}%
      </div>
    </aside>
  );
}
