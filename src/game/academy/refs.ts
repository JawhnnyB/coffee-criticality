/**
 * Where the game's numbers come from. Every number on a topic cites one of these with the page it is printed on
 * (curriculum.ts), and the in-game browser has a page for each (browser/pages.ts).
 *
 * Pages are the numbers printed on the document's own pages, as a reader would look them up. `pdf` on a citation is the
 * page the PDF itself opens at, which is higher because of covers and contents. Where a page was read is logged in
 * docs/audit/2026-12-22-sources-browser/pages.md.
 */
export type Ref = {
  title: string;
  /** What a citation calls it. */
  short: string;
  publisher: string;
  url: string;
  /** A PDF can open at a page. A web page has none. */
  kind: "pdf" | "web";
  /** How to find a page in it, when that needs saying. */
  pages?: string;
};

export const REFS = {
  DOE1: {
    title: "DOE Fundamentals Handbook: Nuclear Physics and Reactor Theory, Volume 1 (DOE-HDBK-1019/1-93)",
    short: "DOE Vol. 1",
    publisher: "U.S. Department of Energy",
    url: "https://www.osti.gov/servlets/purl/10144941",
    kind: "pdf",
    pages: "Pages restart in each module. NP-01 p. 61 is page 61 of module 1.",
  },
  DOE2: {
    title: "DOE Fundamentals Handbook: Nuclear Physics and Reactor Theory, Volume 2 (DOE-HDBK-1019/2-93)",
    short: "DOE Vol. 2",
    publisher: "U.S. Department of Energy",
    url: "https://www.energy.gov/sites/default/files/2026-04/DOE-HDBK-1019-93_VOL2.pdf",
    kind: "pdf",
    pages: "Pages restart in each module. NP-03 is module 3 (nuclear parameters), NP-04 is module 4 (reactor operations).",
  },
  DOEHT: {
    title: "DOE Fundamentals Handbook: Thermodynamics, Heat Transfer, and Fluid Flow, Volume 2 (DOE-HDBK-1012/2-92)",
    short: "DOE Heat Transfer",
    publisher: "U.S. Department of Energy (page copy hosted by tpub.com)",
    url: "https://nuclearpowertraining.tpub.com/h1012v2/css/Decay-Heat-74.htm",
    kind: "web",
    pages: "HT-02 is module 2. The link is that one page.",
  },
  WTSM21: { title: "Westinghouse Technology Systems Manual, Section 2.1: Reactor Physics Review", short: "NRC manual §2.1", publisher: "U.S. Nuclear Regulatory Commission", url: "https://www.nrc.gov/docs/ml1122/ml11223a207.pdf", kind: "pdf", pages: "Pages carry the section number: 2.1-17 is page 17 of Section 2.1." },
  WTSM21B: { title: "Westinghouse Technology Manual, Section 2.1: Reactor Physics (2011 file, no printed page numbers)", short: "NRC §2.1, 2011 file", publisher: "U.S. Nuclear Regulatory Commission", url: "https://www.nrc.gov/docs/ML1122/ML11223A366.pdf", kind: "pdf", pages: "Nothing is printed on its pages, so the number is the PDF's own page count." },
  WTSM22: { title: "Westinghouse Technology Systems Manual, Section 2.2: Power Distribution Limits", short: "NRC manual §2.2", publisher: "U.S. Nuclear Regulatory Commission", url: "https://www.nrc.gov/docs/ML1122/ML11223A208.pdf", kind: "pdf", pages: "Pages carry the section number: 2.2-11 is page 11 of Section 2.2." },
  WTSM32: { title: "Westinghouse Technology Systems Manual, Section 3.2: Reactor Coolant System", short: "NRC manual §3.2", publisher: "U.S. Nuclear Regulatory Commission", url: "https://www.nrc.gov/docs/ML1122/ML11223A213.pdf", kind: "pdf", pages: "Pages carry the section number: 3.2-31 is page 31 of Section 3.2." },
  WTSM81: { title: "Westinghouse Technology Systems Manual, Section 8.1: Rod Control System", short: "NRC manual §8.1", publisher: "U.S. Nuclear Regulatory Commission", url: "https://www.nrc.gov/docs/ML1122/ML11223A252.pdf", kind: "pdf", pages: "Pages carry the section number: 8.1-4 is page 4 of Section 8.1." },
  HRTD14: { title: "NRC training manual, Chapter 14: PWR axial xenon oscillations", short: "NRC training Ch. 14", publisher: "U.S. Nuclear Regulatory Commission", url: "https://www.nrc.gov/docs/ML1125/ML11251A047.pdf", kind: "pdf" },
  NRCDIFF: { title: "Fundamentals of Nuclear Engineering, Module 6: Neutron Diffusion (J. H. Bickel)", short: "NRC Module 6", publisher: "U.S. Nuclear Regulatory Commission", url: "https://www.nrc.gov/docs/ml1214/ml12142a086.pdf", kind: "pdf", pages: "A slide deck, cited by slide number." },
  USEPR: { title: "U.S. EPR Reactor Coolant System slides (ML11220A221)", short: "NRC US-EPR slides", publisher: "U.S. Nuclear Regulatory Commission document library", url: "https://www.nrc.gov/docs/ML1122/ML11220A221.pdf", kind: "pdf", pages: "Cited by the PDF's own page count." },
  INL: { title: "Reactor Fundamentals Handbook (INL/EXT-19-53301)", short: "INL handbook", publisher: "Idaho National Laboratory", url: "https://www.osti.gov/servlets/purl/1615634", kind: "pdf" },
  CATAWBA: { title: "Catawba Nuclear Station UFSAR, Appendix 4A: core design tables", short: "Catawba UFSAR", publisher: "Duke Energy, filed with the NRC", url: "https://www.nrc.gov/docs/ML1918/ML19189A287.pdf", kind: "pdf", pages: "The file is a set of tables, and each table counts its own pages. Look for the table number first." },
  WATTSBAR: { title: "Watts Bar Nuclear Plant UFSAR, Table 4.1-1 (Watts Bar 2 beside McGuire)", short: "Watts Bar UFSAR", publisher: "Tennessee Valley Authority, filed with the NRC", url: "https://www.nrc.gov/docs/ML2032/ML20323A311.pdf", kind: "pdf" },
  SALEM: { title: "Salem Generating Station UFSAR, Section 4.3: nuclear design tables", short: "Salem UFSAR", publisher: "PSEG Nuclear, filed with the NRC", url: "https://www.nrc.gov/docs/ML1704/ML17046A338.pdf", kind: "pdf", pages: "Each table counts its own pages. Look for the table number first." },
  TS_FQ: { title: "Turkey Point improved Technical Specifications, Section 3.2: power distribution limits", short: "Turkey Point TS", publisher: "Florida Power & Light, filed with the NRC", url: "https://www.nrc.gov/docs/ML2208/ML22089A205.pdf", kind: "pdf", pages: "The pages are marked-up copies of the older specification, so they carry its numbers (3/4 2-3)." },
  SFP: { title: "Standard Technical Specifications for a spent fuel pool, LCO 3.7.1: fuel pool water level", short: "NRC standard TS", publisher: "U.S. Nuclear Regulatory Commission", url: "https://www.nrc.gov/docs/ML2021/ML20217G281.pdf", kind: "pdf" },
  INSAG10: { title: "INSAG-10: Defence in Depth in Nuclear Safety", short: "IAEA INSAG-10", publisher: "International Atomic Energy Agency", url: "https://www-pub.iaea.org/MTCD/Publications/PDF/Pub1013e_web.pdf", kind: "pdf" },
  KEEPIN: { title: "Six-group delayed-neutron data for U-235 (Keepin), in a NENE 2024 paper", short: "NENE 2024 paper", publisher: "Nuclear Society of Slovenia", url: "https://www.djs.si/nene2024proceedings/pdf/NENE2024_112.pdf", kind: "pdf" },
  XE135: { title: "Xenon-135 decay data (ENSDF)", short: "ENSDF Xe-135", publisher: "National Nuclear Data Center, Brookhaven", url: "https://www.nndc.bnl.gov/ensnds/135/Cs/beta_decay_9.14_h.pdf", kind: "pdf" },
  WAYWIGNER: { title: "Decay heat", short: "Wikipedia", publisher: "Wikipedia", url: "https://en.wikipedia.org/wiki/Decay_heat", kind: "web" },
  ZIRC: { title: "Zirconium alloys", short: "Wikipedia", publisher: "Wikipedia", url: "https://en.wikipedia.org/wiki/Zircaloy", kind: "web" },
  OPENMC: { title: "OpenMC User's Guide, Chapter 7: Execution Settings", short: "OpenMC guide", publisher: "The OpenMC project", url: "https://docs.openmc.org/en/latest/usersguide/settings.html", kind: "web", pages: "A web page, cited by section number." },
  CHERENKOV: { title: "Cherenkov Radiation, Explained", short: "DOE article", publisher: "U.S. Department of Energy, Office of Nuclear Energy", url: "https://www.energy.gov/ne/articles/cherenkov-radiation-explained", kind: "web" },
  BEAVRS: { title: "BEAVRS benchmark specification 2.0.2 (the outage's core map and boron letdown)", short: "BEAVRS spec", publisher: "MIT Computational Reactor Physics Group", url: "https://bpb-us-e1.wpmucdn.com/sites.mit.edu/dist/9/643/files/2024/07/BEAVRS_2.0.2_spec.pdf", kind: "pdf" },
  OPENMC_RUN: { title: "This game's own OpenMC runs of the four teaching plants (ENDF/B-VIII.0)", short: "Our OpenMC runs", publisher: "This game, reference/openmc/ in its repository", url: "https://github.com/JawhnnyB/coffee-criticality/tree/main/reference/openmc", kind: "web", pages: "Our own calculation, not a published document. summary.csv lists every case." },
  // What real machines measured, set beside our own runs (openmcChecked.ts). Read 31 December 2026.
  ORNL4233: { title: "Zero-Power Physics Experiments on the Molten-Salt Reactor Experiment (ORNL-4233, 1968)", short: "ORNL-4233", publisher: "Oak Ridge National Laboratory", url: "https://www.osti.gov/servlets/purl/4558029", kind: "pdf" },
  TECDOC1382: { title: "Evaluation of High Temperature Gas Cooled Reactor Performance: Benchmark Analysis Related to Initial Testing of the HTTR and HTR-10 (IAEA-TECDOC-1382), Chapter 4", short: "IAEA-TECDOC-1382", publisher: "International Atomic Energy Agency", url: "https://www-pub.iaea.org/MTCD/Publications/PDF/te_1382_web/TE_1382_Part2.pdf", kind: "pdf" },
  // The Radiation app and the Pennsylvania figures (radiation.ts, region.ts). Read 22 December 2026.
  CFR20: { title: "10 CFR Part 20: Standards for Protection Against Radiation", short: "10 CFR 20", publisher: "U.S. Nuclear Regulatory Commission", url: "https://www.ecfr.gov/current/title-10/chapter-I/part-20", kind: "web", pages: "A web page, cited by section number." },
  // The safety analysis (safety/cases.ts). Rules read 27 December 2026; the NRC proposed changes to 50.46 and 50.68 in July 2026.
  GDC: { title: "10 CFR Part 50, Appendix A: General Design Criteria for Nuclear Power Plants", short: "General Design Criteria", publisher: "U.S. Nuclear Regulatory Commission, hosted by Cornell Law School", url: "https://www.law.cornell.edu/cfr/text/10/appendix-A_to_part_50", kind: "web", pages: "A web page, cited by criterion number." },
  CFR5046: { title: "10 CFR 50.46: Acceptance criteria for emergency core cooling systems", short: "10 CFR 50.46", publisher: "U.S. Nuclear Regulatory Commission, hosted by Cornell Law School", url: "https://www.law.cornell.edu/cfr/text/10/50.46", kind: "web", pages: "A web page, cited by paragraph." },
  CFR5063: { title: "10 CFR 50.63: Loss of all alternating current power", short: "10 CFR 50.63", publisher: "U.S. Nuclear Regulatory Commission, hosted by Cornell Law School", url: "https://www.law.cornell.edu/cfr/text/10/50.63", kind: "web", pages: "A web page, cited by paragraph." },
  ASB92: { title: "Standard Review Plan 9.2.5 with Branch Technical Position ASB 9-2: Residual Decay Energy for Light-Water Reactors for Long-Term Cooling (July 1981)", short: "NRC ASB 9-2", publisher: "U.S. Nuclear Regulatory Commission", url: "https://www.nrc.gov/docs/ML0523/ML052350549.pdf", kind: "pdf", pages: "Pages carry the section number: 9.2.5-9 is page 9 of Section 9.2.5." },
  CFR5068: { title: "10 CFR 50.68: Criticality accident requirements", short: "10 CFR 50.68", publisher: "U.S. Nuclear Regulatory Commission, hosted by Cornell Law School", url: "https://www.law.cornell.edu/cfr/text/10/50.68", kind: "web", pages: "A web page, cited by paragraph." },
  IN9332: { title: "Information Notice 93-32: Nonconservative inputs for boron dilution event analysis", short: "NRC IN 93-32", publisher: "U.S. Nuclear Regulatory Commission", url: "https://www.nrc.gov/reading-rm/doc-collections/gen-comm/info-notices/1993/in93032.html", kind: "web" },
  RIATMI: { title: "Rod ejection accidents in a PWR, worked with the PARCS code for Three Mile Island 1 (ML020430129)", short: "NRC rod ejection study", publisher: "Brookhaven National Laboratory for the U.S. Nuclear Regulatory Commission", url: "https://www.nrc.gov/docs/ML0204/ML020430129.pdf", kind: "pdf" },
  RG1236: { title: "Letter on Regulatory Guide 1.236: control rod ejection and rod drop accidents (July 2020)", short: "NRC letter on RG 1.236", publisher: "Advisory Committee on Reactor Safeguards, U.S. Nuclear Regulatory Commission", url: "https://www.nrc.gov/docs/ML2020/ML20204A985.pdf", kind: "pdf" },
  CPFSAR: { title: "Comanche Peak final safety analysis report, Chapter 15: accident analysis", short: "Comanche Peak FSAR", publisher: "Plant owner, filed with the NRC", url: "https://www.nrc.gov/docs/ML1618/ML16180A430.pdf", kind: "pdf" },
  EPAUNITS: { title: "Radiation Terms and Units", short: "EPA units", publisher: "U.S. Environmental Protection Agency", url: "https://www.epa.gov/radiation/radiation-terms-and-units", kind: "web" },
  EPABASICS: { title: "Radiation Basics", short: "EPA basics", publisher: "U.S. Environmental Protection Agency", url: "https://www.epa.gov/radiation/radiation-basics", kind: "web" },
  NRCTYPES: { title: "Science 101: What Are the Different Types of Radiation?", short: "NRC Science 101", publisher: "U.S. Nuclear Regulatory Commission", url: "https://www.nrc.gov/education-regulatory-research/the-student-corner/science-101/what-are-the-different-types-of-radiation", kind: "web" },
  NRCDOSES: { title: "Doses in Our Daily Lives", short: "NRC daily doses", publisher: "U.S. Nuclear Regulatory Commission", url: "https://www.nrc.gov/about-nrc/radiation/around-us/doses-daily-lives", kind: "web" },
  OSHAHVL: { title: "Ionizing Radiation: Shielding Layer Examples", short: "OSHA shielding table", publisher: "U.S. Occupational Safety and Health Administration", url: "https://osha.gov/ionizing-radiation/introduction/shielding-layer-examples", kind: "web" },
  OAKRIDGE: { title: "2020 Annual Site Environmental Report for the Oak Ridge Reservation, Appendix E: Radiation", short: "Oak Ridge App. E", publisher: "U.S. Department of Energy", url: "https://doeic.science.energy.gov/ASER/ASER2020/E%202020%20ASER_App%20E%20FINAL.pdf", kind: "pdf", pages: "Pages carry the appendix letter: E-62 is page 62 of Appendix E." },
  CDCCONTAM: { title: "Radiation Contamination Versus Exposure", short: "CDC contamination", publisher: "U.S. Centers for Disease Control and Prevention", url: "https://www.cdc.gov/radiation-emergencies/infographic/contamination-versus-exposure.html", kind: "web" },
  STATEDOSE: { title: "Assessment of Variations in Radiation Exposure in the United States (2005)", short: "EPA state doses", publisher: "S. Cohen & Associates for the U.S. EPA, in the NRC library", url: "https://www.nrc.gov/docs/ML1224/ML12240A227.pdf", kind: "pdf", pages: "Appendix A carries its letter: A-3 is page 3 of Appendix A." },
  PARADON: { title: "Radon in the Home", short: "PA DEP radon", publisher: "Pennsylvania Department of Environmental Protection", url: "https://www.pa.gov/agencies/dep/programs-and-services/radiation-protection/radon-division/radon-in-the-home", kind: "web" },
  PAHEALTH: { title: "January is Radon Action Month", short: "PA Health radon", publisher: "Pennsylvania Department of Health", url: "https://www.health.pa.gov/topics/Documents/Environmental%20Health/January%20Radon%20Action%20Month.pdf", kind: "web", pages: "A one-sheet flyer." },
  PAPLANTS: { title: "Pennsylvania's Nuclear Power Plants", short: "PA DEP plants", publisher: "Pennsylvania Department of Environmental Protection", url: "https://www.pa.gov/agencies/dep/programs-and-services/radiation-protection/nuclear-safety/pennsylvanias-nuclear-power-plants", kind: "web" },
  TMI: { title: "Backgrounder on the Three Mile Island Accident", short: "NRC on TMI", publisher: "U.S. Nuclear Regulatory Commission", url: "https://www.nrc.gov/reading-rm/doc-collections/fact-sheets/3mile-isle", kind: "web" },
  PACLIMATE: { title: "Climate of Pennsylvania: Harrisburg International Airport, NOAA normals 1991-2020", short: "NOAA normals, Harrisburg", publisher: "NOAA figures, as tabled on Wikipedia", url: "https://en.wikipedia.org/wiki/Climate_of_Pennsylvania", kind: "web" },
} as const satisfies Record<string, Ref>;

export type RefKey = keyof typeof REFS;

/** What a citation says in place of a page when the source is a web page. */
export const NO_PAGES = "a web page, no page numbers";

export type Cite = {
  ref: RefKey;
  /** The page as printed: "NP-04 p. 12", "p. 2.2-11", "Table 4.3-2, page 1 of 2". */
  page: string;
  /** The page the PDF opens at, where it was seen. */
  pdf?: number;
};

/** The number never wraps away from its "p.". */
export const citeText = (c: Cite) => `${REFS[c.ref].short}, ${c.page.replace(/\b(pp?\.|page|slide|Table|item|items) (?=\d)/g, "$1\u00a0")}`;

/** The real document, at the page when a PDF viewer can be told which. */
export function refUrl(key: RefKey, pdf?: number): string {
  const r: Ref = REFS[key];
  return r.kind === "pdf" && pdf ? `${r.url}#page=${pdf}` : r.url;
}
