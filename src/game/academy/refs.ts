/** Where the Academy's numbers come from. Keys are cited in physics.ts and curriculum.ts and shown on each topic. */
export type Ref = { title: string; url: string };

export const REFS = {
  DOE1: { title: "DOE-HDBK-1019/1-93, Nuclear Physics and Reactor Theory, Vol. 1", url: "https://www.navsea.navy.mil/Portals/103/Documents/NNPTC/Radiation/doe_reactor_theory_v1.pdf" },
  DOE2: { title: "DOE-HDBK-1019/2-93, Nuclear Physics and Reactor Theory, Vol. 2", url: "http://large.stanford.edu/courses/2013/ph241/waisberg1/docs/h1019v2.pdf" },
  WTSM21: { title: "NRC Westinghouse Technology Systems Manual §2.1, Reactor Physics", url: "https://www.nrc.gov/docs/ML1122/ML11223A366.pdf" },
  WTSM22: { title: "NRC Westinghouse Technology Systems Manual §2.2, Power Distribution Limits", url: "https://www.nrc.gov/docs/ML1122/ML11223A208.pdf" },
  WTSM32: { title: "NRC Westinghouse Technology Systems Manual §3.2, Reactor Coolant System", url: "https://www.nrc.gov/docs/ML1122/ML11223A213.pdf" },
  WTSM81: { title: "NRC Westinghouse Technology Systems Manual §8.1, Rod Control", url: "https://www.nrc.gov/docs/ML1122/ML11223A252.pdf" },
  HRTD14: { title: "NRC HRTD Ch. 14: PWR axial xenon oscillations (~30 h period)", url: "https://www.nrc.gov/docs/ML1125/ML11251A047.pdf" },
  CATAWBA: { title: "Catawba UFSAR App. 4A, core design tables (3411 MWt)", url: "https://www.nrc.gov/docs/ML1918/ML19189A287.pdf" },
  WATTSBAR: { title: "Watts Bar UFSAR Table 4.1-1 (WBN-2 and McGuire)", url: "https://www.nrc.gov/docs/ML2032/ML20323A311.pdf" },
  SALEM: { title: "Salem UFSAR Tables 4.3-2 and 4.3-3", url: "https://www.nrc.gov/docs/ML1704/ML17046A338.pdf" },
  TS_FQ: { title: "Turkey Point ITS 3.2: F_Q(Z) heat flux and F_ΔH enthalpy rise hot channel factors", url: "https://www.nrc.gov/docs/ML2208/ML22089A205.pdf" },
  SFP: { title: "NRC Standard Technical Specifications: fuel pool water level ≥ 23 ft over irradiated fuel", url: "https://www.nrc.gov/docs/ML2021/ML20217G281.pdf" },
  INSAG10: { title: "IAEA INSAG-10, Defence in Depth in Nuclear Safety (four barriers)", url: "https://www-pub.iaea.org/MTCD/Publications/PDF/Pub1013e_web.pdf" },
  KEEPIN: { title: "Keepin six-group U-235 delayed-neutron data (NENE 2024 compilation)", url: "https://www.djs.si/nene2024proceedings/pdf/NENE2024_112.pdf" },
  XE135: { title: "Xenon-135: half-life 9.14 h (ENSDF); DOE prints 9.10 h", url: "https://en.wikipedia.org/wiki/Xenon-135" },
  WAYWIGNER: { title: "Decay heat and the Way–Wigner approximation", url: "https://en.wikipedia.org/wiki/Decay_heat" },
  ZIRC: { title: "Zirconium alloys: 0.18 b thermal absorption (iron 2.4 b)", url: "https://en.wikipedia.org/wiki/Zircaloy" },
  OPENMC: { title: "OpenMC documentation: batches, survival biasing, Russian roulette", url: "https://docs.openmc.org/en/latest/io_formats/settings.html" },
  CHERENKOV: { title: "DOE Office of Nuclear Energy: Cherenkov radiation explained", url: "https://www.energy.gov/ne/articles/cherenkov-radiation-explained" },
  BEAVRS: { title: "MIT BEAVRS benchmark (the outage's core map and boron letdown)", url: "https://github.com/mit-crpg/BEAVRS" },
  OPENMC_RUN: { title: "This game's OpenMC runs: 60 cases of the four teaching plants, ENDF/B-VIII.0 (reference/openmc/)", url: "https://github.com/JawhnnyB/coffee-criticality/tree/main/reference/openmc" },
} as const satisfies Record<string, Ref>;

export type RefKey = keyof typeof REFS;
