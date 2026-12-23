export { toNextJsHandler } from "better-auth/next-js";

export {
  auth,
  AuthError,
  SESSION_COOKIE_NAME,
  buildSessionCookieHeader,
  buildClearSessionCookieHeader,
  resolveSessionToken,
  getSessionFromHeaders,
  requireSession,
  createLocalSessionForEmail,
  revokeSessionByHeaders,
  type SessionUser,
} from "./auth.js";

export {
  DEMO_ACCOUNTS,
  LOCAL_DEV_PASSWORD,
  ensureLocalDemoAccounts,
  resetDemoAccountsCacheForTests,
  type DemoAccountInfo,
} from "./accounts.js";

export { hashLocalPassword, verifyLocalPassword } from "./password.js";
