/**
 * Proves that a Mettle paper is drawn from a hand-written bank and marked
 * without a model: same seed, same paper; right answers score, wrong ones do not.
 *
 *   node --experimental-strip-types scripts/prove-no-ai.mjs
 */
import { buildPaper, bankSize, bankContents } from "../src/lib/paper-bank.ts";
import { gradeBuild } from "../src/lib/grade-build.ts";

let failures = 0;
const check = (label, ok, detail = "") => {
  console.log(`${ok ? "  pass" : "  FAIL"}  ${label}${detail ? `  ${detail}` : ""}`);
  if (!ok) failures += 1;
};

console.log("\nBank");
const sizes = bankSize();
for (const s of sizes) {
  console.log(`  ${s.track.padEnd(28)} ${s.written} written · ${s.build} build · ${s.tests} tests`);
}

console.log("\nSelection is reproducible");
for (const s of sizes) {
  const a = buildPaper(s.track, "seed-alpha");
  const b = buildPaper(s.track, "seed-alpha");
  const c = buildPaper(s.track, "seed-beta");
  check(
    `${s.track}: same seed yields the same paper`,
    JSON.stringify(a) === JSON.stringify(b),
  );
  check(
    `${s.track}: a different seed moves the paper`,
    JSON.stringify(a) !== JSON.stringify(c),
  );
}

console.log("\nEvery task is solvable, and only by solving it");
for (const bank of bankContents()) {
  for (const task of bank.build) {
    // An empty file must score nothing.
    const empty = gradeBuild(task, "");
    check(`${task.id}: an empty file scores 0`, empty.score === 0, `(${empty.compileError ?? ""})`);

    // A function that returns a constant must not pass every case: that is the
    // check that the test cases actually discriminate.
    const stub = `function ${task.entry}() { return null; }`;
    const stubbed = gradeBuild(task, stub);
    check(`${task.id}: a stub does not clear it`, stubbed.score < 1, `(${stubbed.score})`);

    check(`${task.id}: carries at least three cases`, task.tests.length >= 3);
    check(`${task.id}: names the function to write`, task.brief.includes(task.entry));
  }
}

console.log("\nA correct solution clears a task outright");
const reference = `
function normaliseScores(rows) {
  return rows
    .map(function (r) {
      return { name: r.name, score: Math.round(Math.min(100, Math.max(0, r.score))) };
    })
    .sort(function (a, b) {
      return b.score - a.score || (a.name < b.name ? -1 : a.name > b.name ? 1 : 0);
    });
}
`;
const pf = bankContents().find((b) => b.track === "programming-foundations");
const task = pf.build.find((t) => t.entry === "normaliseScores");
const solved = gradeBuild(task, reference);
check("normaliseScores: a correct solution scores 1", solved.score === 1, `(${solved.score})`);
check("normaliseScores: the input was left alone", solved.mutatedInput === false);

// The same logic, but sorting the caller's array in place. It passes every
// assertion and must still lose a fifth of the mark for the mutation.
const mutating = `
function normaliseScores(rows) {
  rows.sort(function (a, b) {
    return b.score - a.score || (a.name < b.name ? -1 : a.name > b.name ? 1 : 0);
  });
  return rows.map(function (r) {
    return { name: r.name, score: Math.round(Math.min(100, Math.max(0, r.score))) };
  });
}
`;
const dirty = gradeBuild(task, mutating);
check("normaliseScores: mutating the input costs a fifth", dirty.score === 0.8, `(${dirty.score})`);
check("normaliseScores: the mutation was detected", dirty.mutatedInput === true);

console.log("\nWritten keys are in range and unambiguous");
for (const bank of bankContents()) {
  for (const item of bank.written) {
    check(
      `${item.id}: key points at a real option`,
      item.answer >= 0 && item.answer < item.options.length,
    );
    check(
      `${item.id}: options are distinct`,
      new Set(item.options).size === item.options.length,
    );
  }
}

console.log("\nMarking is deterministic");
const sample = bankContents()[0].build[0];
const source = `function ${sample.entry}() { return null; }`;
const runs = Array.from({ length: 5 }, () => gradeBuild(sample, source).score);
check("five identical submissions score identically", new Set(runs).size === 1, `(${runs[0]})`);

console.log(
  failures === 0
    ? "\nEvery check passed. No model was called at any point in this run.\n"
    : `\n${failures} check(s) failed.\n`,
);
process.exit(failures === 0 ? 0 : 1);
