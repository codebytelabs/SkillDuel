import Link from "next/link";

const FOOTER_LINKS = [
  { href: "/arena", label: "Arenas", title: "Browse all SkillDuel arenas" },
  { href: "/compare", label: "Compare", title: "Compare SkillDuel with LeetCode, HackerRank, and take-home tests" },
  { href: "/guides/sql-speedrun", label: "Guides", title: "Read SkillDuel arena strategy and technical guides" },
  { href: "/scout", label: "Hire Talent", title: "Explore SkillDuel Scout for hiring teams" },
  { href: "/verification", label: "Verification", title: "Learn how SkillDuel verifies match scores and Ed25519 receipts" },
  { href: "/privacy", label: "Privacy", title: "Read the SkillDuel privacy policy" },
  { href: "/terms", label: "Terms", title: "Read the SkillDuel terms of service" },
] as const;

export function SiteFooter() {
  return (
    <footer
      data-surface="concrete"
      className="border-t border-[var(--sd-border)] bg-[var(--sd-surface)] text-[var(--sd-ink-muted)]"
    >
      <div className="mx-auto flex max-w-[1280px] flex-col justify-between gap-5 px-4 py-8 text-[0.8125rem] sm:px-6 lg:flex-row lg:items-center lg:px-8">
        <div className="flex flex-col gap-1.5">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <Link
              href="/"
              title="SkillDuel home"
              className="font-extrabold text-[var(--sd-ink)] transition-colors hover:text-[var(--sd-accent-text)]"
              style={{ fontFamily: "var(--sd-font-display)" }}
            >
              SkillDuel
            </Link>
            <span className="sd-tabular text-[var(--sd-ink-subtle)]">skillduel.xyz</span>
            <span>Live Preview · Subscription-only competition · Zero player cash wagers</span>
          </div>
          <p className="text-[0.75rem] text-[var(--sd-ink-subtle)]">
            Built by{" "}
            <a
              href="https://codebytelabs.com"
              target="_blank"
              rel="noopener noreferrer"
              title="Visit Codebyte Labs"
              className="font-semibold text-[var(--sd-ink-muted)] underline decoration-[var(--sd-border)] underline-offset-2 transition-colors hover:text-[var(--sd-ink)]"
            >
              Codebyte Labs
            </a>
          </p>
        </div>

        <nav
          aria-label="Footer navigation"
          className="flex flex-wrap items-center gap-x-5 gap-y-2 font-semibold"
        >
          {FOOTER_LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              title={link.title}
              className="transition-colors hover:text-[var(--sd-ink)]"
            >
              {link.label}
            </Link>
          ))}
          <a
            href="mailto:founder@codebytelabs.com"
            title="Email the SkillDuel founder at Codebyte Labs"
            className="transition-colors hover:text-[var(--sd-ink)]"
          >
            Contact
          </a>
        </nav>
      </div>
    </footer>
  );
}
