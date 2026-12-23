import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import React, { type ReactNode } from "react";
import { Resvg } from "@resvg/resvg-js";
import QRCode from "qrcode";
import satori, { type Font } from "satori";
import {
  formatArenaBadge,
  formatSplitMs,
  type CardFormat,
  type MatchVerificationBundle,
} from "./data";

function bundledFontCandidates(filename: string): string[] {
  const cwd = process.cwd();
  return [
    path.join(cwd, "src/app/api/og/rank-card/fonts", filename),
    path.join(cwd, "apps/web/src/app/api/og/rank-card/fonts", filename),
  ];
}

const SANS_REGULAR_CANDIDATES = [
  ...bundledFontCandidates("PlusJakartaSans-400.ttf"),
  "/System/Library/Fonts/Supplemental/Arial.ttf",
  "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
  "/usr/share/fonts/truetype/liberation/LiberationSans-Regular.ttf",
];

const SANS_BOLD_CANDIDATES = [
  ...bundledFontCandidates("PlusJakartaSans-700.ttf"),
  "/System/Library/Fonts/Supplemental/Arial Bold.ttf",
  "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",
  "/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf",
];

const MONO_REGULAR_CANDIDATES = [
  ...bundledFontCandidates("JetBrainsMono-400.ttf"),
  "/System/Library/Fonts/Supplemental/Courier New.ttf",
  "/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf",
  "/usr/share/fonts/truetype/liberation/LiberationMono-Regular.ttf",
];

const MONO_BOLD_CANDIDATES = [
  ...bundledFontCandidates("JetBrainsMono-700.ttf"),
  "/System/Library/Fonts/Supplemental/Courier New Bold.ttf",
  "/usr/share/fonts/truetype/dejavu/DejaVuSansMono-Bold.ttf",
  "/usr/share/fonts/truetype/liberation/LiberationMono-Bold.ttf",
];

const globalForOg = globalThis as unknown as {
  __sdOgFonts?: Font[];
};

function readFirstExistingFont(candidates: string[], label: string): ArrayBuffer {
  for (const candidate of candidates) {
    if (existsSync(candidate)) {
      const buf = readFileSync(candidate);
      return buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
    }
  }
  throw new Error(`No local TTF font found for ${label}. Checked: ${candidates.join(", ")}`);
}

export function loadOgFonts(): Font[] {
  if (globalForOg.__sdOgFonts) {
    return globalForOg.__sdOgFonts;
  }

  const fonts: Font[] = [
    {
      name: "SkillSans",
      data: readFirstExistingFont(SANS_REGULAR_CANDIDATES, "SkillSans 400"),
      weight: 400,
      style: "normal",
    },
    {
      name: "SkillSans",
      data: readFirstExistingFont(SANS_BOLD_CANDIDATES, "SkillSans 700"),
      weight: 700,
      style: "normal",
    },
    {
      name: "SkillMono",
      data: readFirstExistingFont(MONO_REGULAR_CANDIDATES, "SkillMono 400"),
      weight: 400,
      style: "normal",
    },
    {
      name: "SkillMono",
      data: readFirstExistingFont(MONO_BOLD_CANDIDATES, "SkillMono 700"),
      weight: 700,
      style: "normal",
    },
  ];

  globalForOg.__sdOgFonts = fonts;
  return fonts;
}

