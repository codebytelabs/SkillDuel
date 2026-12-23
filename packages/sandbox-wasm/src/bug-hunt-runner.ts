import { canonicalJson } from "@skillduel/shared/domain";
import {
  BLOCKED_NETWORK_GLOBALS,
  canonicalHashBrowserSafe,
  clampTimeoutMs,
  normalizeValue,
  type BugHuntCaseResult,
  type BugHuntRunInput,
  type BugHuntRunResult,
  type SandboxErrorCode,
} from "./worker-protocol.js";

const VALID_IDENTIFIER = /^[A-Za-z_$][A-Za-z0-9_$]*$/;

function makeNetworkErrorMessage(name: string): string {
  return `NETWORK_DISABLED: ${name} is blocked inside the SkillDuel sandbox.`;
}

function classifyError(message: string): SandboxErrorCode {
  if (/NETWORK_DISABLED/i.test(message)) return "NETWORK_DISABLED";
  if (/Script execution timed out|TIMEOUT:/i.test(message)) return "TIMEOUT";
  return "EXECUTION_ERROR";
}

function safeCloneJson<T>(value: T): T {
  if (value === undefined) return undefined as T;
  return JSON.parse(JSON.stringify(value)) as T;
}

/**
 * Generates JavaScript prelude that disables network globals inside a Web Worker.
 * Host callers can also terminate the worker on watchdog expiry.
 */
export function buildNetworkBlockPrelude(): string {
  const namesJson = JSON.stringify([...BLOCKED_NETWORK_GLOBALS]);
  return `
    (function () {
      const blocked = ${namesJson};
      for (const name of blocked) {
        const deny = function () {
          throw new Error("NETWORK_DISABLED: " + name + " is blocked inside the SkillDuel sandbox.");
        };
        try {
          Object.defineProperty(globalThis, name, {
            value: deny,
            writable: false,
            configurable: false,
          });
        } catch (_err) {
          globalThis[name] = deny;
        }
      }
    })();
  `.trim();
}

/**
 * Returns self-contained Web Worker script source for browser execution.
 * Enforces stripped network globals and executes unit tests with JSON serialization.
 */
export function buildBugHuntWorkerSource(): string {
  return `
    ${buildNetworkBlockPrelude()}
    self.onmessage = function (event) {
      const msg = event.data;
      if (!msg || typeof msg.code !== "string" || typeof msg.entryFn !== "string") {
        self.postMessage({ ok: false, errorCode: "INVALID_SUBMISSION", error: "Invalid worker payload." });
        return;
      }
      const start = performance.now();
      try {
        const runner = new Function(
          "__testCases",
          msg.code + "\\n" +
          "if (typeof " + msg.entryFn + " !== 'function') { throw new Error('Entry function " + msg.entryFn + " is not defined.'); }\\n" +
          "return __testCases.map(function (tc) {\\n" +
          "  try {\\n" +
          "    const clonedArgs = JSON.parse(JSON.stringify(tc.args));\\n" +
          "    const actual = " + msg.entryFn + ".apply(null, clonedArgs);\\n" +
          "    return { name: tc.name, ok: true, actualJson: JSON.stringify(actual === undefined ? null : actual) };\\n" +
          "  } catch (err) {\\n" +
          "    return { name: tc.name, ok: false, error: err && err.message ? String(err.message) : String(err) };\\n" +
          "  }\\n" +
          "});"
        );
        const rawResults = runner(msg.testCases);
        self.postMessage({
          ok: true,
          rawResults: rawResults,
          execMs: performance.now() - start,
        });
      } catch (err) {
        self.postMessage({
          ok: false,
          error: err && err.message ? String(err.message) : String(err),
          execMs: performance.now() - start,
        });
      }
    };
  `.trim();
}

export interface MinimalWorkerLike {
  postMessage(message: unknown): void;
  terminate(): void;
  onmessage: ((event: { data: unknown }) => void) | null;
  onerror: ((event: { message?: string }) => void) | null;
}

