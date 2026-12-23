import Link from "next/link";

const FOOTER_LINKS = [
  { href: "/arena", label: "Arenas" },
  { href: "/scout", label: "Hire Talent" },
  { href: "/verification", label: "Verification" },
  { href: "/privacy", label: "Privacy" },
  { href: "/terms", label: "Terms" },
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
              className="transition-colors hover:text-[var(--sd-ink)]"
            >
              {link.label}
            </Link>
          ))}
          <a
            href="mailto:founder@codebytelabs.com"
            className="transition-colors hover:text-[var(--sd-ink)]"
          >
            Contact
          </a>
        </nav>
      </div>
    </footer>
  );
}
