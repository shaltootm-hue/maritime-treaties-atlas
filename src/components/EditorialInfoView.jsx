import React from 'react';
import { ArrowLeft } from 'lucide-react';
import { META } from '../utils/maritimeStore';

const INFO_TABS = [
  { id: 'about', label: 'About' },
  { id: 'methodology', label: 'Methodology' },
  { id: 'legal', label: 'Legal Notice' },
];

const PAGE_META = {
  about: {
    kicker: 'PUBLIC RECORD · ABOUT',
    title: 'About the Maritime Treaties Atlas',
    metadataStrip: null,
  },
  methodology: {
    kicker: 'PUBLIC RECORD · METHODOLOGY',
    title: 'Data Sources & Methodology',
    metadataStrip: `${META.dataDatesShort.toUpperCase()} · 201 ENTITIES · 64 INSTRUMENTS`,
  },
  legal: {
    kicker: 'PUBLIC RECORD · LEGAL NOTICE',
    title: 'Legal Notice, Disclaimer & Privacy',
    metadataStrip: null,
  },
};

export default function EditorialInfoView({ page = 'about', onSelectPage, onBackHome, onOpenAtlas }) {
  const current = PAGE_META[page] || PAGE_META.about;

  return (
    <div className="max-w-[72ch] mx-auto py-4 sm:py-6 space-y-8">
      {/* Top Navigation & Sub-Navigation Strip */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3 text-xs font-mono uppercase tracking-wide">
          <button
            type="button"
            onClick={onOpenAtlas}
            className="inline-flex items-center gap-1.5 cursor-pointer hover:underline underline-offset-4"
            style={{ color: 'var(--primary)' }}
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Back to Atlas</span>
          </button>
          <span aria-hidden="true" style={{ color: 'var(--border)' }}>
            ·
          </span>
          <button
            type="button"
            onClick={onBackHome}
            className="cursor-pointer hover:underline underline-offset-4"
            style={{ color: 'var(--text-muted)' }}
          >
            Home
          </button>
        </div>

        {/* Sub-Navigation Tab Strip */}
        <div
          role="tablist"
          aria-label="Institutional pages"
          className="inline-flex p-1 rounded-lg border gap-1"
          style={{ backgroundColor: 'var(--surface-low)', borderColor: 'var(--border)' }}
        >
          {INFO_TABS.map((t) => {
            const active = page === t.id;
            return (
              <button
                type="button"
                role="tab"
                aria-selected={active}
                key={t.id}
                onClick={() => onSelectPage(t.id)}
                className="px-3 py-1.5 rounded-md text-xs font-bold whitespace-nowrap cursor-pointer transition-colors"
                style={
                  active
                    ? { backgroundColor: 'var(--primary)', color: 'var(--primary-fg)' }
                    : { color: 'var(--text-muted)' }
                }
              >
                {t.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Header */}
      <header className="pb-6 border-b space-y-2.5" style={{ borderColor: 'var(--border)' }}>
        <div
          className="text-xs font-mono uppercase tracking-wide"
          style={{ color: 'var(--secondary)' }}
        >
          {current.kicker}
        </div>
        <h1 className="font-display text-3xl sm:text-4xl font-bold leading-[1.12] tracking-tight">
          {current.title}
        </h1>
        {current.metadataStrip && (
          <div className="text-xs font-mono uppercase tracking-wide pt-1" style={{ color: 'var(--text-muted)' }}>
            {current.metadataStrip}
          </div>
        )}
      </header>

      {/* Body Content */}
      <article className="space-y-8 text-base leading-[1.7]" style={{ color: 'var(--text)' }}>
        {page === 'about' && (
          <>
            <section className="space-y-3">
              <h2 className="font-headline text-xl sm:text-2xl font-bold">Overview</h2>
              <p>
                The Maritime Treaties Atlas is an independent, open-access reference archive that maps, indexes, and
                compares international maritime treaty participation across 201 states and entities.
              </p>
            </section>

            <section className="space-y-3 pt-6 border-t" style={{ borderColor: 'var(--border)' }}>
              <h2 className="font-headline text-xl sm:text-2xl font-bold">Why This Archive Exists</h2>
              <p>
                International maritime law is governed by a complex web of conventions, protocols, and amendments
                spanning the International Maritime Organization (IMO) and the United Nations. While official
                depositary records are publicly available, they are frequently distributed across dense PDFs,
                spreadsheets, and legacy portals that make cross-state comparison and historical tracking difficult.
                The Atlas brings these records into a single, verifiable workspace—combining interactive cartography
                with clean, tabular ratification ledgers so researchers, maritime counsel, flag-state administrations,
                and students can inspect global legal coverage in seconds.
              </p>
            </section>

            <section className="space-y-3 pt-6 border-t" style={{ borderColor: 'var(--border)' }}>
              <h2 className="font-headline text-xl sm:text-2xl font-bold">Scope of Coverage</h2>
              <p>
                The database currently tracks 64 core international instruments, including United Nations Law of the
                Sea agreements (UNCLOS 1982, the 1994 Part XI Implementation Agreement, the 1995 UN Fish Stocks
                Agreement, and the BBNJ High Seas Treaty) alongside 60 multilateral IMO conventions and protocols
                covering maritime safety, search and rescue, marine environment protection, and liability and
                compensation.
              </p>
            </section>

            <section
              className="folio-card p-6 space-y-2.5"
              style={{ borderLeft: '4px solid var(--primary)' }}
            >
              <h2 className="font-headline text-lg sm:text-xl font-bold">Complete Independence</h2>
              <p className="text-sm sm:text-base leading-[1.7]">
                The Maritime Treaties Atlas is an independent personal research and engineering project. It is{' '}
                <strong>not</strong> affiliated with, endorsed by, sponsored by, or officially connected to the
                International Maritime Organization (IMO), the United Nations, DOALOS, or any national government,
                maritime administration, or third-party organization.
              </p>
            </section>

            <section className="space-y-3 pt-6 border-t" style={{ borderColor: 'var(--border)' }}>
              <h2 className="font-headline text-xl sm:text-2xl font-bold">Who runs this site</h2>
              <p>
                The Maritime Treaties Atlas is a personal project by Mohamed Shaltoot (LinkedIn:{' '}
                <a
                  href="https://www.linkedin.com/in/shaltootm/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline underline-offset-4 hover:opacity-80 transition-opacity"
                  style={{ color: 'var(--primary)' }}
                >
                  https://www.linkedin.com/in/shaltootm/
                </a>
                ). It is not funded by anyone and is not affiliated with any organization.
              </p>
              <p>
                General contact:{' '}
                <a
                  href="mailto:contact@maritimetreaties.org"
                  className="underline underline-offset-4 hover:opacity-80 transition-opacity"
                  style={{ color: 'var(--primary)' }}
                >
                  contact@maritimetreaties.org
                </a>
                . To report a data error:{' '}
                <a
                  href="mailto:corrections@maritimetreaties.org"
                  className="underline underline-offset-4 hover:opacity-80 transition-opacity"
                  style={{ color: 'var(--primary)' }}
                >
                  corrections@maritimetreaties.org
                </a>
                .
              </p>
            </section>

            <section className="space-y-3 pt-6 border-t" style={{ borderColor: 'var(--border)' }}>
              <h2 className="font-headline text-xl sm:text-2xl font-bold">How this site was built</h2>
              <p>
                The site was developed with the help of AI tools: Claude (by Anthropic), and Gemini and Antigravity
                (by Google). Decisions, sources and corrections are the owner&apos;s. All treaty data comes from the
                official depositary records of the IMO and the United Nations, not from the AI.
              </p>
            </section>
          </>
        )}

        {page === 'methodology' && (
          <>
            <section className="space-y-3">
              <h2 className="font-headline text-xl sm:text-2xl font-bold">Primary Public Depositary Sources</h2>
              <p>
                Every ratification, accession, and denunciation displayed in the Maritime Treaties Atlas is compiled
                from publicly available treaty depositary records—specifically the IMO <em>Status of Conventions</em>{' '}
                (Status Books Vol. I &amp; II), IMO depositary circulars, the IMO Global Integrated Shipping
                Information System (GISIS), the UN Division for Ocean Affairs and the Law of the Sea (DOALOS), and the
                United Nations Treaty Collection (UNTC).
              </p>
            </section>

            <section className="space-y-4 pt-6 border-t" style={{ borderColor: 'var(--border)' }}>
              <h2 className="font-headline text-xl sm:text-2xl font-bold">Status Classifications</h2>
              <dl className="space-y-4">
                <div className="pl-4 border-l-2" style={{ borderColor: 'var(--primary)' }}>
                  <dt className="text-xs font-mono uppercase tracking-wide font-bold" style={{ color: 'var(--primary)' }}>
                    Active Party
                  </dt>
                  <dd className="mt-1">
                    The state or entity has deposited an instrument of ratification, acceptance, approval, accession,
                    or succession, and the treaty is either in force or pending entry into force for that party.
                  </dd>
                </div>
                <div className="pl-4 border-l-2" style={{ borderColor: 'var(--secondary)' }}>
                  <dt className="text-xs font-mono uppercase tracking-wide font-bold" style={{ color: 'var(--secondary)' }}>
                    Denounced
                  </dt>
                  <dd className="mt-1">
                    The state was previously a party to the instrument and has formally deposited an instrument of
                    denunciation.
                  </dd>
                </div>
                <div className="pl-4 border-l-2" style={{ borderColor: 'var(--border)' }}>
                  <dt className="text-xs font-mono uppercase tracking-wide font-bold" style={{ color: 'var(--text-muted)' }}>
                    Non-Party
                  </dt>
                  <dd className="mt-1">
                    No active instrument of binding consent is recorded with the depositary. Signatories that have not
                    yet ratified are not counted as Active Parties.
                  </dd>
                </div>
              </dl>
            </section>

            <section className="space-y-3 pt-6 border-t" style={{ borderColor: 'var(--border)' }}>
              <h2 className="font-headline text-xl sm:text-2xl font-bold">
                States, Territories &amp; Coverage Rankings
              </h2>
              <p>
                The dataset covers 201 states and entities, including UN Member States, non-member observer states,
                and relevant maritime territories/associate members where depositary records track distinct
                extensions. State rankings and percentage scores reflect the ratio of active ratifications out of the
                64 tracked instruments and do not measure domestic enforcement or compliance.
              </p>
            </section>

            <section className="space-y-3 pt-6 border-t" style={{ borderColor: 'var(--border)' }}>
              <h2 className="font-headline text-xl sm:text-2xl font-bold">Updates &amp; Corrections</h2>
              <p>
                Data as at <strong>{META.asOfIMO}</strong> (IMO) and <strong>{META.asOfUN}</strong> (UN). Because
                treaty statuses change continuously, please verify critical standings directly against the official
                depositary.
              </p>
              <p>
                To report an error, email{' '}
                <a
                  href="mailto:corrections@maritimetreaties.org"
                  className="underline underline-offset-4 hover:opacity-80 transition-opacity"
                  style={{ color: 'var(--primary)' }}
                >
                  corrections@maritimetreaties.org
                </a>{' '}
                with the source (depositary notification or official page). The official depositary record always
                prevails.
              </p>
            </section>

            <section className="space-y-3 pt-6 border-t" style={{ borderColor: 'var(--border)' }}>
              <h2 className="font-headline text-xl sm:text-2xl font-bold">Suggested Citation</h2>
              <p>
                When referencing maps, tables, or exported datasets from this archive, please cite:
              </p>
              <p>
                <code
                  className="font-mono text-xs px-2.5 py-1.5 rounded-lg border inline-block"
                  style={{ borderColor: 'var(--border)', backgroundColor: 'var(--surface)' }}
                >
                  {META.citationText}
                </code>
              </p>
            </section>
          </>
        )}

        {page === 'legal' && (
          <>
            <section className="space-y-3">
              <h2 className="font-headline text-xl sm:text-2xl font-bold">
                1. No Affiliation (Independent &amp; Unofficial)
              </h2>
              <p>
                This website is an independent, unofficial publication. It is not affiliated with, endorsed by, or
                connected to the International Maritime Organization (IMO), the United Nations, or any government or
                organization. All references to international bodies, conventions, or protocols are strictly
                descriptive.
              </p>
            </section>

            <section className="space-y-3 pt-6 border-t" style={{ borderColor: 'var(--border)' }}>
              <h2 className="font-headline text-xl sm:text-2xl font-bold">
                2. Informational Purpose Only (No Legal Advice)
              </h2>
              <p>
                All maps, state dossiers, comparison tables, and CSV exports on this website are provided strictly for
                general informational, academic, and research purposes. Nothing on this site constitutes legal advice
                or creates an attorney-client relationship.
              </p>
            </section>

            <section className="space-y-3 pt-6 border-t" style={{ borderColor: 'var(--border)' }}>
              <h2 className="font-headline text-xl sm:text-2xl font-bold">3. Official Depositary Precedence</h2>
              <p>
                International treaty participation changes continuously through new ratifications, reservations,
                declarations, and denunciations. The authoritative legal record always rests exclusively with the
                official treaty depositary (the Secretary-General of the IMO or the Secretary-General of the United
                Nations). Always verify critical legal standings directly against official depositary notifications
                before relying on them in legal proceedings, regulatory filings, or commercial operations.
              </p>
            </section>

            <section className="space-y-3 pt-6 border-t" style={{ borderColor: 'var(--border)' }}>
              <h2 className="font-headline text-xl sm:text-2xl font-bold">4. Open Data &amp; Attribution</h2>
              <p>
                Underlying treaty ratification facts are matters of public international record. You are welcome to
                export CSV datasets and reference charts from this site for academic, journalistic, or professional
                use with attribution (
                <code
                  className="font-mono text-xs px-2 py-0.5 rounded border"
                  style={{ borderColor: 'var(--border)', backgroundColor: 'var(--surface)' }}
                >
                  {META.citationText}
                </code>
                ).
              </p>
            </section>

            <section className="space-y-3 pt-6 border-t" style={{ borderColor: 'var(--border)' }}>
              <h2 className="font-headline text-xl sm:text-2xl font-bold">5. Privacy Notice</h2>
              <p>
                The Maritime Treaties Atlas does not require user accounts, does not sell personal data, and does not
                use third-party advertising trackers. Standard, privacy-respecting web analytics may be used solely to
                monitor site performance and uptime.
              </p>
            </section>

            <section className="space-y-3 pt-6 border-t" style={{ borderColor: 'var(--border)' }}>
              <h2 className="font-headline text-xl sm:text-2xl font-bold">6. Corrections</h2>
              <p>
                To report an error, email{' '}
                <a
                  href="mailto:corrections@maritimetreaties.org"
                  className="underline underline-offset-4 hover:opacity-80 transition-opacity"
                  style={{ color: 'var(--primary)' }}
                >
                  corrections@maritimetreaties.org
                </a>{' '}
                with the source (depositary notification or official page). The official depositary record always
                prevails.
              </p>
            </section>
          </>
        )}
      </article>
    </div>
  );
}
