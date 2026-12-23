/**
 * The old classroom k: a straight line through made-up slopes. No screen shows it any more (23 December 2026). The frozen
 * sim still scores a day with it, so it stays exported. For a real k, use runOf() in neutrons/model.ts.
 * The lessons that lived here are in academy/lessons.ts.
 */
import type { DesignScale, PlantDesign } from "./plant";

export interface KeffLadder {
  kInf: number;
  kRod: number;
  kAsm: number;
  kCore: number;
  pnlRod: number;
  pnlAsm: number;
  pnlCore: number;
  note: string;
}

export function computeKeff(p: PlantDesign): KeffLadder {
  const m = Math.max(0.5, Math.min(1.3, p.flow / 100));
  let kInf = 0.95 + (p.enrich - 3.0) * 0.06;
  kInf *= 0.92 + 0.08 * m;
  kInf -= p.burnupMWd_kg * (p.type === "msr" ? 0.002 : 0.0045);
  if (p.type === "bwr") kInf *= 0.97;
  if (p.type === "pebble") kInf *= 1.02;
  if (p.type === "msr") kInf *= 1.01;
  kInf = Math.max(0.7, Math.min(1.45, kInf));

  const pnlRod = 1; // mirrored edges: nothing leaks
  const pnlAsm = 0.985;
  let pnlCore = p.sizeClass === 0 ? 0.9 : p.sizeClass === 2 ? 0.97 : 0.94;
  if (p.reflector) pnlCore = Math.min(0.99, pnlCore + 0.025);
  if (p.fullCore) pnlCore = Math.min(0.99, pnlCore + 0.02);

  let note = "Teaching proxy — not OpenMC. ";
  if (p.depletion && p.burnupMWd_kg > 0) note += `Depletion ON: burnup ${p.burnupMWd_kg} MWd/kgU poisons k∞. `;
  else if (p.burnupMWd_kg > 0) note += "Burnup slider active. ";
  else note += "Fresh fuel assumed. ";
  if (p.type === "msr") note += "MSR: xenon leaves in the off-gas — burnup poison on this card is lighter. ";
  if (p.type === "pebble") note += "Pebble: TRISO / graphite spectrum. ";
  if (p.type === "bwr") note += "BWR: voided moderator, smaller ΔT. ";
  note += p.fullCore ? "Full-core lattice; shuffle can raise local Fq." : "Uniform core assumption.";

  return {
    kInf,
    kRod: kInf * pnlRod,
    kAsm: kInf * pnlAsm,
    kCore: kInf * pnlCore,
    pnlRod,
    pnlAsm,
    pnlCore,
    note,
  };
}

export function kAt(p: PlantDesign, scale: DesignScale) {
  const k = computeKeff(p);
  return scale === "rod" ? k.kRod : scale === "assembly" ? k.kAsm : k.kCore;
}

export { generateOpenMCPython, downloadOpenMC } from "./openmcExport";
