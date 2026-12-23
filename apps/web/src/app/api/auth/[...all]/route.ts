import { auth, ensureLocalDemoAccounts, toNextJsHandler } from "@skillduel/auth";

export const dynamic = "force-dynamic";

const handlers = toNextJsHandler(auth);

export async function GET(request: Request): Promise<Response> {
  return handlers.GET(request);
}

export async function POST(request: Request): Promise<Response> {
  if (process.env.NODE_ENV !== "production") {
    await ensureLocalDemoAccounts();
  }
  return handlers.POST(request);
}
