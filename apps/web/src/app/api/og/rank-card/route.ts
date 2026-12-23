import { NextResponse } from "next/server";
import {
  getDemoRankCardData,
  isDemoMatchLookupId,
  isValidMatchLookupId,
  loadMatchVerificationData,
  type CardFormat,
} from "./data";
import { renderRankCardPng } from "./render";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const pngCache = new Map<string, { png: Buffer; renderMs: number }>();
const MAX_CACHE_ENTRIES = 128;

function setCachedPng(key: string, value: { png: Buffer; renderMs: number }): void {
  if (pngCache.size >= MAX_CACHE_ENTRIES) {
    const oldest = pngCache.keys().next().value;
    if (oldest) pngCache.delete(oldest);
  }
  pngCache.set(key, value);
}

function parseFormat(raw: string | null): CardFormat {
  return raw === "square" ? "square" : "og";
}

function getBaseUrl(request: Request): string {
  const url = new URL(request.url);
  if (url.hostname === "localhost" || url.hostname === "127.0.0.1") {
    return url.origin;
  }
  return "https://skillduel.xyz";
}

export async function GET(request: Request): Promise<Response> {
  const url = new URL(request.url);
  const matchId = url.searchParams.get("matchId")?.trim() ?? "";
  const format = parseFormat(url.searchParams.get("format"));
  const demoFlag =
    url.searchParams.get("demo") === "1" || url.searchParams.get("demo") === "true";
  const baseUrl = getBaseUrl(request);

  if (demoFlag || isDemoMatchLookupId(matchId)) {
    const demoKey = `demo:${format}:${baseUrl}`;
    const cachedDemo = pngCache.get(demoKey);
    if (cachedDemo) {
      return new Response(new Uint8Array(cachedDemo.png), {
        status: 200,
        headers: {
          "Content-Type": "image/png",
          "Cache-Control": "public, max-age=60, stale-while-revalidate=300",
          "X-SkillDuel-Card-Format": format,
          "X-SkillDuel-Render-Ms": "1",
          "X-SkillDuel-Cache": "HIT",
        },
      });
    }
    const data = getDemoRankCardData(baseUrl);
    const result = await renderRankCardPng(data, format);
    setCachedPng(demoKey, { png: result.png, renderMs: result.renderMs });
    return new Response(new Uint8Array(result.png), {
      status: 200,
      headers: {
        "Content-Type": "image/png",
        "Cache-Control": "public, max-age=60, stale-while-revalidate=300",
        "X-SkillDuel-Card-Format": format,
        "X-SkillDuel-Render-Ms": String(result.renderMs),
        "X-SkillDuel-Cache": "MISS",
      },
    });
  }

  if (!matchId) {
    return NextResponse.json(
      { error: "Missing matchId query parameter. Pass ?matchId=<uuid-or-short-code> or ?demo=1." },
      { status: 400 }
    );
  }

  if (!isValidMatchLookupId(matchId)) {
    return NextResponse.json(
      { error: "Invalid matchId format. Expected UUID or 6-32 char hex prefix." },
      { status: 400 }
    );
  }

  const data = await loadMatchVerificationData(matchId, baseUrl);
  if (!data) {
    return NextResponse.json(
      { error: `Match "${matchId}" not found.` },
      { status: 404 }
    );
  }

  const cacheKey = `${data.matchId}:${format}:${data.receiptState}:${data.payload?.elo_delta ?? 0}:${data.displayElo}`;
  const cached = pngCache.get(cacheKey);
  if (cached && data.receiptState === "verified") {
    return new Response(new Uint8Array(cached.png), {
      status: 200,
      headers: {
        "Content-Type": "image/png",
        "Cache-Control": "public, max-age=300, stale-while-revalidate=86400",
        "X-SkillDuel-Card-Format": format,
        "X-SkillDuel-Render-Ms": "1",
        "X-SkillDuel-Receipt-State": data.receiptState,
        "X-SkillDuel-Cache": "HIT",
      },
    });
  }

  const result = await renderRankCardPng(data, format);
  if (data.receiptState === "verified") {
    setCachedPng(cacheKey, { png: result.png, renderMs: result.renderMs });
  }
  return new Response(new Uint8Array(result.png), {
    status: 200,
    headers: {
      "Content-Type": "image/png",
      "Cache-Control":
        data.receiptState === "verified"
          ? "public, max-age=300, stale-while-revalidate=86400"
          : "no-store, max-age=0",
      "X-SkillDuel-Card-Format": format,
      "X-SkillDuel-Render-Ms": String(result.renderMs),
      "X-SkillDuel-Receipt-State": data.receiptState,
      "X-SkillDuel-Cache": "MISS",
    },
  });
}