export async function runBugHuntInWorker(
  input: BugHuntRunInput,
  createWorker: () => MinimalWorkerLike
): Promise<BugHuntRunResult> {
  const timeoutMs = clampTimeoutMs(input.timeoutMs);
  if (!VALID_IDENTIFIER.test(input.entryFn)) {
    return invalidEntryResult(input.entryFn, input.testCases.length);
  }

  const worker = createWorker();
  const start = performance.now();

  const rawOutcome = await new Promise<{
    ok: boolean;
    rawResults?: Array<{ name: string; ok: boolean; actualJson?: string; error?: string }>;
    error?: string;
    errorCode?: SandboxErrorCode;
    execMs: number;
  }>((resolve) => {
    let settled = false;
    const finish = (payload: {
      ok: boolean;
      rawResults?: Array<{ name: string; ok: boolean; actualJson?: string; error?: string }>;
      error?: string;
      errorCode?: SandboxErrorCode;
      execMs: number;
    }) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      worker.terminate();
      resolve(payload);
    };

    const timer = setTimeout(() => {
      finish({
        ok: false,
        errorCode: "TIMEOUT",
        error: `TIMEOUT: Bug Hunt worker exceeded ${timeoutMs}ms watchdog.`,
        execMs: performance.now() - start,
      });
    }, timeoutMs);

    worker.onmessage = (event) => {
      const data = event.data as {
        ok?: boolean;
        rawResults?: Array<{ name: string; ok: boolean; actualJson?: string; error?: string }>;
        error?: string;
        errorCode?: SandboxErrorCode;
        execMs?: number;
      };
      finish({
        ok: Boolean(data?.ok),
        rawResults: data?.rawResults,
        error: data?.error,
        errorCode: data?.errorCode,
        execMs: typeof data?.execMs === "number" ? data.execMs : performance.now() - start,
      });
    };

    worker.onerror = (event) => {
      finish({
        ok: false,
        error: event?.message ?? "Worker execution failed.",
        execMs: performance.now() - start,
      });
    };

    worker.postMessage({
      code: input.code,
      entryFn: input.entryFn,
      testCases: input.testCases.map((tc) => ({
        name: tc.name,
        args: safeCloneJson(tc.args),
      })),
    });
  });

  if (!rawOutcome.ok || !rawOutcome.rawResults) {
    const message = rawOutcome.error ?? "Bug Hunt execution failed.";
    return {
      ok: false,
      allPassed: false,
      passedCount: 0,
      totalCount: input.testCases.length,
      outputs: [],
      cases: [],
      outputHash: null,
      execMs: rawOutcome.execMs,
      errorCode: rawOutcome.errorCode ?? classifyError(message),
      error: message,
    };
  }

  return evaluateRawResults(input, rawOutcome.rawResults, rawOutcome.execMs);
}

function invalidEntryResult(entryFn: string, totalCount: number): BugHuntRunResult {
  return {
    ok: false,
    allPassed: false,
    passedCount: 0,
    totalCount,
    outputs: [],
    cases: [],
    outputHash: null,
    execMs: 0,
    errorCode: "INVALID_SUBMISSION",
    error: `Invalid entry function identifier: ${entryFn}`,
  };
}

async function evaluateRawResults(
  input: BugHuntRunInput,
  rawResults: Array<{ name: string; ok: boolean; actualJson?: string; error?: string }>,
  execMs: number
): Promise<BugHuntRunResult> {
  const cases: BugHuntCaseResult[] = [];
  const outputs: unknown[] = [];
  let passedCount = 0;
  let firstErrorCode: SandboxErrorCode | undefined;
  let firstError: string | undefined;

  for (let i = 0; i < input.testCases.length; i++) {
    const tc = input.testCases[i]!;
    const raw = rawResults[i];
    const normalizedExpected = normalizeValue(tc.expected);

    if (!raw || !raw.ok) {
      const errMsg = raw?.error ?? "Missing test case output.";
      const code = classifyError(errMsg);
      if (!firstErrorCode) {
        firstErrorCode = code;
        firstError = errMsg;
      }
      outputs.push(null);
      cases.push({
        name: tc.name,
        passed: false,
        actual: null,
        expected: normalizedExpected,
        error: errMsg,
      });
      continue;
    }

    let parsedActual: unknown = null;
    try {
      parsedActual = raw.actualJson === undefined ? null : JSON.parse(raw.actualJson);
    } catch {
      parsedActual = null;
    }
    const normalizedActual = normalizeValue(parsedActual);
    const passed = canonicalJson(normalizedActual) === canonicalJson(normalizedExpected);
    if (passed) {
      passedCount++;
    }
    outputs.push(normalizedActual);
    cases.push({
      name: tc.name,
      passed,
      actual: normalizedActual,
      expected: normalizedExpected,
    });
  }

  const allPassed = passedCount === input.testCases.length && input.testCases.length > 0;
  const outputHash = await canonicalHashBrowserSafe(outputs);

  return {
    ok: firstErrorCode === undefined,
    allPassed,
    passedCount,
    totalCount: input.testCases.length,
    outputs,
    cases,
    outputHash,
    execMs,
    ...(firstErrorCode ? { errorCode: firstErrorCode, error: firstError } : {}),
  };
}

