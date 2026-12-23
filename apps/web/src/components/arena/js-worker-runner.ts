import type { TestAssertionResult } from "./types";

interface BugHuntTestInput {
  name: string;
  args: unknown[];
  expected: unknown;
}

const WORKER_TIMEOUT_MS = 2_000;

export async function runBugHuntInWorker(
  code: string,
  entryFn: string,
  testCases: BugHuntTestInput[]
): Promise<{ results: TestAssertionResult[]; consoleLog: string[] }> {
  if (typeof window === "undefined" || typeof Worker === "undefined") {
    return {
      results: testCases.map((tc) => ({
        name: tc.name,
        passed: false,
        durationMs: 0,
        detail: "Browser Worker unavailable. Submit stage for server verification.",
      })),
      consoleLog: ["Worker API unavailable in current environment."],
    };
  }

  const workerSource = `
    self.onmessage = function(event) {
      const { code, entryFn, testCases } = event.data;
      const logs = [];
      const fakeConsole = {
        log: (...args) => logs.push(args.map((a) => {
          try { return typeof a === 'string' ? a : JSON.stringify(a); } catch { return String(a); }
        }).join(' ')),
        warn: (...args) => logs.push('[warn] ' + args.map(String).join(' ')),
        error: (...args) => logs.push('[error] ' + args.map(String).join(' ')),
      };

      function deepEqual(a, b) {
        if (Object.is(a, b)) return true;
        if (typeof a !== typeof b || a === null || b === null) return false;
        if (Array.isArray(a) !== Array.isArray(b)) return false;
        if (Array.isArray(a)) {
          if (a.length !== b.length) return false;
          for (let i = 0; i < a.length; i++) {
            if (!deepEqual(a[i], b[i])) return false;
          }
          return true;
        }
        const ka = Object.keys(a).sort();
        const kb = Object.keys(b).sort();
        if (ka.length !== kb.length) return false;
        for (let i = 0; i < ka.length; i++) {
          if (ka[i] !== kb[i] || !deepEqual(a[ka[i]], b[kb[i]])) return false;
        }
        return true;
      }

      let fn;
      try {
        const factory = new Function('console', code + '\\nreturn typeof ' + entryFn + ' === "function" ? ' + entryFn + ' : null;');
        fn = factory(fakeConsole);
      } catch (err) {
        self.postMessage({
          results: testCases.map((tc) => ({
            name: tc.name,
            passed: false,
            durationMs: 0,
            detail: 'Syntax error: ' + (err && err.message ? err.message : String(err)),
          })),
          consoleLog: logs,
        });
        return;
      }

      if (typeof fn !== 'function') {
        self.postMessage({
          results: testCases.map((tc) => ({
            name: tc.name,
            passed: false,
            durationMs: 0,
            detail: 'Function ' + entryFn + ' not defined.',
          })),
          consoleLog: logs,
        });
        return;
      }

      const results = testCases.map((tc) => {
        const start = performance.now();
        try {
          const clonedArgs = JSON.parse(JSON.stringify(tc.args));
          const actual = fn.apply(null, clonedArgs);
          const durationMs = Math.max(0, Math.round(performance.now() - start));
          const passed = deepEqual(actual, tc.expected);
          return {
            name: tc.name,
            passed,
            durationMs,
            detail: passed ? 'Expected output matched' : 'Got ' + JSON.stringify(actual) + ', expected ' + JSON.stringify(tc.expected),
          };
        } catch (err) {
          const durationMs = Math.max(0, Math.round(performance.now() - start));
          return {
            name: tc.name,
            passed: false,
            durationMs,
            detail: 'Runtime error: ' + (err && err.message ? err.message : String(err)),
          };
        }
      });

      self.postMessage({ results, consoleLog: logs });
    };
  `;

  const blob = new Blob([workerSource], { type: "application/javascript" });
  const workerUrl = URL.createObjectURL(blob);

  return new Promise((resolve) => {
    const worker = new Worker(workerUrl);
    let settled = false;

    const cleanup = () => {
      worker.terminate();
      URL.revokeObjectURL(workerUrl);
    };

    const timer = window.setTimeout(() => {
      if (settled) return;
      settled = true;
      cleanup();
      resolve({
        results: testCases.map((tc) => ({
          name: tc.name,
          passed: false,
          durationMs: WORKER_TIMEOUT_MS,
          detail: "Execution timed out after 2000ms.",
        })),
        consoleLog: ["Worker terminated after 2000ms execution timeout."],
      });
    }, WORKER_TIMEOUT_MS);

    worker.onmessage = (event: MessageEvent<{ results: TestAssertionResult[]; consoleLog: string[] }>) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      cleanup();
      resolve(event.data);
    };

    worker.onerror = (event) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      cleanup();
      resolve({
        results: testCases.map((tc) => ({
          name: tc.name,
          passed: false,
          durationMs: 0,
          detail: `Worker error: ${event.message}`,
        })),
        consoleLog: [event.message],
      });
    };

    worker.postMessage({ code, entryFn, testCases });
  });
}
