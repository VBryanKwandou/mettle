import { createContext, Script } from "node:vm";
import type { BuildTask, TestCase } from "./paper-bank";

/**
 * Runs a candidate's submission against a task's test cases and returns a score
 * no model had a hand in. The same code runs in the browser during the sitting,
 * so what a candidate sees while working is what gets marked.
 */

export type TestResult = {
  name: string;
  passed: boolean;
  expected: string;
  received: string;
};

export type BuildVerdict = {
  score: number;
  results: TestResult[];
  compileError: string | null;
  mutatedInput: boolean;
};

/** Structural comparison: test expectations are plain data, never functions. */
export function deepEqual(a: unknown, b: unknown): boolean {
  if (Object.is(a, b)) return true;
  if (typeof a !== typeof b || a === null || b === null) return false;
  if (typeof a !== "object") return false;

  if (Array.isArray(a) !== Array.isArray(b)) return false;
  const ka = Object.keys(a as object);
  const kb = Object.keys(b as object);
  if (ka.length !== kb.length) return false;

  return ka.every(
    (k) =>
      Object.prototype.hasOwnProperty.call(b, k) &&
      deepEqual((a as Record<string, unknown>)[k], (b as Record<string, unknown>)[k]),
  );
}

function show(value: unknown): string {
  if (value instanceof Error) return `${value.name}: ${value.message}`;
  try {
    return JSON.stringify(value) ?? String(value);
  } catch {
    return String(value);
  }
}

/**
 * A constraint several tasks state is that the input is not to be mutated. The
 * arguments are therefore snapshotted before the call and compared after, which
 * catches an in-place sort that otherwise passes every assertion.
 */
function mutates(before: string, args: unknown[]): boolean {
  try {
    return JSON.stringify(args) !== before;
  } catch {
    return false;
  }
}

export function gradeBuild(task: BuildTask, source: string): BuildVerdict {
  const results: TestResult[] = [];
  let mutatedInput = false;

  // A bare context: no require, no process, no fetch, no timers. Anything the
  // submission reaches for that is not a language built-in is simply absent.
  const sandbox: Record<string, unknown> = { console: { log() {} } };
  const context = createContext(sandbox);

  let fn: unknown;
  try {
    const script = new Script(
      `${source}\n;typeof ${task.entry} === "function" ? ${task.entry} : null;`,
    );
    fn = script.runInContext(context, { timeout: 2000 });
  } catch (err) {
    return {
      score: 0,
      results: [],
      compileError: err instanceof Error ? err.message : "The submission did not parse.",
      mutatedInput: false,
    };
  }

  if (typeof fn !== "function") {
    return {
      score: 0,
      results: [],
      compileError: `No function named ${task.entry} was defined.`,
      mutatedInput: false,
    };
  }

  for (const test of task.tests as TestCase[]) {
    const args = JSON.parse(JSON.stringify(test.args ?? []));
    const before = JSON.stringify(args);

    try {
      const received = (fn as (...a: unknown[]) => unknown)(...args);
      const passed = deepEqual(received, test.expected);
      if (mutates(before, args)) mutatedInput = true;
      results.push({
        name: test.name,
        passed,
        expected: show(test.expected),
        received: show(received),
      });
    } catch (err) {
      results.push({
        name: test.name,
        passed: false,
        expected: show(test.expected),
        received: err instanceof Error ? `threw ${err.name}: ${err.message}` : "threw",
      });
    }
  }

  const passedCount = results.filter((r) => r.passed).length;
  let score = results.length ? passedCount / results.length : 0;

  // Mutating an input the brief said to leave alone costs a fifth of the mark
  // rather than the whole task: the logic is still worth something.
  const forbidsMutation = task.constraints.some((c) => /unchanged|not mutate|untouched/i.test(c));
  if (mutatedInput && forbidsMutation) score = Math.max(0, score - 0.2);

  return {
    score: Number(score.toFixed(4)),
    results,
    compileError: null,
    mutatedInput: mutatedInput && forbidsMutation,
  };
}