const CALIPER_LOGO_SVG_DATA_URI = `data:image/svg+xml;base64,${Buffer.from(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" fill="none">
    <path d="M32 16H64L55 27H37L27 37V55L16 64V32L32 16Z" fill="#F3F3EF"/>
    <path d="M68 84H36L45 73H63L73 63V45L84 36V68L68 84Z" fill="#F3F3EF"/>
    <path d="M77 15L85 23L23 85L15 77L77 15Z" fill="#FF4D00"/>
  </svg>`
).toString("base64")}`;

async function buildQrDataUri(url: string): Promise<string> {
  const svg = await QRCode.toString(url, {
    type: "svg",
    margin: 1,
    width: 128,
    errorCorrectionLevel: "M",
    color: {
      dark: "#111215",
      light: "#F3F3EF",
    },
  });
  return `data:image/svg+xml;base64,${Buffer.from(svg, "utf8").toString("base64")}`;
}

function buildFrameTicksSvgDataUri(
  width: number,
  height: number,
  pad: number,
  isSquare: boolean
): string {
  const lines: string[] = [];
  const hStart = pad + 12;
  const hEnd = width - pad - 12;
  const hStep = isSquare ? 14 : 12;
  let idx = 0;
  for (let x = hStart; x <= hEnd; x += hStep) {
    const major = idx % 5 === 0;
    const len = major ? 10 : 5;
    const stroke = major ? "#5A6070" : "#2D313B";
    lines.push(`<line x1="${x}" y1="6" x2="${x}" y2="${6 + len}" stroke="${stroke}" stroke-width="1"/>`);
    lines.push(
      `<line x1="${x}" y1="${height - 6 - len}" x2="${x}" y2="${height - 6}" stroke="${stroke}" stroke-width="1"/>`
    );
    idx += 1;
  }

  const vStart = pad + 12;
  const vEnd = height - pad - 12;
  const vStep = isSquare ? 14 : 12;
  idx = 0;
  for (let y = vStart; y <= vEnd; y += vStep) {
    const major = idx % 5 === 0;
    const len = major ? 10 : 5;
    const stroke = major ? "#5A6070" : "#2D313B";
    lines.push(`<line x1="6" y1="${y}" x2="${6 + len}" y2="${y}" stroke="${stroke}" stroke-width="1"/>`);
    lines.push(
      `<line x1="${width - 6 - len}" y1="${y}" x2="${width - 6}" y2="${y}" stroke="${stroke}" stroke-width="1"/>`
    );
    idx += 1;
  }

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">${lines.join("")}</svg>`;
  return `data:image/svg+xml;base64,${Buffer.from(svg, "utf8").toString("base64")}`;
}

