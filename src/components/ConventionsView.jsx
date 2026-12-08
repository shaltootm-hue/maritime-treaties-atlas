import React, { useState, useMemo } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Download,
  ExternalLink,
  GitCompareArrows,
  Globe,
  Search,
} from 'lucide-react';
import {
  CATEGORIES,
  CONVENTIONS,
  ENTITIES,
  TOTAL_CONVS,
  downloadCSV,
  getTreatyMetadata,
} from '../utils/maritimeStore';

const OUTLINE_ITEMS = [
  { id: 'treaty-overview', label: 'Overview & Metadata' },
  { id: 'treaty-summary', label: 'Ratification Summary' },
  { id: 'treaty-parties', label: 'Parties & Ledger' },
  { id: 'treaty-denunciations', label: 'Denunciations' },
  { id: 'treaty-provisions', label: 'Key Provisions & Sources' },
];

export default function ConventionsView({
  selectedConvIdx,
  setSelectedConvIdx,
  onViewConvOnMap,
  onOpenCompare,
  onJumpEntity,
}) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [activeSection, setActiveSection] = useState('treaty-overview');
  const [entityStatus, setEntityStatus] = useState('x');
  const [entitySearch, setEntitySearch] = useState('');

  const sel = CONVENTIONS[selectedConvIdx] || CONVENTIONS[0];
  const meta = useMemo(() => getTreatyMetadata(sel), [sel]);

  const denouncingEntities = useMemo(
    () =>
      ENTITIES.filter((e) => e.s[sel.i] === 'd').sort((a, b) => a.name.localeCompare(b.name)),
    [sel]
  );

  const matchingEntities = useMemo(() => {
    const q = entitySearch.trim().toLowerCase();
    return ENTITIES.filter((e) => {
      const st = e.s[sel.i];
      if (entityStatus !== 'ALL' && st !== entityStatus) return false;
      if (q && !e.name.toLowerCase().includes(q)) return false;
      return true;
    }).sort((a, b) => a.name.localeCompare(b.name));
  }, [sel, entityStatus, entitySearch]);

  function exportConvCSV() {
    const rows = [['Entity', 'Type', 'Status', 'Total Ratifications', 'Global Coverage %']];
    ENTITIES.forEach((e) =>
      rows.push([
        e.name,
        e.typeLabel,
        e.s[sel.i] === 'x' ? 'Ratified' : e.s[sel.i] === 'd' ? 'Denounced' : 'Not Party',
        e.ratified,
        `${e.pct.toFixed(1)}%`,
      ])
    );
    downloadCSV(`${sel.o}_${sel.n.replace(/[^a-z0-9]/gi, '_')}.csv`, rows);
  }

  function jumpToSection(id) {
    setActiveSection(id);
    setDrawerOpen(false);
    const el = document.getElementById(id);
    if (el) {
      const prefersReduced =
        typeof window !== 'undefined' &&
        window.matchMedia &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      el.scrollIntoView({ behavior: prefersReduced ? 'auto' : 'smooth', block: 'start' });
    }
  }

  const metadataParts = [
    sel.o,
    meta.citation.startsWith(sel.o) ? meta.citation.replace(`${sel.o} · `, '') : meta.citation,
    meta.adopted ? (meta.adopted.startsWith('ADOPTED') ? meta.adopted : `ADOPTED ${meta.adopted}`) : null,
    meta.inForce ? `IN FORCE ${meta.inForce}` : null,
    `${sel.ratified} PARTIES`,
  ].filter(Boolean);

  return (
    <div className="flex flex-col lg:flex-row gap-8 lg:gap-10 items-start py-2">
      {/* Mobile Collapsible Drawer Trigger */}
      <div className="w-full lg:hidden">
        <button
          type="button"
          onClick={() => setDrawerOpen((v) => !v)}
          aria-expanded={drawerOpen}
          className="w-full px-3.5 py-2.5 border flex items-center justify-between text-xs font-mono uppercase tracking-wider cursor-pointer"
          style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)', color: 'var(--text)' }}
        >
          <span>Treaty Index &amp; Document Outline</span>
          {drawerOpen ? (
            <ChevronUp className="w-4 h-4 shrink-0" aria-hidden="true" />
          ) : (
            <ChevronDown className="w-4 h-4 shrink-0" aria-hidden="true" />
          )}
        </button>
      </div>

      {/* Left Sticky Sidebar (250px on desktop, collapsible drawer on mobile) */}
      <aside
        aria-label="Treaty navigation and filter"
        className={`w-full lg:w-[250px] shrink-0 lg:sticky lg:top-[104px] space-y-6 border lg:border-0 p-4 lg:p-0 ${
          drawerOpen ? 'block' : 'hidden lg:block'
        }`}
        style={{
          backgroundColor: drawerOpen ? 'var(--surface)' : 'transparent',
          borderColor: 'var(--border)',
        }}
      >
        {/* Treaty Switcher */}
        <div className="space-y-1.5">
          <label
            htmlFor="treaty-switcher-select"
            className="block text-[10px] font-mono uppercase tracking-widest font-semibold"
            style={{ color: 'var(--text-muted)' }}
          >
            Instrument ({TOTAL_CONVS} Treaties)
          </label>
          <select
            id="treaty-switcher-select"
            value={sel.i}
            onChange={(e) => {
              setSelectedConvIdx(Number(e.target.value));
              setDrawerOpen(false);
            }}
            className="w-full px-2.5 py-2 text-xs border"
            style={{
              backgroundColor: 'var(--surface)',
              borderColor: 'var(--border)',
              color: 'var(--text)',
            }}
          >
            {CATEGORIES.map((cat) => (
              <optgroup key={cat} label={cat}>
                {CONVENTIONS.filter((c) => c.c === cat).map((c) => (
                  <option key={c.i} value={c.i}>
                    [{c.o}] {c.n}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        </div>

        {/* Document Outline / Jump Navigation */}
        <nav aria-label="Document outline" className="space-y-1">
          <div
            className="text-[10px] font-mono uppercase tracking-widest font-semibold pb-2 border-b"
            style={{ color: 'var(--text-muted)', borderColor: 'var(--border)' }}
          >
            Contents
          </div>
          <ul className="space-y-0.5 pt-1">
            {OUTLINE_ITEMS.map((item) => {
              const isActive = activeSection === item.id;
              return (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => jumpToSection(item.id)}
                    className="w-full text-left px-2.5 py-1.5 text-xs transition-colors cursor-pointer block"
                    style={{
                      borderLeft: isActive ? '2px solid var(--text)' : '2px solid transparent',
                      color: isActive ? 'var(--text)' : 'var(--text-muted)',
                      fontWeight: isActive ? 600 : 400,
                      backgroundColor: isActive ? 'var(--surface)' : 'transparent',
                    }}
                  >
                    {item.label}
                  </button>
                </li>
              );
            })}
          </ul>
        </nav>

        {/* Inline State Filter within Treaty */}
        <div className="space-y-1.5 pt-2 border-t" style={{ borderColor: 'var(--border)' }}>
          <label
            htmlFor="treaty-sidebar-state-search"
            className="block text-[10px] font-mono uppercase tracking-widest font-semibold"
            style={{ color: 'var(--text-muted)' }}
          >
            Filter States in Treaty
          </label>
          <div className="relative">
            <Search
              className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
              style={{ color: 'var(--text-muted)' }}
              aria-hidden="true"
            />
            <input
              id="treaty-sidebar-state-search"
              type="search"
              value={entitySearch}
              onChange={(e) => setEntitySearch(e.target.value)}
              placeholder="Search state name..."
              className="w-full pl-8 pr-2.5 py-1.5 text-xs border"
              style={{
                backgroundColor: 'var(--surface)',
                borderColor: 'var(--border)',
                color: 'var(--text)',
              }}
            />
          </div>
          <div className="text-[11px] font-mono tabular-nums" style={{ color: 'var(--text-muted)' }}>
            {matchingEntities.length} of {ENTITIES.length} shown
          </div>
        </div>
      </aside>

      {/* Main Editorial Reading Column */}
      <article className="flex-1 min-w-0 w-full space-y-10">
        {/* Archival Document Header */}
        <header
          id="treaty-overview"
          className="scroll-mt-28 pb-6 border-b space-y-4"
          style={{ borderColor: 'var(--border-strong)' }}
        >
          <div className="flex flex-col xl:flex-row xl:items-start justify-between gap-4">
            <div className="space-y-2.5 min-w-0">
              <div
                className="text-[11px] font-mono uppercase tracking-widest"
                style={{ color: 'var(--text-muted)' }}
              >
                {sel.c}
              </div>
              <h1 className="serif-display text-3xl sm:text-4xl font-bold leading-[1.12] tracking-tight">
                {sel.n}
              </h1>
              <div
                className="text-[11px] sm:text-xs font-mono uppercase tracking-wider leading-relaxed"
                style={{ color: 'var(--text-muted)' }}
              >
                {metadataParts.join(' · ')}
              </div>
            </div>

            {/* Quiet Hairline-Bordered Action Bar */}
            <div className="flex flex-wrap items-center gap-2 shrink-0 pt-1">
              <button
                type="button"
                onClick={() => onViewConvOnMap(sel.i)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-mono uppercase tracking-wider border cursor-pointer hover:opacity-85"
                style={{
                  backgroundColor: 'var(--surface)',
                  borderColor: 'var(--border-strong)',
                  color: 'var(--text)',
                }}
              >
                <Globe className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>View on Atlas Map</span>
              </button>
              <button
                type="button"
                onClick={onOpenCompare}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-mono uppercase tracking-wider border cursor-pointer hover:opacity-85"
                style={{
                  backgroundColor: 'var(--surface)',
                  borderColor: 'var(--border)',
                  color: 'var(--text)',
                }}
              >
                <GitCompareArrows className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>Compare</span>
              </button>
              <button
                type="button"
                onClick={exportConvCSV}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-mono uppercase tracking-wider border cursor-pointer hover:opacity-85"
                style={{
                  backgroundColor: 'var(--surface)',
                  borderColor: 'var(--border)',
                  color: 'var(--text)',
                }}
              >
                <Download className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>Export CSV</span>
              </button>
            </div>
          </div>

          {/* Editorial Overview Prose (max-width: 72ch) */}
          <p
            className="max-w-[72ch] text-sm sm:text-[15px] leading-[1.7] pt-2"
            style={{ color: 'var(--text)' }}
          >
            {meta.summary}
          </p>
        </header>

        {/* Section 2: Ratification Summary */}
        <section id="treaty-summary" className="scroll-mt-28 space-y-4">
          <h2
            className="text-xs font-mono uppercase tracking-widest font-semibold"
            style={{ color: 'var(--text-muted)' }}
          >
            Ratification Summary
          </h2>

          <div
            className="grid grid-cols-1 sm:grid-cols-3 border"
            style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}
          >
            <div className="p-4 sm:p-5">
              <div className="text-[11px] font-mono uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                Contracting Parties
              </div>
              <div className="mt-1.5 flex items-baseline gap-2">
                <span className="serif-display text-3xl font-bold tabular-nums" style={{ color: 'var(--success)' }}>
                  {sel.ratified}
                </span>
                <span className="text-xs font-mono tabular-nums" style={{ color: 'var(--text-muted)' }}>
                  {sel.pct.toFixed(1)}%
                </span>
              </div>
            </div>
            <div
              className="p-4 sm:p-5 border-t sm:border-t-0 sm:border-l"
              style={{ borderColor: 'var(--border)' }}
            >
              <div className="text-[11px] font-mono uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                Formal Denunciations
              </div>
              <div className="mt-1.5 flex items-baseline gap-2">
                <span
                  className="serif-display text-3xl font-bold tabular-nums"
                  style={{ color: sel.denounced > 0 ? 'var(--warning)' : 'var(--text)' }}
                >
                  {sel.denounced}
                </span>
                <span className="text-xs font-mono tabular-nums" style={{ color: 'var(--text-muted)' }}>
                  {((sel.denounced / ENTITIES.length) * 100).toFixed(1)}%
                </span>
              </div>
            </div>
            <div
              className="p-4 sm:p-5 border-t sm:border-t-0 sm:border-l"
              style={{ borderColor: 'var(--border)' }}
            >
              <div className="text-[11px] font-mono uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                Non-Parties
              </div>
              <div className="mt-1.5 flex items-baseline gap-2">
                <span className="serif-display text-3xl font-bold tabular-nums">{sel.notParty}</span>
                <span className="text-xs font-mono tabular-nums" style={{ color: 'var(--text-muted)' }}>
                  {((sel.notParty / ENTITIES.length) * 100).toFixed(1)}%
                </span>
              </div>
            </div>
          </div>

          {/* Sharp Archival Proportion Bar */}
          <div className="space-y-1.5">
            <div
              className="w-full h-2.5 flex overflow-hidden border"
              style={{ backgroundColor: 'var(--surface-muted)', borderColor: 'var(--border)' }}
            >
              <div
                className="h-full"
                style={{ width: `${(sel.ratified / ENTITIES.length) * 100}%`, backgroundColor: 'var(--success)' }}
              />
              <div
                className="h-full"
                style={{ width: `${(sel.denounced / ENTITIES.length) * 100}%`, backgroundColor: 'var(--warning)' }}
              />
            </div>
            <div
              className="flex items-center justify-between text-[11px] font-mono"
              style={{ color: 'var(--text-muted)' }}
            >
              <span>DEPOSITORY RECORD AS OF {meta.asOf.toUpperCase()}</span>
              <span className="tabular-nums">{ENTITIES.length} TRACKED ENTITIES</span>
            </div>
          </div>
        </section>

        {/* Section 3: Tabular Ratification Ledger */}
        <section id="treaty-parties" className="scroll-mt-28 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <h2
              className="text-xs font-mono uppercase tracking-widest font-semibold"
              style={{ color: 'var(--text-muted)' }}
            >
              Parties &amp; Ratification Ledger
            </h2>

            {/* Clean Tab Filters */}
            <div className="w-full sm:w-auto max-w-full">
              <div className="flex max-w-full overflow-x-auto no-scrollbar border" style={{ borderColor: 'var(--border)' }}>
                {[
                  ['ALL', `All (${ENTITIES.length})`],
                  ['x', `Parties (${sel.ratified})`],
                  ['d', `Denounced (${sel.denounced})`],
                  ['.', `Non-Parties (${sel.notParty})`],
                ].map(([val, lbl], i) => {
                  const active = entityStatus === val;
                  return (
                    <button
                      type="button"
                      key={val}
                      onClick={() => setEntityStatus(val)}
                      className="px-2.5 py-1.5 text-[11px] font-mono uppercase tracking-wider whitespace-nowrap cursor-pointer transition-colors"
                      style={{
                        borderLeft: i > 0 ? '1px solid var(--border)' : 'none',
                        ...(active
                          ? { backgroundColor: 'var(--text)', color: 'var(--bg)', fontWeight: 600 }
                          : { backgroundColor: 'var(--surface)', color: 'var(--text-muted)' }),
                      }}
                    >
                      {lbl}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div
            className="border overflow-x-auto"
            style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}
          >
            <table className="w-full text-left border-collapse">
              <caption className="sr-only">Ratification status ledger for {sel.n}</caption>
              <thead>
                <tr
                  className="border-b text-[10px] font-mono uppercase tracking-widest"
                  style={{
                    backgroundColor: 'var(--surface-muted)',
                    borderColor: 'var(--border)',
                    color: 'var(--text-muted)',
                  }}
                >
                  <th scope="col" className="px-4 py-2.5 font-semibold">
                    State / Entity
                  </th>
                  <th scope="col" className="px-3 py-2.5 font-semibold hidden sm:table-cell">
                    Classification
                  </th>
                  <th scope="col" className="px-3 py-2.5 font-semibold">
                    Status
                  </th>
                  <th scope="col" className="px-4 py-2.5 font-semibold text-right">
                    Treaty Coverage
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y" style={{ borderColor: 'var(--border)' }}>
                {matchingEntities.map((e) => {
                  const st = e.s[sel.i];
                  return (
                    <tr
                      key={e.idx}
                      onClick={() => onJumpEntity(e.idx)}
                      className="cursor-pointer transition-colors hover:bg-[var(--surface-muted)]/60"
                      style={{ borderColor: 'var(--border)' }}
                    >
                      <td className="px-4 py-2.5 text-sm font-medium">
                        <button
                          type="button"
                          onClick={(ev) => {
                            ev.stopPropagation();
                            onJumpEntity(e.idx);
                          }}
                          className="text-left hover:underline cursor-pointer"
                        >
                          {e.name}
                        </button>
                      </td>
                      <td
                        className="px-3 py-2.5 text-xs font-mono hidden sm:table-cell"
                        style={{ color: 'var(--text-muted)' }}
                      >
                        {e.typeLabel}
                      </td>
                      <td className="px-3 py-2.5 text-xs font-mono whitespace-nowrap">
                        {st === 'x' ? (
                          <span className="font-semibold" style={{ color: 'var(--success)' }}>
                            ● PARTY
                          </span>
                        ) : st === 'd' ? (
                          <span className="font-semibold" style={{ color: 'var(--warning)' }}>
                            ✕ DENOUNCED
                          </span>
                        ) : (
                          <span style={{ color: 'var(--text-muted)' }}>· NON-PARTY</span>
                        )}
                      </td>
                      <td
                        className="px-4 py-2.5 text-xs font-mono tabular-nums text-right whitespace-nowrap"
                        style={{ color: 'var(--text-muted)' }}
                      >
                        {e.ratified}/{TOTAL_CONVS} ({e.pct.toFixed(0)}%)
                      </td>
                    </tr>
                  );
                })}
                {matchingEntities.length === 0 && (
                  <tr>
                    <td
                      colSpan={4}
                      className="px-4 py-8 text-center text-xs font-mono"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      No states match the current filter.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>

        {/* Section 4: Denunciations */}
        <section id="treaty-denunciations" className="scroll-mt-28 space-y-3 pt-2 border-t" style={{ borderColor: 'var(--border)' }}>
          <h2
            className="text-xs font-mono uppercase tracking-widest font-semibold"
            style={{ color: 'var(--text-muted)' }}
          >
            Denunciations ({sel.denounced})
          </h2>
          {denouncingEntities.length > 0 ? (
            <div className="space-y-3">
              <p className="max-w-[72ch] text-sm leading-[1.7]" style={{ color: 'var(--text-muted)' }}>
                The following {denouncingEntities.length} states have formally denounced this instrument—typically upon
                migrating to a superseding protocol or updated liability regime.
              </p>
              <div className="flex flex-wrap gap-1.5">
                {denouncingEntities.map((e) => (
                  <button
                    type="button"
                    key={e.idx}
                    onClick={() => onJumpEntity(e.idx)}
                    className="px-2.5 py-1 text-xs font-mono border cursor-pointer hover:opacity-80"
                    style={{
                      backgroundColor: 'var(--surface)',
                      borderColor: 'var(--border)',
                      color: 'var(--warning)',
                    }}
                  >
                    {e.name}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <p className="max-w-[72ch] text-sm leading-[1.7]" style={{ color: 'var(--text-muted)' }}>
              No formal denunciations are recorded for this instrument in the depository ledger as of {meta.asOf}.
            </p>
          )}
        </section>

        {/* Section 5: Key Provisions & Official Sources */}
        <section
          id="treaty-provisions"
          className="scroll-mt-28 space-y-4 pt-4 border-t"
          style={{ borderColor: 'var(--border)' }}
        >
          <h2
            className="text-xs font-mono uppercase tracking-widest font-semibold"
            style={{ color: 'var(--text-muted)' }}
          >
            Key Provisions &amp; Official Depository
          </h2>
          <ul className="max-w-[72ch] space-y-2.5 text-sm leading-[1.7] list-disc pl-5" style={{ color: 'var(--text)' }}>
            {meta.provisions.map((item, idx) => (
              <li key={idx}>{item}</li>
            ))}
          </ul>
          <div className="pt-2">
            <a
              href={meta.sourceUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-mono uppercase tracking-wider border hover:opacity-80"
              style={{
                backgroundColor: 'var(--surface)',
                borderColor: 'var(--border)',
                color: 'var(--text)',
              }}
            >
              <span>Official Depository: {meta.sourceLabel}</span>
              <ExternalLink className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            </a>
          </div>
        </section>
      </article>
    </div>
  );
}
