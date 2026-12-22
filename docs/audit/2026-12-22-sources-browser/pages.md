# Where every number is printed (22 December 2026, Claude)

The owner asked for the page beside every number. Each citation in the Academy, and in "How real is this?", now names the page printed on the document. The list below is made from `src/game/academy/curriculum.ts`.

## How the pages were read

- The documents were opened with the web reader on 22 December, or on 12 December for the fact check (`docs/audit/2026-12-12-facts/`). The workspace itself can't download from nrc.gov, energy.gov, osti.gov or ecfr.gov, so nobody has turned the PDF's pages by eye here. **Before a release, spot-check a few against the real PDFs.**
- DOE handbook pages were settled against a page-by-page copy (tpub.com), where each web page is one handbook page with its number on it. Two readings of the PDF disagreed by one page for the delayed-neutron table; the page-by-page copy says NP-04 p. 12. `scripts/academy-curriculum.test.mjs` checks that every DOE page opens the PDF at the matching place.
- Catawba and Salem number the pages inside each table ("page 1 of 2"), so the table number comes first.

## Numbers that changed to match the page

| Number | Was | Now | Why |
|---|---|---|---|
| Neutrons per fission, U-235 | 2.42–2.44 | 2.42–2.43 | DOE prints 2.42, the NRC manual 2.43 |
| β, Pu-239 | 0.0020–0.0021 | 0.0020 | DOE prints 0.00200 |
| β_eff, PWR | 0.006–0.007 → 0.004–0.0055 | 0.0055–0.0070 → 0.0040–0.0060 | Catawba Table 4-5 |
| Decay heat after a day | 0.5% | 0.4% | the page cited prints 0.4% |

## Citations that moved

The old source did not print the number, so the citation now goes to one that does: operating pressure (was the RCS manual, which prints only the design pressure), equilibrium xenon (was Salem), cylinder buckling and Fick's law (were DOE Vol. 2, which has neither), full rod travel, late-cycle MTC, average linear heat rate, Xe-135 half-life (was Wikipedia, now the national data file).

## Not printed on any page that was opened

