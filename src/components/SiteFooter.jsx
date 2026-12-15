import React from 'react';
import { META } from '../utils/maritimeStore';

const FOOTER_LINKS = [
  { id: 'about', label: 'About', href: '/about/' },
  { id: 'methodology', label: 'Methodology', href: '/methodology/' },
  { id: 'legal', label: 'Legal Notice', href: '/legal/' },
];

export default function SiteFooter({ activeView, onNavigate, isMapWorkspace = false }) {
  return (
    <footer
      className={`${isMapWorkspace ? 'mt-4' : 'mt-12'} border-t`}
      style={{
        borderColor: 'var(--border)',
        backgroundColor: 'var(--surface)',
      }}
    >
      <div
        className={`${
          isMapWorkspace ? 'max-w-[1400px]' : 'max-w-7xl'
        } mx-auto px-4 sm:px-6 py-7 flex flex-col lg:flex-row lg:items-center justify-between gap-4`}
      >
        {/* Left Block: Brand & Independence Statement */}
        <div className="space-y-1 max-w-2xl">
          <div className="font-headline text-base font-semibold" style={{ color: 'var(--text)' }}>
            Maritime Treaties Atlas
          </div>
          <p className="text-sm leading-relaxed" style={{ color: 'var(--text-muted)' }}>
            Independent{' '}
            <a
              href="https://github.com/shaltootm-hue/maritime-treaties-atlas"
              target="_blank"
              rel="noopener noreferrer"
              className="underline underline-offset-4 hover:opacity-80 transition-opacity"
            >
              open-source
            </a>{' '}
            database for international law of the sea · Not affiliated with IMO, UN, or any government organization.
          </p>
        </div>

        {/* Right Block: Institutional Links & Verification Metadata */}
        <div className="flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-6 shrink-0">
          <nav
            aria-label="Site information"
            className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs font-mono"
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
                      color: active ? 'var(--primary)' : 'var(--text-muted)',
                      fontWeight: active ? 700 : 400,
                    }}
                  >
                    {link.label}
                  </a>
                </React.Fragment>
              );
            })}
            <span aria-hidden="true" style={{ color: 'var(--border)' }}>
              ·
            </span>
            <a
              href="https://sarglobe.org"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:underline underline-offset-4 transition-colors"
              style={{ color: 'var(--text-muted)' }}
            >
              Sister site: SAR Globe (sarglobe.org)
            </a>
          </nav>

          <div
            className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-mono tabular-nums sm:border-l sm:pl-6 min-w-0"
            style={{ color: 'var(--text-muted)', borderColor: 'var(--border)' }}
          >
            <span>maritimetreaties.org</span>
            <span aria-hidden="true">·</span>
            <span>{META.dataDatesShort}</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
