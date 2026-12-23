import { NextResponse } from "next/server";
import { z } from "zod";
import { getSqlClient } from "@skillduel/db";
import { UUID_REGEX, getAuthenticatedUser } from "../../../_lib";

export const dynamic = "force-dynamic";

const RespondSchema = z.object({
  decision: z.enum(["accept", "decline"]),
});

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
): Promise<NextResponse> {
  const user = await getAuthenticatedUser(request);
  if (!user) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  const { id } = await context.params;
  if (!UUID_REGEX.test(id)) {
    return NextResponse.json({ error: "Invalid Scout Intro ID." }, { status: 400 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = RespondSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Decision must be 'accept' or 'decline'." },
      { status: 400 }
    );
  }

  const sql = getSqlClient();
  const rows = await sql<
    Array<{
      id: string;
      org_id: string;
      candidate_user_id: string;
      status: string;
    }>
  >`
    SELECT id, org_id, candidate_user_id, status
    FROM scout_intros
    WHERE id = ${id}
    LIMIT 1
  `;

  if (rows.length === 0) {
    return NextResponse.json({ error: "Scout Intro not found." }, { status: 404 });
  }

  const intro = rows[0];
  if (intro.candidate_user_id !== user.id) {
    return NextResponse.json(
      { error: "Only the invited candidate can respond to this Scout Intro." },
      { status: 403 }
    );
  }

  if (intro.status !== "pending") {
    return NextResponse.json(
      { error: `Scout Intro has already been ${intro.status}.` },
      { status: 409 }
    );
  }

  const nextStatus = parsed.data.decision === "accept" ? "accepted" : "declined";
  const updated = await sql<
    Array<{
      id: string;
      status: string;
      updated_at: Date;
    }>
  >`
    UPDATE scout_intros
    SET status = ${nextStatus}, updated_at = NOW()
    WHERE id = ${id}
    RETURNING id, status, updated_at
  `;

  return NextResponse.json({
    id: updated[0].id,
    status: updated[0].status,
    updatedAt: updated[0].updated_at,
    contactShared: nextStatus === "accepted",
    disclosure:
      nextStatus === "accepted"
        ? "Accepted. Your email is now visible to the hiring organization."
        : "Declined. Your identity and email remain private.",
  });
}
