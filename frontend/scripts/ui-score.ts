/**
 * Scores the UI from the last audit (`npm run ui:audit`) and writes docs/ui-scores.md. See docs/ui-quality.md.
 *   npm run ui:score -- 2-checkpoint    takes the audit's measurements into that round, then writes the report
 *   npm run ui:score                    writes the report from the rounds as they are
 * A round is a file in tests/ui-audit/scores. Its `judged` marks and notes are written by a person or an AI who has
 * looked at the screenshots; `measured` is this script's.
 */
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const ROOT = join(import.meta.dirname, "..");
const SCORES = join(ROOT, "tests/ui-audit/scores");
const RESULTS = join(process.env.UI_AUDIT_OUT ?? join(ROOT, "ui-audit"), "results");
const NAMES = join(SCORES, "names.json");
const REPORT = join(ROOT, "../docs/ui-scores.md");

const TARGET = 85;
/** One bad flaw spoils a good screen, so no score is further than this above its weakest mark. */
const ABOVE_WEAKEST = 6;

const WEIGHTS = {
  purpose: 20,
  layout: 15,
  consistency: 15,
  accessibility: 12,
  words: 10,
  feedback: 10,
  polish: 10,
  fit: 8,
} as const;
type Criterion = keyof typeof WEIGHTS;
type Marks = Partial<Record<Criterion, number>>;
const CRITERIA = Object.keys(WEIGHTS) as Criterion[];

type Item = { judged: Marks; measured?: Marks; note?: string };
type Kind = "screens" | "components";
type Round = Record<Kind, Record<string, Item>>;
/** Each screen's area and title, as the audit gave them. */
type Names = Record<string, { area: string; title: string } | undefined>;

type Result = {
  kind: "screen" | "component";
  id: string;
  area?: string;
  title?: string;
  axe: { rule: string; impact: string; count: number }[];
  overflow: number;
  smallTargets: string[];
  tinyText: string[];
  cutText: string[];
  h1: number;
};

const mark = (lost: number) => Math.max(0, Math.round(100 - lost));

/** What axe found, by how much it gets in someone's way, and whether the page has its one main heading. */
function accessibility(r: Result): number {
  const lost = r.axe.map(({ rule, impact, count }) => {
    // An experimental rule: the name is right for a screen reader, but voice control can't match it to the label.
    const rate = rule === "label-content-name-mismatch" ? 5 : /serious|critical/.test(impact) ? 18 : 8;
    return rate + Math.min(count - 1, 4);
  });
  return mark(lost.reduce((a, b) => a + b, 0) + (r.kind === "screen" && r.h1 !== 1 ? 8 : 0));
}

/** Whether it fits: nothing runs off the side, is too small to press or read, or is cut short. */
function fit(r: Result): number {
  const each = (list: string[], points: number, most: number) => Math.min(list.length, most) * points;
  return mark(
    (r.overflow > 0 ? 30 : 0) + each(r.smallTargets, 4, 5) + each(r.tinyText, 3, 5) + each(r.cutText, 3, 3),
  );
}

function overall(item: Item): number {
  const marks = CRITERIA.flatMap((c) => {
    const value = item.judged[c] ?? item.measured?.[c];
    return value === undefined ? [] : [{ value, weight: WEIGHTS[c] }];
  });
  const weight = marks.reduce((sum, m) => sum + m.weight, 0);
  const average = marks.reduce((sum, m) => sum + m.value * m.weight, 0) / weight;
  return Math.round(Math.min(average, Math.min(...marks.map((m) => m.value)) + ABOVE_WEAKEST));
}

const readJson = (file: string): unknown => JSON.parse(readFileSync(file, "utf8"));
const readRound = (file: string) => readJson(file) as Round;
const readNames = () => (existsSync(NAMES) ? (readJson(NAMES) as Names) : {});

/** Puts the audit's measurements into [round], each the worst of its views, and each screen's name into the names file. */
function takeMeasurements(file: string) {
  const round = readRound(file);
  const results = readdirSync(RESULTS).map((f) => readJson(join(RESULTS, f)) as Result);
  const names = readNames();
  for (const kind of ["screens", "components"] as const) {
    const ofKind = results.filter((r) => `${r.kind}s` === kind);
    const unjudged = new Set(ofKind.map((r) => r.id).filter((id) => !(id in round[kind])));
    if (unjudged.size) throw new Error(`No marks in ${file} for: ${[...unjudged].join(", ")}`);
    for (const [id, item] of Object.entries(round[kind])) {
      const views = ofKind.filter((r) => r.id === id);
      const [first] = views;
      if (!first) continue;
      item.measured = {
        accessibility: Math.min(...views.map(accessibility)),
        fit: Math.min(...views.map(fit)),
      };
      if (first.area && first.title) names[id] = { area: first.area, title: first.title };
    }
  }
  writeFileSync(file, `${JSON.stringify(round, null, 2)}\n`);
  writeFileSync(NAMES, `${JSON.stringify(names, null, 2)}\n`);
}

