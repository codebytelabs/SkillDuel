import type { PyodideStatus } from "./worker-protocol.js";

export const DEFAULT_PYODIDE_VERSION = "0.27.5";
export const DEFAULT_PYODIDE_INDEX_URL = `https://cdn.jsdelivr.net/pyodide/v${DEFAULT_PYODIDE_VERSION}/full/`;

export interface PyodideRuntime {
  runPythonAsync<T = unknown>(code: string): Promise<T>;
  globals: {
    get(name: string): unknown;
    set(name: string, value: unknown): void;
  };
}

export interface PyodideLoaderConfig {
  indexUrl?: string;
  version?: string;
  loadModule?: () => Promise<{
    loadPyodide(options: { indexURL: string }): Promise<PyodideRuntime>;
  }>;
}

export interface LazyPyodideLoader {
  getStatus(): PyodideStatus;
  load(): Promise<PyodideRuntime>;
  runPython<T = unknown>(code: string): Promise<T>;
  reset(): void;
}

/**
 * Lazy loader hook for future Pyodide WASM arenas (ADR-0001).
 * Avoids bundling multi-MB Python runtime assets during initial page load.
 */
export function createLazyPyodideLoader(
  config: PyodideLoaderConfig = {}
): LazyPyodideLoader {
  const indexUrl = config.indexUrl ?? DEFAULT_PYODIDE_INDEX_URL;
  const version = config.version ?? DEFAULT_PYODIDE_VERSION;

  let instance: PyodideRuntime | null = null;
  let pending: Promise<PyodideRuntime> | null = null;

  async function load(): Promise<PyodideRuntime> {
    if (instance) return instance;
    if (pending) return pending;

    if (!config.loadModule) {
      throw new Error(
        "Pyodide runtime module loader is not configured. Provide loadModule() to lazy-load Python WASM."
      );
    }

    pending = (async () => {
      const mod = await config.loadModule!();
      const loaded = await mod.loadPyodide({ indexURL: indexUrl });
      instance = loaded;
      return loaded;
    })();

    try {
      return await pending;
    } catch (err) {
      pending = null;
      throw err;
    }
  }

  return {
    getStatus(): PyodideStatus {
      return {
        loaded: instance !== null,
        loading: pending !== null && instance === null,
        indexUrl,
        version,
      };
    },
    load,
    async runPython<T = unknown>(code: string): Promise<T> {
      const runtime = await load();
      return runtime.runPythonAsync<T>(code);
    },
    reset(): void {
      instance = null;
      pending = null;
    },
  };
}
