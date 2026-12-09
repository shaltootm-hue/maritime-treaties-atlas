import React from 'react';
import { META } from '../utils/maritimeStore';

const FOOTER_LINKS = [
  { id: 'about', label: 'About', href: '?view=about' },
  { id: 'methodology', label: 'Methodology', href: '?view=methodology' },
  { id: 'legal', label: 'Legal Notice', href: '?view=legal' },
];

export default function SiteFooter({ activeView, onNavigate, isMapWorkspace = false }) {
  return (
    <footer
      className={`${isMapWorkspace ? 'mt-4' : 'mt-12'} border-t`}
      style={{
        borderColor: 'var(--border)',
        backgroundColor: 'var(--lookup-bg)',
      }}
    >
      <div
        className={`${
          isMapWorkspace ? 'max-w-[1400px]' : 'max-w-7xl'
        } mx-auto px-3 sm:px-6 py-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4`}
      >
        {/* Left / Top Block: Update Tag & Independence Statement */}
        <div className="space-y-1.5 max-w-3xl">
          <div
            className="text-[10px] font-mono uppercase tracking-widest font-semibold"
            style={{ color: 'var(--text-muted)' }}
          >
            LAST UPDATED {META.updated.toUpperCase()}
          </div>
          <p className="text-xs leading-relaxed" style={{ color: 'var(--text-muted)' }}>
            Maritime Treaties Atlas is an independent, unofficial reference project. It is not affiliated with,
            endorsed by, or connected to the International Maritime Organization (IMO), the United Nations, or any
            government, agency, or organization.
          </p>
        </div>

        {/* Right / Bottom Links */}
        <nav
          aria-label="Site information"
          className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px] font-mono uppercase tracking-wider shrink-0"
        >
          {FOOTER_LINKS.map((link, idx) => {
            const active = activeView === link.id;
            return (
              <React.Fragment key={link.id}>
                {idx > 0 && (
                  <span aria-hidden="true" style={{ color: 'var(--border)' }}>
                    ·
                  </span>
                )}
                <a
                  href={link.href}
                  onClick={(e) => {
                    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
                    e.preventDefault();
                    onNavigate(link.id);
                    if (typeof window !== 'undefined') window.scrollTo({ top: 0, behavior: 'auto' });
                  }}
                  aria-current={active ? 'page' : undefined}
                  className="hover:underline underline-offset-4 transition-colors"
                  style={{
                    color: active ? 'var(--text)' : 'var(--text-muted)',
                    fontWeight: active ? 600 : 500,
                  }}
                >
                  {link.label}
                </a>
              </React.Fragment>
            );
          })}
        </nav>
      </div>
    </footer>
  );
}
