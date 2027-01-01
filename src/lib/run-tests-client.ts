import type { TestCase } from "./paper-bank";

/**
 * Runs the candidate's code against the task's tests inside a throwaway worker,
 * so a runaway loop stalls the worker rather than the page and the code has no
 * reach into the document. The same comparison runs on the server at marking
 * time, so what a candidate sees here is the mark they get.
 */

export type ClientTestResult = {
  name: string;
  passed: boolean;
  expected: string;
  received: string;
};

export type ClientRun = {
  results: ClientTestResult[];
  compileError: string | null;
  timedOut: boolean;
};

const WORKER_SOURCE = String.raw`
function deepEqual(a, b) {
  if (Object.is(a, b)) return true;
  if (typeof a !== typeof b || a === null || b === null) return false;
  if (typeof a !== "object") return false;
  if (Array.isArray(a) !== Array.isArray(b)) return false;
  var ka = Object.keys(a), kb = Object.keys(b);
  if (ka.length !== kb.length) return false;
  return ka.every(function (k) {
    return Object.prototype.hasOwnProperty.call(b, k) && deepEqual(a[k], b[k]);
  });
}

function show(v) {
  try { var s = JSON.stringify(v); return s === undefined ? String(v) : s; }
  catch (e) { return String(v); }
}

self.onmessage = function (ev) {
  var source = ev.data.source, entry = ev.data.entry, tests = ev.data.tests;
  var fn;
  try {
    fn = new Function(source + "\n;return typeof " + entry + " === 'function' ? " + entry + " : null;")();
  } catch (err) {
    self.postMessage({ compileError: String(err && err.message ? err.message : err), results: [] });
    return;
  }
  if (typeof fn !== "function") {
    self.postMessage({ compileError: "No function named " + entry + " was defined.", results: [] });
    return;
  }

  var results = tests.map(function (t) {
    var args = JSON.parse(JSON.stringify(t.args || []));
    try {
      var got = fn.apply(null, args);
      return { name: t.name, passed: deepEqual(got, t.expected), expected: show(t.expected), received: show(got) };
    } catch (err) {
      return {
        name: t.name,
        passed: false,
        expected: show(t.expected),
        received: "threw " + (err && err.name ? err.name : "Error") + ": " + (err && err.message ? err.message : err),
      };
    }
  });

  self.postMessage({ compileError: null, results: results });
};
`;

export function runTestsInBrowser(
  source: string,
  entry: string,
  tests: TestCase[],
  timeoutMs = 3000,
): Promise<ClientRun> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(new Blob([WORKER_SOURCE], { type: "text/javascript" }));
    const worker = new Worker(url);
    let settled = false;

    const finish = (run: ClientRun) => {
      if (settled) return;
      settled = true;
      worker.terminate();
      URL.revokeObjectURL(url);
      resolve(run);
    };

    const timer = setTimeout(
      () =>
        finish({
          results: [],
          compileError: "The code did not finish within three seconds.",
          timedOut: true,
        }),
      timeoutMs,
    );

    worker.onmessage = (ev: MessageEvent) => {
      clearTimeout(timer);
      const data = ev.data as { compileError: string | null; results: ClientTestResult[] };
      finish({ results: data.results, compileError: data.compileError, timedOut: false });
    };

    worker.onerror = (ev) => {
      clearTimeout(timer);
      finish({ results: [], compileError: ev.message || "The code failed to load.", timedOut: false });
    };

    worker.postMessage({ source, entry, tests });
  });
}
