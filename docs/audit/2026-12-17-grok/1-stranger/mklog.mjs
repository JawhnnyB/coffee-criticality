import { readFileSync, writeFileSync } from "node:fs";
const text = readFileSync("run.log", "utf8");
const head = text.split(/^RESUME$/m)[0];
const tail = text.split(/^RESUME4$/m)[1] || "";
const lines = (head + "\n" + tail).split("\n");
const csv = ["ms,game,screen,intent,happened,friction,words"];
for (const l of lines) {
  if (l.startsWith("setup:")) {
    csv.push(["", "", "setup", "setMinutes", `"${l.replaceAll('"', "'")}"`, "0", ""].join(","));
    continue;
  }
  const m = l.match(/^([\d.]+) d(\d+) ([0-9:]+) (\S+) f(\d) ([^|]+) \| (.*)$/);
  if (!m) continue;
  const words = m[7].replaceAll('"', "'").slice(0, 220);
  csv.push([Math.round(Number(m[1]) * 1000), m[3], m[4], m[6].trim(), "", m[5], `"${words}"`].join(","));
}
writeFileSync("log.csv", csv.join("\n") + "\n");
console.log("rows", csv.length - 1);