These are marked "≈ approx." in the game and say so: f with and without boron (DOE's own example gives 0.932), η for reactor fuel, the short form of P_NL, the period above $1, k∞ of a fresh lattice, large-PWR leakage, migration area, and the size of the xenon peak. The Way–Wigner coefficient is cited to a web page that shows it as a picture.

68 of 72 numbers name a page.

| Topic | Number | Value in the game | Page |
|---|---|---|---|
| Where the heat comes from | Energy per fission (recoverable) | ≈ 200 MeV | DOE Vol. 1, NP-01 p. 61 (PDF p. 82) |
| Where the heat comes from | Fragments' kinetic energy | 167 MeV | DOE Vol. 1, NP-01 p. 61 (PDF p. 82) |
| Where the heat comes from | Arrives later, by decay | 13 MeV (≈ 6.5%) | DOE Vol. 1, NP-01 p. 61 (PDF p. 82) |
| Where the heat comes from | Neutrons per fission ν, U-235 thermal | 2.42–2.43 | DOE Vol. 2, NP-03 p. 7 (PDF p. 31); NRC manual §2.1, p. 2.1-25 |
| Where the heat comes from | Mean energy of a prompt neutron | ≈ 2 MeV | DOE Vol. 2, NP-04 p. 12 (PDF p. 104) |
| A neutron's life: the six factors | k_eff | ε · p · f · η · P_FNL · P_TNL | DOE Vol. 2, NP-03 p. 10 (PDF p. 34) |
| A neutron's life: the six factors | ε, fast fission factor | ≈ 1.03 | DOE Vol. 2, NP-03 p. 3 (PDF p. 27) |
| A neutron's life: the six factors | f, thermal utilisation | ≈ 0.95 unborated, ≈ 0.88–0.92 with BOC boron | DOE Vol. 2, NP-03 p. 6 (PDF p. 30) |
| A neutron's life: the six factors | η, low-enriched fuel | ≈ 1.8–2.0 | DOE Vol. 2, NP-03 p. 7 (PDF p. 31) |
| A neutron's life: the six factors | k∞, fresh hot lattice | ≈ 1.3 | none: Usual range 1.25–1.4, set by enrichment and burnable absorber. |
| Size and leakage | P_NL (bare core) | ≈ 1 / (1 + M²B²) | DOE Vol. 2, NP-03 p. 9 (PDF p. 33) |
| Size and leakage | Cylinder buckling | B² = (2.405/R)² + (π/H)² | NRC Module 6, slide 21 |
| Size and leakage | Large PWR leakage | a few percent | none: Bare-core diffusion gives ~2%; reflector and power shape move it a little either way. |
| Size and leakage | Migration area M² | ≈ 60 cm² | none: An LWR lattice runs roughly 50–65 cm². |
| Critical, subcritical, and the startup | Reactivity | ρ = (k − 1)/k; 1 pcm = 10⁻⁵ | DOE Vol. 2, NP-03 p. 18 (PDF p. 42); DOE Vol. 2, NP-03 p. 19 (PDF p. 43) |
| Critical, subcritical, and the startup | Subcritical multiplication | M = 1/(1 − k) | DOE Vol. 2, NP-04 p. 2 (PDF p. 94) |
| Critical, subcritical, and the startup | Count rates | CR₁/CR₂ = (1 − k₂)/(1 − k₁) | DOE Vol. 2, NP-04 p. 5 (PDF p. 97) |
| Critical, subcritical, and the startup | Halving shutdown margin | doubles the counts | DOE Vol. 2, NP-04 p. 6 (PDF p. 98) |
| Delayed neutrons and the period | β, U-235 thermal | 0.0065 | DOE Vol. 2, NP-04 p. 12 (PDF p. 104); NENE 2024 paper, Table 1, p. 112.2 |
| Delayed neutrons and the period | β, Pu-239 | 0.0020 | DOE Vol. 2, NP-04 p. 12 (PDF p. 104) |
| Delayed neutrons and the period | β_eff, PWR (typical) | ≈ 0.0055–0.0070 BOC → 0.0040–0.0060 EOC | Catawba UFSAR, Table 4-5, page 1 of 2 |
| Delayed neutrons and the period | Generation time Λ, PWR | ≈ 16–32 µs | Catawba UFSAR, Table 4-5, page 1 of 2 |
| Delayed neutrons and the period | Stable period (small ρ) | τ ≈ (β − ρ)/(λ_eff ρ), λ_eff 0.1 /s rising | DOE Vol. 2, NP-04 p. 16 (PDF p. 108); DOE Vol. 2, NP-04 p. 14 (PDF p. 106) |
| Delayed neutrons and the period | Above $1 | τ ≈ Λ/(ρ − β) | DOE Vol. 2, NP-04 p. 16 (PDF p. 108) |
| Delayed neutrons and the period | Startup rate | SUR = 26.06/τ DPM | DOE Vol. 2, NP-04 p. 17 (PDF p. 109) |
| Delayed neutrons and the period | Fastest power fall after a trip | τ ≈ −80 s (−1/3 DPM) | DOE Vol. 2, NP-04 p. 32 (PDF p. 124) |
| Control rods | Full travel | 228 steps (142.5 in), 5/8 in per step | BEAVRS spec, p. 38; NRC manual §8.1, p. 8.1-4 |
| Control rods | Withdrawal order | A → B → C → D, ~100-step overlap; insert D → A | NRC manual §8.1, pp. 8.1-8 and 8.1-9 |
| Control rods | All rods inserted (typical) | ≈ 7,000–9,000 pcm | Catawba UFSAR, Table 4-7, page 1 of 1; Salem UFSAR, Table 4.3-3, page 1 of 1 |
| Control rods | Largest single bank | < 2,000 pcm | Salem UFSAR, Table 4.3-2, page 1 of 2 |
| Control rods | Rod alignment | within 12 steps of the group | NRC manual §2.2, p. 2.2-17 |
| Boron: the chemical shim | Boron worth (typical, HFP) | ≈ −7 to −10 pcm/ppm | Salem UFSAR, Table 4.3-2, page 1 of 2 |
| Boron: the chemical shim | Critical boron, BOC HFP eq. Xe (typical) | ≈ 1,000–1,300 ppm | Catawba UFSAR, Table 4-6, page 1 of 1 |
| Boron: the chemical shim | End of cycle | near 0 ppm | BEAVRS spec, Table 25, p. 73 |
| Boron: the chemical shim | BEAVRS cycle 1 HZP all rods out | 975 ppm | BEAVRS spec, Table 22, p. 65 |
| Temperature feedback | Doppler coefficient (typical) | ≈ −1 to −3 pcm/°F | Catawba UFSAR, Table 4-5, page 1 of 2; NRC manual §2.1, Figure 2.1-5, p. 2.1-10 |
| Temperature feedback | MTC, BOC HFP (typical) | ≈ 0 to −10 pcm/°F | Catawba UFSAR, Table 4-5, page 1 of 2 |
| Temperature feedback | MTC, EOC HFP (typical) | ≈ −25 to −45 pcm/°F | Catawba UFSAR, Table 4-5, page 1 of 2; Salem UFSAR, Table 4.3-2, page 1 of 2 |
| Temperature feedback | Power defect | ≈ 1,000–1,500 pcm BOC; 2,000–3,000 EOC | Salem UFSAR, Table 4.3-3, page 1 of 1 |
| Xenon and samarium | I-135 half-life | 6.57 h | DOE Vol. 2, NP-03 p. 35 (PDF p. 59) |
| Xenon and samarium | Xe-135 half-life | 9.14 h (DOE prints 9.10) | ENSDF Xe-135, p. 1 (PDF p. 1); DOE Vol. 2, NP-03 p. 35 (PDF p. 59) |
| Xenon and samarium | Xe-135 absorption | ≈ 2.6 × 10⁶ b | DOE Vol. 2, NP-03 p. 35 (PDF p. 59) |
| Xenon and samarium | Equilibrium xenon worth (typical PWR) | ≈ 2,500–3,000 pcm | NRC §2.1, 2011 file, PDF p. 40 (PDF p. 40) |
| Xenon and samarium | Peak after a trip | ≈ 8–11 h later | DOE Vol. 2, NP-03 p. 38 (PDF p. 62); NRC manual §2.1, p. 2.1-17 |
| Xenon and samarium | Peak size after a trip | ≈ 1.5–2.5× equilibrium | none: Grows with the flux before the trip; this diagram gives about 2.2×. |
| Xenon and samarium | Axial xenon oscillation, large PWR | ≈ 30 h period | NRC training Ch. 14, p. 14-3 |
| Xenon and samarium | Pm-149 half-life; Sm-149 | 53.1 h; stable | DOE Vol. 2, NP-03 p. 44 (PDF p. 68) |
| Xenon and samarium | Equilibrium samarium worth | ≈ 650 pcm | NRC manual §2.1, p. 2.1-17 |
| Heat has to leave | Core power (4-loop) | 3,411 MWt | Catawba UFSAR, Table 4-1 item 1, page 1 of 3 |
| Heat has to leave | Pressure | 15.5 MPa (2250 psia) | NRC US-EPR slides, PDF p. 8 (PDF p. 8); INL handbook, p. 27 (PDF p. 39) |
| Heat has to leave | T_cold / T_hot | ≈ 292 °C / ≈ 325 °C | Catawba UFSAR, Table 4-1 items 14 and 15, page 1 of 3 |
| Heat has to leave | Vessel flow | ≈ 17,500–18,250 kg/s | Catawba UFSAR, Table 4-1 item 9, page 1 of 3 |
| Heat has to leave | Average linear heat rate | ≈ 17.8 kW/m (5.44 kW/ft) | Catawba UFSAR, Table 4-1 item 22, page 2 of 3; NRC manual §2.2, p. 2.2-11 |
| Heat has to leave | Steam pressure | ≈ 6–7 MPa | NRC manual §3.2, Table 3.2-7, p. 3.2-31 (PDF p. 35) |
| Four ways heat leaves | PWR pressure | 15.5 MPa (2250 psia) | NRC US-EPR slides, PDF p. 8 (PDF p. 8); INL handbook, p. 27 (PDF p. 39) |
| Four ways heat leaves | BWR pressure | ≈ 7 MPa (about 1,000 psi) | INL handbook, p. 34 (PDF p. 46) |
| Decay heat | Way–Wigner | P/P₀ ≈ 0.0622 [t^−0.2 − (t + T)^−0.2] | Wikipedia, a web page, no page numbers |
| Decay heat | At shutdown | ≈ 6–7% | DOE Heat Transfer, HT-02 p. 52; DOE Vol. 2, NP-04 p. 33 (PDF p. 125) |
| Decay heat | After 1 hour | ≈ 1–1.5% | DOE Vol. 2, NP-04 p. 33 (PDF p. 125); Wikipedia, a web page, no page numbers |
| Decay heat | After 1 day / 1 week | ≈ 0.4% / ≈ 0.2% | Wikipedia, a web page, no page numbers |
| Peaking and thermal limits | F_Q(Z) limit (typical) | ≈ 2.32–2.5 | NRC manual §2.2, p. 2.2-11 |
| Peaking and thermal limits | F_ΔH limit (typical) | ≈ 1.49–1.65 | NRC manual §2.2, p. 2.2-15; Salem UFSAR, Table 4.3-2, page 1 of 2 |
| Peaking and thermal limits | Peak linear heat basis | 13.6 kW/ft (44.6 kW/m) | NRC manual §2.2, p. 2.2-9 |
| Peaking and thermal limits | DNBR limit | correlation-specific: 1.30 W-3, 1.17 WRB-1 | NRC manual §2.2, pp. 2.2-6 and 2.2-7 |
| Peaking and thermal limits | Tech spec names | TS 3.2.1 F_Q(Z), TS 3.2.2 F_ΔH | Turkey Point TS, pp. 3/4 2-3 and 3/4 2-9 |
| Barriers, the pool, and the blue glow | US three barriers | clad, RCS pressure boundary, containment | NRC manual §3.2, pp. 3.2-2 and 3.2-3 (PDF p. 6) |
| Barriers, the pool, and the blue glow | IAEA four | adds the fuel matrix | IAEA INSAG-10, paragraph 32, p. 8 |
| Barriers, the pool, and the blue glow | Spent fuel pool level | ≥ 23 ft over irradiated fuel | NRC standard TS, LCO 3.7.1, p. 3.7.1-1 |
| Barriers, the pool, and the blue glow | Cherenkov in a pool | mostly Compton electrons from gammas | DOE article, a web page, no page numbers; DOE Vol. 1, NP-01 p. 66 (PDF p. 87) |
| How engineers calculate a core | Fick's law | J = −D ∇φ | NRC Module 6, slide 7 |
| How engineers calculate a core | Monte Carlo error | σ ∝ 1/√N (active batches) | OpenMC guide, §7.2.1 |
| How engineers calculate a core | Inactive batches | 50–100 for small models, hundreds for large | OpenMC guide, §7.2.2 |
