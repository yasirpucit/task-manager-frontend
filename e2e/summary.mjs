// Prints a Markdown summary of e2e-results/results.json for $GITHUB_STEP_SUMMARY.
import { existsSync, readFileSync } from "node:fs";

const RESULTS = "e2e-results/results.json";
const SIZES = ["phone", "tablet", "desktop"];

const report = existsSync(RESULTS) ? JSON.parse(readFileSync(RESULTS, "utf8")) : null;
const specs = [];
const collect = (suite) => {
  specs.push(...(suite.specs ?? []));
  (suite.suites ?? []).forEach(collect);
};
(report?.suites ?? []).forEach(collect);

console.log("## Visual check\n");

if (specs.length === 0) {
  console.log("**The tests did not run.** See the log of the \"Run visual checks\" step.");
  process.exit(0);
}

const rows = new Map();
const overflows = [];
let passed = 0;
let total = 0;

for (const spec of specs) {
  const row = rows.get(spec.title) ?? {};
  for (const test of spec.tests) {
    const size = test.projectName;
    // "flaky" means it passed on retry.
    const ok = test.status === "expected" || test.status === "flaky";
    row[size] = !ok ? "❌ fail" : test.status === "flaky" ? "⚠️ flaky" : "✅ pass";
    total += 1;
    if (ok) passed += 1;
    const last = test.results.at(-1);
    const annotations = last?.annotations ?? test.annotations ?? [];
    const overflow = annotations.find((note) => note.type === "overflow");
    if (overflow) overflows.push(`- ${spec.title} at ${size}: ${overflow.description}px wide`);
  }
  rows.set(spec.title, row);
}

console.log(`${rows.size} pages × ${SIZES.length} sizes: **${passed} of ${total} passed**\n`);
console.log(`| Page | ${SIZES.join(" | ")} |`);
console.log(`| --- |${SIZES.map(() => " --- |").join("")}`);
for (const [name, row] of rows) {
  console.log(`| ${name} | ${SIZES.map((size) => row[size] ?? "not run").join(" | ")} |`);
}
console.log("\n### Horizontal overflow\n");
console.log(overflows.length ? overflows.join("\n") : "None.");
console.log("\nDownload **visual-screenshots** from this run to see every page.");
