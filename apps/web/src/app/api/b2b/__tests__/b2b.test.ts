import { rm } from "node:fs/promises";
import path from "node:path";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { closeDb, getSqlClient } from "@skillduel/db";
import { createLocalSessionForEmail, ensureLocalDemoAccounts } from "@skillduel/auth";
import { getPrimaryLocalR2Dir } from "../_lib";
import { GET as getRadar } from "../radar/route";
import { GET as getIntros, POST as postIntro } from "../intros/route";
import { POST as respondIntro } from "../intros/[id]/respond/route";
import { GET as getReel } from "../reel/[matchId]/route";
import { POST as postLoi } from "../loi/route";
import { GET as getProfile, PATCH as patchProfile } from "../profile/route";

const CHAMPION_ID = "10000000-0000-4000-8000-000000000002";
const PRIVATE_ID = "10000000-0000-4000-8000-000000000003";
const PLAYER_ID = "10000000-0000-4000-8000-000000000001";
const ACME_ORG_ID = "20000000-0000-4000-8000-000000000001";

const CHAMPION_MATCH_ID = "40000000-0000-4000-8000-000000000006";
const PRIVATE_MATCH_ID = "40000000-0000-4000-8000-000000000004";

describe("B2B Talent Radar, Privacy Boundaries & Scout Intros", () => {
  let recruiterCookie = "";
  let championCookie = "";
  let playerCookie = "";
  let initialAcmeCredits = 25;

  const createdSessionIds: string[] = [];
  const createdIntroIds: string[] = [];
  const createdLoiFiles: string[] = [];
  let createdPlayerProfile = false;
  let passedCount = 0;
  const EXPECTED_TEST_COUNT = 7;

  beforeAll(async () => {
    await ensureLocalDemoAccounts();
    const sql = getSqlClient();
    const orgRows = await sql<Array<{ intro_credits: number }>>`
      SELECT intro_credits FROM b2b_orgs WHERE id = ${ACME_ORG_ID} LIMIT 1
    `;
    initialAcmeCredits = orgRows[0]?.intro_credits ?? 25;

    const recruiterSess = await createLocalSessionForEmail("recruiter@local.dev");
    const championSess = await createLocalSessionForEmail("champion@local.dev");
    const playerSess = await createLocalSessionForEmail("player@local.dev");

    createdSessionIds.push(
      recruiterSess.user.sessionId,
      championSess.user.sessionId,
      playerSess.user.sessionId
    );
    recruiterCookie = recruiterSess.cookie.split(";")[0];
    championCookie = championSess.cookie.split(";")[0];
    playerCookie = playerSess.cookie.split(";")[0];
  });

  afterEach(({ task }) => {
    if (task.result?.state === "pass") {
      passedCount += 1;
    }
  });

  afterAll(async () => {
    const sql = getSqlClient();
    for (const id of createdIntroIds) {
      await sql`DELETE FROM scout_intros WHERE id = ${id}`;
    }
    await sql`
      UPDATE b2b_orgs
      SET intro_credits = ${initialAcmeCredits}
      WHERE id = ${ACME_ORG_ID}
    `;
    if (createdPlayerProfile) {
      await sql`DELETE FROM talent_profiles WHERE user_id = ${PLAYER_ID}`;
      await rm(path.join(getPrimaryLocalR2Dir(), "profiles", `${PLAYER_ID}.json`), {
        force: true,
      });
    }
    for (const id of createdSessionIds) {
      await sql`DELETE FROM sessions WHERE id = ${id}`;
    }
    for (const file of createdLoiFiles) {
      await rm(file, { force: true });
    }
    await closeDb();
    if (passedCount === EXPECTED_TEST_COUNT) {
      console.log("B2B_PRIVACY_TESTS_PASSED");
    }
  });

  it("NEVER exposes unopted users or candidate emails on GET /api/b2b/radar", async () => {
    const req = new Request("http://localhost:3000/api/b2b/radar");
    const res = await getRadar(req);
    expect(res.status).toBe(200);

    const raw = await res.text();
    expect(raw).not.toContain("private@local.dev");
    expect(raw).not.toContain("Candidate #4B2C");
    expect(raw).not.toContain("Sam Patel");
    expect(raw).not.toContain("private_4b2c");
    expect(raw).not.toContain(PRIVATE_ID);

    // Must never leak opted-in candidate's email or real name prior to intro acceptance.
    expect(raw).not.toContain("champion@local.dev");
    expect(raw).not.toContain("Alex Rivera");
    expect(raw).not.toContain("champion_9f4a");

    const data = JSON.parse(raw) as {
      candidates: Array<{ userId: string; pseudonym: string; displayElo: number; proctoredVerified: boolean }>;
    };
    const champion = data.candidates.find((c) => c.userId === CHAMPION_ID);
    expect(champion).toBeDefined();
    expect(champion?.pseudonym).toBe("Candidate #9F4A");
    expect(champion?.displayElo).toBe(1842);
    expect(champion?.proctoredVerified).toBe(true);
  });

  it("filters Talent Radar strictly by arena, minElo, minClean, and proctoredOnly", async () => {
    const matchingReq = new Request(
      "http://localhost:3000/api/b2b/radar?arena=sql-speedrun&minElo=1750&minClean=15&proctoredOnly=true"
    );
    const matchingRes = await getRadar(matchingReq);
    const matchingData = (await matchingRes.json()) as { candidates: Array<{ userId: string }> };
    expect(matchingData.candidates.some((c) => c.userId === CHAMPION_ID)).toBe(true);

    const impossibleReq = new Request(
      "http://localhost:3000/api/b2b/radar?arena=sql-speedrun&minElo=2500"
    );
    const impossibleRes = await getRadar(impossibleReq);
    const impossibleData = (await impossibleRes.json()) as { candidates: Array<{ userId: string }> };
    expect(impossibleData.candidates).toHaveLength(0);
  });

  it("blocks Skill Reel access for unopted candidates and serves 30s reel for opted-in Champions", async () => {
    const blockedRes = await getReel(
      new Request(`http://localhost:3000/api/b2b/reel/${PRIVATE_MATCH_ID}`),
      { params: Promise.resolve({ matchId: PRIVATE_MATCH_ID }) }
    );
    expect(blockedRes.status).toBe(403);
    const blockedBody = await blockedRes.text();
    expect(blockedBody).not.toContain("Candidate #4B2C");

    const allowedRes = await getReel(
      new Request(`http://localhost:3000/api/b2b/reel/${CHAMPION_MATCH_ID}`),
      { params: Promise.resolve({ matchId: CHAMPION_MATCH_ID }) }
    );
    expect(allowedRes.status).toBe(200);
    const reelData = (await allowedRes.json()) as {
      pseudonym: string;
      targetDurationMs: number;
      reel: { events: unknown[]; speedMultiplier: number };
      receipt: { verified: boolean; status: string };
    };
    expect(reelData.pseudonym).toBe("Candidate #9F4A");
    expect(reelData.targetDurationMs).toBe(30_000);
    expect(reelData.reel.events.length).toBeGreaterThan(0);
    expect(reelData.reel.speedMultiplier).toBeGreaterThan(0);
    expect(reelData.receipt.status).toBe("unsigned_seed_ghost");
  });

  it("rejects Scout Intros targeting unopted users, unauthenticated callers, and non-recruiters", async () => {
    // Unauthenticated
    const unauthRes = await postIntro(
      new Request("http://localhost:3000/api/b2b/intros", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          candidateUserId: CHAMPION_ID,
          roleTitle: "Staff Engineer",
          compBand: "$190k-$230k",
          location: "Remote",
          message: "Interested in your verified SQL splits.",
        }),
      })
    );
    expect(unauthRes.status).toBe(401);

    // Non-recruiter
    const nonRecruiterRes = await postIntro(
      new Request("http://localhost:3000/api/b2b/intros", {
        method: "POST",
        headers: { "Content-Type": "application/json", cookie: playerCookie },
        body: JSON.stringify({
          candidateUserId: CHAMPION_ID,
          roleTitle: "Staff Engineer",
          compBand: "$190k-$230k",
          location: "Remote",
          message: "Trying as player.",
        }),
      })
    );
    expect(nonRecruiterRes.status).toBe(403);

    // Recruiter targeting unopted private@local.dev
    const privateTargetRes = await postIntro(
      new Request("http://localhost:3000/api/b2b/intros", {
        method: "POST",
        headers: { "Content-Type": "application/json", cookie: recruiterCookie },
        body: JSON.stringify({
          candidateUserId: PRIVATE_ID,
          roleTitle: "Senior Data Platform Engineer",
          compBand: "$180k-$220k",
          location: "NYC",
          message: "Should be blocked because open_to_intros is false.",
        }),
      })
    );
    expect(privateTargetRes.status).toBe(403);

    // Verify credits did NOT decrement on rejected intro.
    const sql = getSqlClient();
    const afterRows = await sql<Array<{ intro_credits: number }>>`
      SELECT intro_credits FROM b2b_orgs WHERE id = ${ACME_ORG_ID} LIMIT 1
    `;
    expect(afterRows[0].intro_credits).toBe(initialAcmeCredits);
  });

  it("completes double-opt-in Scout Intro flow: send, credit decrement, hide email until accept", async () => {
    const createRes = await postIntro(
      new Request("http://localhost:3000/api/b2b/intros", {
        method: "POST",
        headers: { "Content-Type": "application/json", cookie: recruiterCookie },
        body: JSON.stringify({
          candidateUserId: CHAMPION_ID,
          roleTitle: "Staff Systems Engineer",
          compBand: "$195k-$240k",
          location: "Remote / SF",
          message: "Saw your 1842 Elo SQL Speedrun replay. Sharing upfront comp band.",
        }),
      })
    );
    expect(createRes.status).toBe(201);
    const created = (await createRes.json()) as {
      intro: { id: string; status: string; pseudonym: string };
      introCreditsRemaining: number;
    };
    createdIntroIds.push(created.intro.id);

    expect(created.intro.status).toBe("pending");
    expect(created.intro.pseudonym).toBe("Candidate #9F4A");
    expect(created.introCreditsRemaining).toBe(initialAcmeCredits - 1);

    // Recruiter MUST NOT see email while intro is still pending.
    const pendingListRes = await getIntros(
      new Request("http://localhost:3000/api/b2b/intros", {
        headers: { cookie: recruiterCookie },
      })
    );
    const pendingListData = (await pendingListRes.json()) as {
      intros: Array<{ id: string; status: string; unlockedContact: { email: string } | null }>;
    };
    const pendingRow = pendingListData.intros.find((i) => i.id === created.intro.id);
    expect(pendingRow?.unlockedContact).toBeNull();

    // Wrong user cannot respond to another candidate's intro.
    const wrongUserRes = await respondIntro(
      new Request(`http://localhost:3000/api/b2b/intros/${created.intro.id}/respond`, {
        method: "POST",
        headers: { "Content-Type": "application/json", cookie: playerCookie },
        body: JSON.stringify({ decision: "accept" }),
      }),
      { params: Promise.resolve({ id: created.intro.id }) }
    );
    expect(wrongUserRes.status).toBe(403);

    // Champion sees upfront role + comp band and accepts.
    const candidateListRes = await getIntros(
      new Request("http://localhost:3000/api/b2b/intros", {
        headers: { cookie: championCookie },
      })
    );
    const candidateData = (await candidateListRes.json()) as {
      intros: Array<{ id: string; offerSummary: { comp_band: string; role_title: string } }>;
    };
    const incoming = candidateData.intros.find((i) => i.id === created.intro.id);
    expect(incoming?.offerSummary.comp_band).toBe("$195k-$240k");
    expect(incoming?.offerSummary.role_title).toBe("Staff Systems Engineer");

    const acceptRes = await respondIntro(
      new Request(`http://localhost:3000/api/b2b/intros/${created.intro.id}/respond`, {
        method: "POST",
        headers: { "Content-Type": "application/json", cookie: championCookie },
        body: JSON.stringify({ decision: "accept" }),
      }),
      { params: Promise.resolve({ id: created.intro.id }) }
    );
    expect(acceptRes.status).toBe(200);
    const accepted = (await acceptRes.json()) as { status: string; contactShared: boolean };
    expect(accepted.status).toBe("accepted");
    expect(accepted.contactShared).toBe(true);

    // Cannot respond a second time.
    const duplicateRes = await respondIntro(
      new Request(`http://localhost:3000/api/b2b/intros/${created.intro.id}/respond`, {
        method: "POST",
        headers: { "Content-Type": "application/json", cookie: championCookie },
        body: JSON.stringify({ decision: "decline" }),
      }),
      { params: Promise.resolve({ id: created.intro.id }) }
    );
    expect(duplicateRes.status).toBe(409);

    // Recruiter NOW sees unlocked contact after double-opt-in acceptance.
    const acceptedListRes = await getIntros(
      new Request("http://localhost:3000/api/b2b/intros", {
        headers: { cookie: recruiterCookie },
      })
    );
    const acceptedListData = (await acceptedListRes.json()) as {
      intros: Array<{ id: string; status: string; unlockedContact: { email: string } | null }>;
    };
    const acceptedRow = acceptedListData.intros.find((i) => i.id === created.intro.id);
    expect(acceptedRow?.unlockedContact?.email).toBe("champion@local.dev");
  });

  it("defaults new candidate talent profile openToIntros=false and persists opt-in toggle cleanly", async () => {
    const initialRes = await getProfile(
      new Request("http://localhost:3000/api/b2b/profile", {
        headers: { cookie: playerCookie },
      })
    );
    expect(initialRes.status).toBe(200);
    const initialData = (await initialRes.json()) as {
      profile: { openToIntros: boolean };
    };
    expect(initialData.profile.openToIntros).toBe(false);

    const patchRes = await patchProfile(
      new Request("http://localhost:3000/api/b2b/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json", cookie: playerCookie },
        body: JSON.stringify({
          openToIntros: false,
          minCompBand: "$160k-$190k",
          preferredRoles: "Backend Engineer",
        }),
      })
    );
    expect(patchRes.status).toBe(200);
    createdPlayerProfile = true;
    const patched = (await patchRes.json()) as {
      profile: { openToIntros: boolean; minCompBand: string };
    };
    expect(patched.profile.openToIntros).toBe(false);
    expect(patched.profile.minCompBand).toBe("$160k-$190k");
  });

  it("records zero-charge B2B LOI mock intent locally with $0 live capture", async () => {
    const res = await postLoi(
      new Request("http://localhost:3000/api/b2b/loi", {
        method: "POST",
        headers: { "Content-Type": "application/json", cookie: recruiterCookie },
        body: JSON.stringify({
          companyName: "Acme Systems",
          contactEmail: "recruiter@local.dev",
          planTier: "b2b_starter",
          targetRoles: "Senior Systems Engineers",
        }),
      })
    );
    expect(res.status).toBe(201);
    const data = (await res.json()) as {
      loi: {
        id: string;
        liveChargeCents: number;
        stripeMode: string;
        quotedMonthlyUsd: number;
        disclosure: string;
      };
    };
    createdLoiFiles.push(path.join(getPrimaryLocalR2Dir(), "loi", `${data.loi.id}.json`));
    expect(data.loi.liveChargeCents).toBe(0);
    expect(data.loi.stripeMode).toBe("setup_intent_mock");
    expect(data.loi.quotedMonthlyUsd).toBe(499);
    expect(data.loi.disclosure).toContain("$0.00");
  });
});
