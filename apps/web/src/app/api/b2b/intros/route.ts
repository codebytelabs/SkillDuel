import { NextResponse } from "next/server";
import { z } from "zod";
import { getSqlClient } from "@skillduel/db";
import {
  UUID_REGEX,
  getAuthenticatedUser,
  getRecruiterOrg,
} from "../_lib";

export const dynamic = "force-dynamic";

const CreateIntroSchema = z.object({
  candidateUserId: z.string().regex(UUID_REGEX, "Valid candidate UUID required."),
  roleTitle: z.string().trim().min(2).max(120),
  compBand: z.string().trim().min(3).max(80),
  location: z.string().trim().min(2).max(100).default("Remote / Hybrid"),
  message: z.string().trim().min(5).max(800),
});

export async function GET(request: Request): Promise<NextResponse> {
  const user = await getAuthenticatedUser(request);
  if (!user) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  const sql = getSqlClient();
  const org = await getRecruiterOrg(user.id);

  if (org) {
    const sentRows = await sql<
      Array<{
        id: string;
        org_id: string;
        org_name: string;
        candidate_user_id: string;
        pseudonym: string;
        status: string;
        offer_summary: {
          role_title: string;
          comp_band: string;
          location: string;
          message: string;
        };
        candidate_email: string | null;
        candidate_name: string | null;
        created_at: Date;
        updated_at: Date;
      }>
    >`
      SELECT
        si.id,
        si.org_id,
        bo.name AS org_name,
        si.candidate_user_id,
        COALESCE(tp.pseudonym, 'Candidate') AS pseudonym,
        si.status,
        si.offer_summary,
        CASE WHEN si.status = 'accepted' THEN u.email ELSE NULL END AS candidate_email,
        CASE WHEN si.status = 'accepted' THEN u.name ELSE NULL END AS candidate_name,
        si.created_at,
        si.updated_at
      FROM scout_intros si
      INNER JOIN b2b_orgs bo ON bo.id = si.org_id
      INNER JOIN users u ON u.id = si.candidate_user_id
      LEFT JOIN talent_profiles tp ON tp.user_id = si.candidate_user_id
      WHERE si.org_id = ${org.id}
      ORDER BY si.created_at DESC
    `;

    return NextResponse.json({
      perspective: "recruiter",
      org,
      intros: sentRows.map((row) => ({
        id: row.id,
        orgId: row.org_id,
        orgName: row.org_name,
        candidateUserId: row.candidate_user_id,
        pseudonym: row.pseudonym,
        status: row.status,
        offerSummary: row.offer_summary,
        // Strictly revealed only after candidate accepts the double-opt-in intro.
        unlockedContact:
          row.status === "accepted" && row.candidate_email
            ? { email: row.candidate_email, name: row.candidate_name }
            : null,
        createdAt: row.created_at,
        updatedAt: row.updated_at,
      })),
    });
  }

  const incomingRows = await sql<
    Array<{
      id: string;
      org_id: string;
      org_name: string;
      org_plan_tier: string;
      candidate_user_id: string;
      status: string;
      offer_summary: {
        role_title: string;
        comp_band: string;
        location: string;
        message: string;
      };
      created_at: Date;
      updated_at: Date;
    }>
  >`
    SELECT
      si.id,
      si.org_id,
      bo.name AS org_name,
      bo.plan_tier AS org_plan_tier,
      si.candidate_user_id,
      si.status,
      si.offer_summary,
      si.created_at,
      si.updated_at
    FROM scout_intros si
    INNER JOIN b2b_orgs bo ON bo.id = si.org_id
    WHERE si.candidate_user_id = ${user.id}
    ORDER BY si.created_at DESC
  `;

  return NextResponse.json({
    perspective: "candidate",
    org: null,
    intros: incomingRows.map((row) => ({
      id: row.id,
      orgId: row.org_id,
      orgName: row.org_name,
      orgPlanTier: row.org_plan_tier,
      candidateUserId: row.candidate_user_id,
      status: row.status,
      offerSummary: row.offer_summary,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    })),
  });
}

export async function POST(request: Request): Promise<NextResponse> {
  const user = await getAuthenticatedUser(request);
  if (!user) {
    return NextResponse.json({ error: "Sign in as a recruiter to send Scout Intros." }, { status: 401 });
  }

  const org = await getRecruiterOrg(user.id);
  if (!org) {
    return NextResponse.json(
      { error: "Only verified B2B Scout org owners can send Scout Intros." },
      { status: 403 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = CreateIntroSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid Scout Intro payload.", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const { candidateUserId, roleTitle, compBand, location, message } = parsed.data;
  const sql = getSqlClient();

  try {
    const result = await sql.begin(async (tx) => {
      const txSql = tx as unknown as typeof sql;

      // Enforce opt-in privacy strictly inside the transaction.
      const profileRows = await txSql<
        Array<{ user_id: string; open_to_intros: boolean; pseudonym: string }>
      >`
        SELECT user_id, open_to_intros, pseudonym
        FROM talent_profiles
        WHERE user_id = ${candidateUserId}
        LIMIT 1
      `;
      if (profileRows.length === 0 || !profileRows[0].open_to_intros) {
        return { kind: "not_opted_in" as const };
      }

      const creditRows = await txSql<Array<{ intro_credits: number }>>`
        UPDATE b2b_orgs
        SET intro_credits = intro_credits - 1
        WHERE id = ${org.id}
          AND intro_credits > 0
        RETURNING intro_credits
      `;
      if (creditRows.length === 0) {
        return { kind: "no_credits" as const };
      }

      const offerSummary = {
        role_title: roleTitle,
        comp_band: compBand,
        location,
        message,
      };

      const inserted = await txSql<
        Array<{
          id: string;
          status: string;
          offer_summary: typeof offerSummary;
          created_at: Date;
        }>
      >`
        INSERT INTO scout_intros (org_id, candidate_user_id, status, offer_summary, created_at, updated_at)
        VALUES (
          ${org.id},
          ${candidateUserId},
          'pending',
          ${JSON.stringify(offerSummary)}::jsonb,
          NOW(),
          NOW()
        )
        RETURNING id, status, offer_summary, created_at
      `;

      return {
        kind: "created" as const,
        intro: inserted[0],
        pseudonym: profileRows[0].pseudonym,
        introCreditsRemaining: creditRows[0].intro_credits,
      };
    });

    if (result.kind === "not_opted_in") {
      return NextResponse.json(
        { error: "Candidate is not open to Scout Intros." },
        { status: 403 }
      );
    }
    if (result.kind === "no_credits") {
      return NextResponse.json(
        { error: "No Scout Intro credits remaining for this organization." },
        { status: 402 }
      );
    }

    return NextResponse.json(
      {
        intro: {
          id: result.intro.id,
          orgId: org.id,
          orgName: org.name,
          candidateUserId,
          pseudonym: result.pseudonym,
          status: result.intro.status,
          offerSummary: result.intro.offer_summary,
          createdAt: result.intro.created_at,
        },
        introCreditsRemaining: result.introCreditsRemaining,
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("Failed to create Scout Intro:", err);
    return NextResponse.json({ error: "Failed to dispatch Scout Intro." }, { status: 500 });
  }
}
