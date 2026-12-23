export const ARENA_ROOT_SELECTOR = "#skillduel-arena-root" as const;

export const FORBIDDEN_RECORDER_SELECTORS = new Set([
  "body",
  "html",
  "document",
  "window",
  ":root",
  "*",
]);

const SCOPED_ARENA_REGEX = /^#skillduel-arena-root(?:$|\s+|>)/;

/**
 * Verifies a CSS selector is strictly scoped to `#skillduel-arena-root`.
 * Rejects outer document selectors (`body`, `html`, `document`, `window`, `:root`, `*`),
 * selector lists (`,`), prefix lookalikes (`#skillduel-arena-root-evil`), and combinators
 * that could leave the arena root subtree (`+`, `~`).
 */
export function isScopedToArenaRoot(selector: string): boolean {
  const trimmed = selector.trim();
  if (!trimmed) return false;
  if (FORBIDDEN_RECORDER_SELECTORS.has(trimmed.toLowerCase())) return false;
  if (trimmed.includes(",")) return false;
  if (trimmed.includes("+") || trimmed.includes("~")) return false;
  return SCOPED_ARENA_REGEX.test(trimmed);
}

/**
 * Throws if a selector attempts to capture outside `#skillduel-arena-root`.
 */
export function assertArenaRootScope(selector: string): string {
  const trimmed = selector.trim();
  if (!isScopedToArenaRoot(trimmed)) {
    throw new Error(
      `rrweb recording must be scoped to "${ARENA_ROOT_SELECTOR}". Rejected selector: "${selector}".`
    );
  }
  return trimmed;
}

export interface ArenaRecorderOptions {
  selector?: string;
  checkoutEveryNms?: number;
  blockSelector?: string;
  ignoreClass?: string;
}

export interface ArenaRecorderConfig {
  selector: string;
  inlineStylesheet: false;
  recordCanvas: false;
  maskAllInputs: false;
  maskInputOptions: {
    password: true;
    email: true;
    tel: true;
  };
  slimDOMOptions: {
    script: true;
    comment: true;
    headFavicon: true;
    headWhitespace: true;
    headMetaSocial: true;
    headMetaRobots: true;
    headMetaHttpEquiv: true;
    headMetaAuthorship: true;
    headMetaVerification: true;
  };
  blockSelector: string;
  ignoreClass: string;
  checkoutEveryNms: number;
  sampling: {
    mousemove: number;
    scroll: number;
    input: "last";
  };
}

/**
 * Builds the arena-scoped rrweb recorder configuration.
 * Only DOM mutations inside `#skillduel-arena-root` are eligible for capture.
 */
export function buildArenaRecorderConfig(
  options: ArenaRecorderOptions = {}
): ArenaRecorderConfig {
  const selector = assertArenaRootScope(options.selector ?? ARENA_ROOT_SELECTOR);
  return {
    selector,
    inlineStylesheet: false,
    recordCanvas: false,
    maskAllInputs: false,
    maskInputOptions: {
      password: true,
      email: true,
      tel: true,
    },
    slimDOMOptions: {
      script: true,
      comment: true,
      headFavicon: true,
      headWhitespace: true,
      headMetaSocial: true,
      headMetaRobots: true,
      headMetaHttpEquiv: true,
      headMetaAuthorship: true,
      headMetaVerification: true,
    },
    blockSelector: options.blockSelector ?? "[data-sd-private]",
    ignoreClass: options.ignoreClass ?? "sd-ignore-record",
    checkoutEveryNms: options.checkoutEveryNms ?? 30_000,
    sampling: {
      mousemove: 50,
      scroll: 150,
      input: "last",
    },
  };
}

export interface QueryableDocument {
  querySelector(selector: string): unknown | null;
}

/**
 * Resolves the exact `#skillduel-arena-root` node for rrweb capture.
 * Never falls back to `document.body` or `document.documentElement`.
 */
export function resolveArenaRootElement<T = Element>(
  doc: QueryableDocument | null | undefined,
  selector: string = ARENA_ROOT_SELECTOR
): T | null {
  const safeSelector = assertArenaRootScope(selector);
  if (!doc) return null;
  return (doc.querySelector(safeSelector) as T | null) ?? null;
}
