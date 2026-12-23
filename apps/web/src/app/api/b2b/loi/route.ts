import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import {
  getAuthenticatedUser,
  getRecruiterOrg,
  listLocalLoiRecords,
  writeLocalLoiRecord,
  type LoiRecord,
} from "../_lib";

export const dynamic = "force-dynamic";

const CreateLoiSchema = z.object({
  companyName: z.string().trim().min(2).max(120),
  contactEmail: z.string().trim().email().max(160),
  planTier: z.enum(["b2b_starter", "b2b_growth"]).default("b2b_starter"),
  targetRoles: z.string().trim().min(2).max(240).default("Senior Systems, Data & Backend"),
});

export async function GET(request: Request): Promise<NextResponse> {
  const user = await getAuthenticatedUser(request);
  if (!user) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }
  const org = await getRecruiterOrg(user.id);
  if (!org) {
    return NextResponse.json({ error: "Recruiter org access required." }, { status: 403 });
  }
  const records = await listLocalLoiRecords(org.id);
  return NextResponse.json({ lois: records });
}

export async function POST(request: Request): Promise<NextResponse> {
  const user = await getAuthenticatedUser(request);
  const org = user ? await getRecruiterOrg(user.id) : null;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = CreateLoiSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid LOI payload.", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const id = crypto.randomUUID();
  const quotedMonthlyUsd = parsed.data.planTier === "b2b_growth" ? 1299 : 499;
  const record: LoiRecord = {
    id,
    orgId: org?.id ?? null,
    companyName: parsed.data.companyName,
    contactEmail: parsed.data.contactEmail,
    planTier: parsed.data.planTier,
    quotedMonthlyUsd,
    targetRoles: parsed.data.targetRoles,
    setupIntentId: `seti_local_mock_${id.replace(/-/g, "").slice(0, 16)}`,
    stripeMode: "setup_intent_mock",
    liveChargeCents: 0,
    disclosure:
      "No card was charged ($0.00 today). Recorded as a local SetupIntent LOI pending Delaware C-Corp incorporation and EP clearance.",
    createdAt: new Date().toISOString(),
  };

  await writeLocalLoiRecord(record);

  return NextResponse.json(
    {
      loi: record,
      storagePath: `.local-r2/loi/${record.id}.json`,
    },
    { status: 201 }
  );
}
