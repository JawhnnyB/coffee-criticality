/**
 * The NRC index: which parts of Title 10 the game points to. The titles were read on eCFR and on nrc.gov on
 * 22 December 2026 and match on both. The "about" lines and the points are ours, AI-drafted from the sections named
 * beside them, and wait for the owner (docs/decisions-pending.md). Part 73 is listed and deliberately not described or
 * linked. Rules change: re-read a section before changing or trusting a number here.
 */
export interface NrcRow {
  /** The page name inside the in-game browser. */
  id: string;
  label: string;
  title: string;
  about: string;
  url?: string;
  /** What it says, in our words, each with the section it is in. */
  points?: readonly (readonly [section: string, says: string])[];
}

const ECFR = "https://www.ecfr.gov/current/title-10/chapter-I";
/** The whole of Title 10, and the NRC's own index of it. */
export const TITLE_10_URL = "https://www.ecfr.gov/current/title-10";
export const NRC_INDEX_URL = "https://www.nrc.gov/reading-rm/doc-collections/cfr";
/** When the titles were last read against the official pages. */
export const NRC_CHECKED = "22 December 2026";

export const NRC_ROWS: readonly NrcRow[] = [
  { id: "part-19", label: "Part 19", title: "Notices, Instructions and Reports to Workers: Inspection and Investigations", about: "What people who work around radiation must be told, and how they can speak to the NRC.", url: `${ECFR}/part-19`, points: [["19.12", "Anyone likely to get more than 100 mrem a year at work has to be taught about radiation, the risks, and how to keep the dose down."], ["19.13", "Workers get their dose in writing: every year it passes 100 mrem, and whenever they ask."], ["19.15, 19.16", "A worker may speak to an inspector in private, and may ask in writing for an inspection."], ["19.20", "An employer may not punish anyone for doing so."]] },
  { id: "part-20", label: "Part 20", title: "Standards for Protection Against Radiation", about: "Dose limits, and the duty to keep doses as low as reasonably achievable.", url: `${ECFR}/part-20`, points: [["20.1201", "Adult workers, per year: 5 rem (50 mSv) whole body, 15 rem to the lens of the eye, 50 rem to the skin or extremities."], ["20.1208", "0.5 rem to the unborn child of a worker who has declared a pregnancy, for the whole pregnancy."], ["20.1301", "The public: 0.1 rem (1 mSv) a year, and no more than 0.002 rem in any one hour in an open area."], ["20.1101", "Keep doses as low as reasonably achievable (ALARA). The NRC proposed replacing this rule in July 2026. No final rule was out at the end of December."], ["20.1003", "Radiation area: more than 5 mrem in an hour at 30 cm. High radiation area: more than 100 mrem. Very high: more than 500 rad in an hour at 1 meter."]] },
  { id: "part-21", label: "Part 21", title: "Reporting of Defects and Noncompliance", about: "When a defect in a safety part has to be reported, and by whom.", url: `${ECFR}/part-21`, points: [["21.21(a)", "A possible defect has to be evaluated within 60 days of being found, and a responsible officer told within 5 working days after that."], ["21.21(d)", "The NRC hears about it within 2 days, and in writing within 30."], ["21.2(d)", "Anyone may report a defect, and may ask for their name to be kept back."]] },
  { id: "part-26", label: "Part 26", title: "Fitness for Duty Programs", about: "Being fit to work: drugs, alcohol and fatigue.", url: `${ECFR}/part-26`, points: [["26.205(d)(1)", "No more than 16 hours of work in any 24, 26 in any 48, or 72 in any 7 days."], ["26.205(d)(2)", "At least 10 hours off between shifts (8 at some shift changes), and a 34-hour break in any 9 days."], ["26.23", "The program has to catch anyone who is not fit for duty early, and has to manage fatigue as well as drugs and alcohol."]] },
  { id: "part-50", label: "Part 50", title: "Domestic Licensing of Production and Utilization Facilities", about: "The main part for power reactors: what a plant needs to be built and run.", url: `${ECFR}/part-50`, points: [["50.46(b)(1)", "After a loss of coolant, the calculated peak cladding temperature may not pass 2,200 °F."], ["50.59", "What a plant may change without asking first. It has its own page here."], ["Appendix A", "The General Design Criteria for nuclear power plants."], ["Appendix B", "Quality assurance. It has its own page here."]] },
  { id: "part-50-appendix-b", label: "Part 50 Appendix B", title: "Quality Assurance Criteria for Nuclear Power Plants and Fuel Reprocessing Plants", about: "How a plant proves that safety work was done right.", url: "https://www.nrc.gov/reading-rm/doc-collections/cfr/part050/full-text.html", points: [["Criteria", "Numbered criteria, from organization and design control to buying, written instructions and document control."]] },
  { id: "section-50-59", label: "Section 50.59", title: "Changes, Tests and Experiments", about: "When a plant may change something on its own, and when it has to ask the NRC first.", url: "https://www.ecfr.gov/current/title-10/chapter-I/part-50/subject-group-ECFR2f76ac8b7f9e21e/section-50.59", points: [["50.59(c)", "A plant may change what its safety report describes, or run a test, without a license amendment when the change passes the questions in this section."], ["50.59(d)", "It keeps written records: plant changes until the license ends, procedure changes and tests for 5 years."]] },
  { id: "part-52", label: "Part 52", title: "Licenses, Certifications, and Approvals for Nuclear Power Plants", about: "The newer route: one combined license, and designs approved ahead of time.", url: `${ECFR}/part-52`, points: [["52.26", "An early site permit lasts 10 to 20 years."], ["52.55", "A certified design lasts 40 years."]] },
  { id: "part-55", label: "Part 55", title: "Operators' Licenses", about: "Who may run the controls, and how they are examined.", url: `${ECFR}/part-55`, points: [["55.3", "Nobody runs the controls without a license. (55.13: a trainee may, with a licensed operator there directing.)"], ["55.41, 55.43, 55.45", "A written exam and an operating test. Senior operators take their own written exam."], ["55.53(e)", "To stay active: seven 8-hour or five 12-hour shifts every calendar quarter."], ["55.55", "A license lasts six years."], ["55.59", "Requalification runs on a two-year cycle, with an operating test every year."], ["55.21", "A medical exam every two years."]] },
  { id: "part-100", label: "Part 100", title: "Reactor Site Criteria", about: "What makes a place suitable for a reactor.", url: `${ECFR}/part-100`, points: [["100.3", "The exclusion area is the ground around the reactor where the plant controls who and what may be there. The low population zone lies just outside it."], ["100.21(b)", "The nearest town of about 25,000 people has to be at least one and a third times as far away as the low population zone reaches."], ["100.23", "The ground is studied well enough to set the safe shutdown earthquake the plant is built for."]] },
  { id: "part-73", label: "Part 73", title: "", about: "Exists, and is not described here." },
];

/** Matches the query against the words on screen. An empty query returns every row. */
export function filterNrc(rows: readonly NrcRow[], query: string): NrcRow[] {
  const needle = query.trim().toLowerCase();
  if (needle === "") return rows.slice();
  return rows.filter((r) => `${r.label} ${r.title} ${r.about} ${(r.points ?? []).flat().join(" ")}`.toLowerCase().includes(needle));
}