function buildTrackTicksSvgDataUri(count: number): string {
  const width = 400;
  const lines: string[] = [
    `<line x1="0" y1="9" x2="${width}" y2="9" stroke="#2E323D" stroke-width="2"/>`,
  ];
  for (let i = 0; i <= count; i += 1) {
    const x = Math.round((i / count) * width);
    const major = i % 4 === 0;
    const y1 = major ? 4 : 6;
    const y2 = major ? 14 : 12;
    const stroke = major ? "#565C6B" : "#333844";
    lines.push(`<line x1="${x}" y1="${y1}" x2="${x}" y2="${y2}" stroke="${stroke}" stroke-width="1"/>`);
  }
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="18" viewBox="0 0 ${width} 18">${lines.join("")}</svg>`;
  return `data:image/svg+xml;base64,${Buffer.from(svg, "utf8").toString("base64")}`;
}

const OG_FRAME_TICKS = buildFrameTicksSvgDataUri(1200, 630, 20, false);
const SQUARE_FRAME_TICKS = buildFrameTicksSvgDataUri(1080, 1080, 28, true);
const OG_TRACK_TICKS = buildTrackTicksSvgDataUri(24);
const SQUARE_TRACK_TICKS = buildTrackTicksSvgDataUri(32);

function getDeltaStyle(delta: number, rated: boolean): {
  label: string;
  bg: string;
  border: string;
  color: string;
} {
  if (!rated) {
    return {
      label: "UNRATED",
      bg: "#2A1516",
      border: "#FF5C5C",
      color: "#FF5C5C",
    };
  }
  if (delta > 0) {
    return {
      label: `+${delta} ELO`,
      bg: "#0D2C22",
      border: "#14C58A",
      color: "#14C58A",
    };
  }
  if (delta < 0) {
    return {
      label: `${delta} ELO`,
      bg: "#2A1516",
      border: "#FF5C5C",
      color: "#FF5C5C",
    };
  }
  return {
    label: "0 ELO",
    bg: "#1D2028",
    border: "#4F5462",
    color: "#A0A5B1",
  };
}

function getDivisionStyle(division: string, percentileTop: number | null): {
  label: string;
  bg: string;
  border: string;
  color: string;
} {
  const suffix = percentileTop !== null ? ` · TOP ${percentileTop}%` : "";
  const label = `${division.toUpperCase()}${suffix}`;
  if (division === "Master" || division === "Champion") {
    return {
      label,
      bg: "#261E0B",
      border: "#E0B145",
      color: "#E0B145",
    };
  }
  if (division === "Platinum") {
    return {
      label,
      bg: "#12242A",
      border: "#5BC0BE",
      color: "#8AD8D6",
    };
  }
  return {
    label,
    bg: "#1C1F26",
    border: "#4B505E",
    color: "#D0D4DD",
  };
}

function getSignatureLabel(data: MatchVerificationBundle): {
  text: string;
  color: string;
} {
  if (data.receiptState === "verified") {
    return { text: "ED25519 SIGNED", color: "#14C58A" };
  }
  if (data.receiptState === "failed") {
    return { text: "SIGNATURE INVALID", color: "#FF5C5C" };
  }
  if (data.receiptState === "demo") {
    return { text: "DEMO PREVIEW", color: "#E0B145" };
  }
  return { text: "AWAITING SIGNATURE", color: "#A0A5B1" };
}

function normalizeThreeStages(splits: number[], totalSolveMs: number): number[] {
  if (splits.length >= 3) return splits.slice(0, 3);
  if (splits.length === 2) return [splits[0], splits[1], Math.max(0, totalSolveMs - splits[0] - splits[1])];
  if (splits.length === 1) return [splits[0]];
  return [totalSolveMs];
}

function buildCardElement(
  data: MatchVerificationBundle,
  format: CardFormat,
  qrDataUri: string
): ReactNode {
  const isSquare = format === "square";
  const width = isSquare ? 1080 : 1200;
  const height = isSquare ? 1080 : 630;
  const pad = isSquare ? 28 : 20;
  const stageList = normalizeThreeStages(data.stageSplitsMs, data.solveMs);
  const maxSplit = Math.max(...stageList, 1);

  const deltaStyle = getDeltaStyle(data.eloDelta, data.rated);
  const divisionStyle = getDivisionStyle(data.division, data.percentileTop);
  const sigInfo = getSignatureLabel(data);
  const integrityStr = data.integrityScore.toFixed(2);
  const integrityColor = data.integrityScore >= 0.8 ? "#A0A5B1" : "#FF5C5C";
  const arenaBadge = formatArenaBadge(data.arenaSlug);
  const shortDisplay = data.shortCode.toLowerCase();
  const displayHost = `skillduel.xyz/v/${shortDisplay}`;

  const frameTicksUri = isSquare ? SQUARE_FRAME_TICKS : OG_FRAME_TICKS;
  const trackTicksUri = isSquare ? SQUARE_TRACK_TICKS : OG_TRACK_TICKS;

  const headerNode = (
    <div
      style={{
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        width: "100%",
        paddingBottom: isSquare ? 22 : 16,
        borderBottom: "1px solid #2A2D36",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
        <img
          src={CALIPER_LOGO_SVG_DATA_URI}
          width={isSquare ? 34 : 28}
          height={isSquare ? 34 : 28}
          alt=""
        />
        <span
          style={{
            display: "flex",
            fontFamily: "SkillMono",
            fontSize: isSquare ? 20 : 16,
            fontWeight: 700,
            letterSpacing: "0.08em",
            color: "#D6D8DD",
          }}
        >
          {data.isDemo
            ? "SKILLDUEL · DEMO CALIBRATION SLIP"
            : "SKILLDUEL · VERIFIED CALIBRATION"}
        </span>
      </div>
      <div
        style={{
          display: "flex",
          fontFamily: "SkillMono",
          fontSize: isSquare ? 19 : 16,
          fontWeight: 700,
          letterSpacing: "0.08em",
          color: "#A0A5B1",
        }}
      >
        {`${arenaBadge} #${data.shortCode.toUpperCase()}`}
      </div>
    </div>
  );

  const eloSection = (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        gap: isSquare ? 20 : 16,
      }}
    >
      <div
        style={{
          display: "flex",
          fontFamily: "SkillSans",
          fontSize: isSquare ? 210 : 186,
          fontWeight: 700,
          lineHeight: 0.92,
          letterSpacing: "-0.04em",
          color: "#F3F3EF",
        }}
      >
        {String(data.displayElo)}
      </div>

      <div style={{ display: "flex", alignItems: "center", gap: 14, flexWrap: "wrap" }}>
        <div
          style={{
            display: "flex",
            padding: isSquare ? "10px 22px" : "8px 18px",
            borderRadius: 9999,
            backgroundColor: deltaStyle.bg,
            border: `2px solid ${deltaStyle.border}`,
            fontFamily: "SkillMono",
            fontSize: isSquare ? 24 : 20,
            fontWeight: 700,
            letterSpacing: "0.04em",
            color: deltaStyle.color,
          }}
        >
          {deltaStyle.label}
        </div>
        <div
          style={{
            display: "flex",
            padding: isSquare ? "10px 22px" : "8px 18px",
            borderRadius: 9999,
            backgroundColor: divisionStyle.bg,
            border: `2px solid ${divisionStyle.border}`,
            fontFamily: "SkillMono",
            fontSize: isSquare ? 22 : 18,
            fontWeight: 700,
            letterSpacing: "0.05em",
            color: divisionStyle.color,
          }}
        >
          {divisionStyle.label}
        </div>
      </div>

      {data.isGhost ? (
        <div
          style={{
            display: "flex",
            fontFamily: "SkillMono",
            fontSize: isSquare ? 17 : 14,
            color: "#A0A5B1",
          }}
        >
          OPPONENT: VERIFIED GHOST (RECORDED HUMAN RUN)
        </div>
      ) : null}
    </div>
  );

  const splitsSection = (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        gap: isSquare ? 24 : 18,
        width: "100%",
      }}
    >
      {stageList.map((splitMs, index) => {
        const pct = Math.max(8, Math.min(100, Math.round((splitMs / maxSplit) * 100)));
        const barColor = index === 0 ? "#14C58A" : index === 1 ? "#FF4D00" : "#F3F3EF";
        return (
          <div
            key={`stage-${index}`}
            style={{
              display: "flex",
              flexDirection: "column",
              gap: 8,
              width: "100%",
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                width: "100%",
              }}
            >
              <span
                style={{
                  display: "flex",
                  fontFamily: "SkillSans",
                  fontSize: isSquare ? 32 : 24,
                  fontWeight: 700,
                  color: "#E3E5EA",
                  letterSpacing: "0.03em",
                }}
              >
                {`S${index + 1}`}
              </span>
              <span
                style={{
                  display: "flex",
                  fontFamily: "SkillMono",
                  fontSize: isSquare ? 32 : 24,
                  fontWeight: 700,
                  color: "#F3F3EF",
                }}
              >
                {formatSplitMs(splitMs)}
              </span>
            </div>

            <div
              style={{
                display: "flex",
                position: "relative",
                width: "100%",
                height: 18,
                alignItems: "center",
              }}
            >
              <img
                src={trackTicksUri}
                width={isSquare ? 880 : 480}
                height={18}
                style={{
                  position: "absolute",
                  left: 0,
                  top: 0,
                  width: "100%",
                  height: 18,
                }}
                alt=""
              />
              <div
                style={{
                  display: "flex",
                  position: "relative",
                  width: `${pct}%`,
                  height: isSquare ? 6 : 5,
                  backgroundColor: barColor,
                  borderRadius: 2,
                }}
              />
              <div
                style={{
                  display: "flex",
                  position: "relative",
                  marginLeft: -3,
                  width: 3,
                  height: isSquare ? 18 : 14,
                  backgroundColor: "#F3F3EF",
                  borderRadius: 1,
                }}
              />
            </div>
          </div>
        );
      })}

      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          width: "100%",
          paddingTop: isSquare ? 18 : 14,
          borderTop: "1px solid #2A2D36",
        }}
      >
        <span
          style={{
            display: "flex",
            fontFamily: "SkillMono",
            fontSize: isSquare ? 28 : 22,
            fontWeight: 700,
            letterSpacing: "0.08em",
            color: "#A0A5B1",
          }}
        >
          TOTAL
        </span>
        <span
          style={{
            display: "flex",
            fontFamily: "SkillMono",
            fontSize: isSquare ? 40 : 32,
            fontWeight: 700,
            color: "#F3F3EF",
          }}
        >
          {formatSplitMs(data.solveMs)}
        </span>
      </div>
    </div>
  );

  const footerNode = (
    <div
      style={{
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        width: "100%",
        paddingTop: isSquare ? 22 : 16,
        borderTop: "1px solid #2A2D36",
      }}
    >
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          gap: 6,
          flex: 1,
          paddingRight: 20,
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 10,
            fontFamily: "SkillMono",
            fontSize: isSquare ? 19 : 16,
            fontWeight: 700,
            letterSpacing: "0.05em",
          }}
        >
          <span style={{ display: "flex", color: integrityColor }}>
            {`INTEGRITY ${integrityStr}`}
          </span>
          <span style={{ display: "flex", color: "#4F5462" }}>·</span>
          <span style={{ display: "flex", color: sigInfo.color }}>
            {sigInfo.text}
          </span>
          <span style={{ display: "flex", color: "#4F5462" }}>·</span>
          <span style={{ display: "flex", color: "#D6D8DD" }}>
            {displayHost}
          </span>
        </div>

        {data.pqPreviewDisclosure ? (
          <div
            style={{
              display: "flex",
              fontFamily: "SkillMono",
              fontSize: isSquare ? 14 : 12,
              color: "#E0B145",
            }}
          >
            {`ML-DSA-65: ${data.pqPreviewDisclosure}`}
          </div>
        ) : null}
      </div>

      <div
        style={{
          display: "flex",
          padding: 6,
          borderRadius: 6,
          backgroundColor: "#F3F3EF",
          border: "1px solid #2A2D36",
        }}
      >
        <img
          src={qrDataUri}
          width={isSquare ? 96 : 82}
          height={isSquare ? 96 : 82}
          alt=""
        />
      </div>
    </div>
  );

  return (
    <div
      style={{
        display: "flex",
        position: "relative",
        width,
        height,
        backgroundColor: "#111215",
        color: "#F3F3EF",
        padding: pad,
      }}
    >
      {/* Single SVG perimeter chronograph ruler (zero Yoga tick bloat) */}
      <img
        src={frameTicksUri}
        width={width}
        height={height}
        style={{
          position: "absolute",
          left: 0,
          top: 0,
          width,
          height,
        }}
        alt=""
      />

      {/* Main calibration slip frame */}
      <div
        style={{
          display: "flex",
          position: "relative",
          flexDirection: "column",
          justifyContent: "space-between",
          width: "100%",
          height: "100%",
          border: "1px solid #2A2D36",
          borderRadius: 12,
          backgroundColor: "#14161A",
          padding: isSquare ? "44px 52px 36px 64px" : "32px 44px 26px 56px",
        }}
      >
        {/* Signature Signal Orange left calibration notch */}
        <div
          style={{
            display: "flex",
            position: "absolute",
            left: -1,
            top: isSquare ? 148 : 112,
            width: isSquare ? 12 : 10,
            height: isSquare ? 190 : 148,
            backgroundColor: "#FF4D00",
            borderTopRightRadius: 4,
            borderBottomRightRadius: 4,
          }}
        />

        {headerNode}

        {isSquare ? (
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              justifyContent: "space-between",
              flex: 1,
              paddingTop: 32,
              paddingBottom: 28,
              gap: 32,
            }}
          >
            {eloSection}
            <div style={{ display: "flex", height: 1, width: "100%", backgroundColor: "#2A2D36" }} />
            {splitsSection}
          </div>
        ) : (
          <div
            style={{
              display: "flex",
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
              flex: 1,
              gap: 54,
              paddingTop: 18,
              paddingBottom: 18,
            }}
          >
            <div
              style={{
                display: "flex",
                width: "49%",
                flexDirection: "column",
                justifyContent: "center",
              }}
            >
              {eloSection}
            </div>
            <div
              style={{
                display: "flex",
                width: 1,
                height: "84%",
                backgroundColor: "#2A2D36",
              }}
            />
            <div
              style={{
                display: "flex",
                width: "45%",
                flexDirection: "column",
                justifyContent: "center",
              }}
            >
              {splitsSection}
            </div>
          </div>
        )}

        {footerNode}
      </div>
    </div>
  );
}

export async function renderRankCardPng(
  data: MatchVerificationBundle,
  format: CardFormat = "og"
): Promise<{ png: Buffer; width: number; height: number; renderMs: number }> {
  const startedAt = performance.now();
  const width = format === "square" ? 1080 : 1200;
  const height = format === "square" ? 1080 : 630;
  const fonts = loadOgFonts();
  const qrDataUri = await buildQrDataUri(data.verifyUrl);
  const tree = buildCardElement(data, format, qrDataUri);

  const svg = await satori(tree, {
    width,
    height,
    fonts,
  });

  const resvg = new Resvg(svg, {
    fitTo: {
      mode: "width",
      value: width,
    },
  });
  const rendered = resvg.render();
  const png = Buffer.from(rendered.asPng());
  const renderMs = Math.round(performance.now() - startedAt);

  return { png, width, height, renderMs };
}