/**
 * Executes JavaScript Bug Hunt submissions inside a hardened sandbox.
 * On Node.js (server verifier and vitest), uses `node:vm` with disabled code generation,
 * blocked network globals, and a hard V8 execution timeout for infinite-loop termination.
 */
export async function runBugHuntInSandbox(
  input: BugHuntRunInput
): Promise<BugHuntRunResult> {
  const timeoutMs = clampTimeoutMs(input.timeoutMs);

  if (!VALID_IDENTIFIER.test(input.entryFn)) {
    return invalidEntryResult(input.entryFn, input.testCases.length);
  }

  if (typeof input.code !== "string" || input.code.trim().length === 0) {
    return {
      ok: false,
      allPassed: false,
      passedCount: 0,
      totalCount: input.testCases.length,
      outputs: [],
      cases: [],
      outputHash: null,
      execMs: 0,
      errorCode: "INVALID_SUBMISSION",
      error: "Submission code must not be empty.",
    };
  }

  const isNode =
    typeof process !== "undefined" &&
    typeof process.versions === "object" &&
    typeof process.versions.node === "string";

  if (!isNode) {
    // Browser environments should prefer runBugHuntInWorker() with a real Web Worker.
    return runBugHuntInWorker(input, () => {
      const blob = new Blob([buildBugHuntWorkerSource()], {
        type: "application/javascript",
      });
      const url = URL.createObjectURL(blob);
      const worker = new Worker(url);
      const adapter: MinimalWorkerLike = {
        onmessage: null,
        onerror: null,
        postMessage(message: unknown) {
          worker.postMessage(message);
        },
        terminate() {
          URL.revokeObjectURL(url);
          worker.terminate();
        },
      };
      worker.onmessage = (event) => {
        adapter.onmessage?.({ data: event.data });
      };
      worker.onerror = (event) => {
        adapter.onerror?.({ message: event.message });
      };
      return adapter;
    });
  }

  const start = performance.now();
  try {
    const vm = await import(/* @vite-ignore */ "node:vm");
    const deniedGlobal = (name: string) =>
      function deniedNetworkGlobal() {
        throw new Error(makeNetworkErrorMessage(name));
      };

    const sandboxObj: Record<string, unknown> = {
      __inputCasesJson: JSON.stringify(
        input.testCases.map((tc) => ({
          name: tc.name,
          args: safeCloneJson(tc.args),
        }))
      ),
      console: Object.freeze({
        log: () => {},
        warn: () => {},
        error: () => {},
        info: () => {},
        debug: () => {},
      }),
      setTimeout: deniedGlobal("setTimeout"),
      setInterval: deniedGlobal("setInterval"),
      process: undefined,
      require: undefined,
      module: undefined,
      exports: undefined,
      Buffer: undefined,
    };

    for (const name of BLOCKED_NETWORK_GLOBALS) {
      Object.defineProperty(sandboxObj, name, {
        value: deniedGlobal(name),
        writable: false,
        configurable: false,
        enumerable: true,
      });
    }

    const context = vm.createContext(sandboxObj, {
      codeGeneration: {
        strings: false,
        wasm: false,
      },
    });

    const scriptSource = `
      "use strict";
      ${input.code}
      ;(() => {
        if (typeof ${input.entryFn} !== "function") {
          throw new Error("Entry function ${input.entryFn} is not defined.");
        }
        const __cases = JSON.parse(__inputCasesJson);
        const __results = __cases.map((tc) => {
          try {
            const actual = ${input.entryFn}.apply(null, tc.args);
            const serialized = JSON.stringify(actual === undefined ? null : actual);
            return { name: tc.name, ok: true, actualJson: serialized === undefined ? "null" : serialized };
          } catch (err) {
            return {
              name: tc.name,
              ok: false,
              error: err && err.message ? String(err.message) : String(err),
            };
          }
        });
        return JSON.stringify(__results);
      })();
    `;

    const script = new vm.Script(scriptSource, {
      filename: "skillduel-bughunt-sandbox.js",
    });

    const rawJson = script.runInContext(context, {
      timeout: timeoutMs,
      breakOnSigint: true,
    }) as string;

    const execMs = performance.now() - start;
    const rawResults = JSON.parse(rawJson) as Array<{
      name: string;
      ok: boolean;
      actualJson?: string;
      error?: string;
    }>;

    return evaluateRawResults(input, rawResults, execMs);
  } catch (err) {
    const execMs = performance.now() - start;
    const message = err instanceof Error ? err.message : String(err);
    return {
      ok: false,
      allPassed: false,
      passedCount: 0,
      totalCount: input.testCases.length,
      outputs: [],
      cases: [],
      outputHash: null,
      execMs,
      errorCode: classifyError(message),
      error: message,
    };
  }
}