const average = (values: number[]) =>
  values.length ? Math.round(values.reduce((a, b) => a + b, 0) / values.length) : 0;

type Named = { name: string; round: Round };

function report(rounds: Named[], latest: Round): string {
  const names = readNames();
  const heads = rounds.map((r) => r.name);
  const scoresOf = (kind: Kind, id: string) =>
    rounds.map(({ round }) => {
      const item = Object.entries(round[kind]).find(([key]) => key === id)?.[1];
      return item ? overall(item) : null;
    });

  const table = (kind: Kind, items: [string, Item][]) => [
    `| | ${heads.join(" | ")} | ${CRITERIA.join(" | ")} | Left to improve |`,
    `|---|${"--:|".repeat(heads.length + CRITERIA.length)}---|`,
    ...items.map(([id, item]) => {
      const scores = scoresOf(kind, id).map((s, i) =>
        s === null ? "" : i === heads.length - 1 ? `**${s}**` : s,
      );
      const marks = CRITERIA.map((c) => item.judged[c] ?? item.measured?.[c] ?? "");
      const title = kind === "screens" ? (names[id]?.title ?? id) : `\`${id}\``;
      return `| ${title} | ${scores.join(" | ")} | ${marks.join(" | ")} | ${item.note ?? ""} |`;
    }),
    "",
  ];

  const summary = (["screens", "components"] as const).map((kind) => {
    const cells = rounds.map(({ round }) => {
      const all = Object.values(round[kind]).map(overall);
      const under = (limit: number) => all.filter((s) => s < limit).length;
      return `${average(all)} (lowest ${Math.min(...all)}; ${under(80)} under 80, ${under(TARGET)} under ${TARGET})`;
    });
    return `| ${kind === "screens" ? "Screens" : "Components"} (${Object.keys(latest[kind]).length}) | ${cells.join(" | ")} |`;
  });

  const areas = [...new Set(Object.keys(latest.screens).map((id) => names[id]?.area ?? "Other"))];
  return [
    "# UI scores",
    "",
    "<!-- Written by `npm run ui:score` in frontend. Don't edit it: change tests/ui-audit/scores and run it again. -->",
    "",
    `Every screen and shared component out of 100, with a target of ${TARGET}. The columns after the scores are the latest`,
    "round's marks. What each means, and how to score another round, is in [ui-quality.md](ui-quality.md).",
    "",
    `| | ${heads.join(" | ")} |`,
    `|---|${"---|".repeat(heads.length)}`,
    ...summary,
    "",
    ...areas.flatMap((area) => [
      `## ${area}`,
      "",
      ...table(
        "screens",
        Object.entries(latest.screens).filter(([id]) => (names[id]?.area ?? "Other") === area),
      ),
    ]),
    "## Components",
    "",
    ...table(
      "components",
      Object.entries(latest.components).sort(([a], [b]) => a.localeCompare(b)),
    ),
  ].join("\n");
}

const target = process.argv[2];
if (target) takeMeasurements(join(SCORES, `${target}.json`));

const rounds = readdirSync(SCORES)
  .filter((f) => /^\d+-.*\.json$/.test(f))
  .sort((a, b) => parseInt(a) - parseInt(b))
  .map((f) => {
    const label = f.replace(/^\d+-|\.json$/g, "").replaceAll("-", " ");
    return { name: label.charAt(0).toUpperCase() + label.slice(1), round: readRound(join(SCORES, f)) };
  });
const latest = rounds.at(-1);
if (!latest) throw new Error(`No rounds in ${SCORES}`);
writeFileSync(REPORT, report(rounds, latest.round));

for (const kind of ["screens", "components"] as const) {
  const scored = Object.entries(latest.round[kind]).map(([id, item]) => ({ id, score: overall(item) }));
  const low = scored.filter((s) => s.score < TARGET).sort((a, b) => a.score - b.score);
  console.log(
    `${latest.name}, ${kind}: average ${average(scored.map((s) => s.score))}, ${low.length} under ${TARGET}`,
  );
  if (low.length) console.log(`  ${low.map((s) => `${s.id} ${s.score}`).join(", ")}`);
}
