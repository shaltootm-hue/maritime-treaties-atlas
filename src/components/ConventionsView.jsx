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
  PARTY_ELIGIBLE_COUNT,
  TOTAL_CONVS,
  downloadCSV,
  getTreatyMetadata,
} from '../utils/maritimeStore';

import { AgencyBadge } from './Badges';

const OUTLINE_ITEMS = [
  { id: 'treaty-overview', label: 'Overview & Metadata' },
  { id: 'treaty-summary', label: 'Ratification Summary' },
  { id: 'treaty-parties', label: 'Parties & Ledger' },
  { id: 'treaty-denunciations', label: 'Denunciations' },
  { id: 'treaty-provisions', label: 'Key Provisions & Sources' },
];

function isModifiedClick(e) {
  return e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0;
}

function TreatiesHub({ onSelectTreaty }) {
  const [query, setQuery] = useState('');

  const grouped = useMemo(() => {
    const q = query.trim().toLowerCase();
    return CATEGORIES.map((cat) => {
      const items = CONVENTIONS.filter((c) => {
        if (c.c !== cat) return false;
        if (!q) return true;
        return (
          c.short.toLowerCase().includes(q) ||
          c.title.toLowerCase().includes(q) ||
          c.rawName.toLowerCase().includes(q) ||
          c.c.toLowerCase().includes(q) ||
          c.o.toLowerCase() === q
        );
      });
      return { cat, items };
    }).filter((g) => g.items.length > 0);
  }, [query]);

  const visibleCount = useMemo(
    () => grouped.reduce((sum, g) => sum + g.items.length, 0),
    [grouped]
  );

  return (
    <div className="space-y-6 min-w-0">
      <header className="pb-6 border-b space-y-4" style={{ borderColor: 'var(--border)' }}>
        <div className="space-y-2 min-w-0">
          <div
            className="text-xs font-mono uppercase tracking-wide"
            style={{ color: 'var(--secondary)' }}
          >
            Treaty Index · {TOTAL_CONVS} Instruments
          </div>
          <h1 className="font-display text-3xl sm:text-4xl lg:text-[42px] font-bold leading-[1.12] tracking-tight text-balance">
            All {TOTAL_CONVS} maritime treaties
          </h1>
          <p className="text-base leading-relaxed max-w-prose" style={{ color: 'var(--text-muted)' }}>
            {CONVENTIONS.filter((c) => c.o === 'IMO').length} IMO conventions, protocols, and amendments plus{' '}
            {CONVENTIONS.filter((c) => c.o === 'UN').length} UN Law of the Sea instruments.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
          <div
            className="flex items-center gap-2 w-full sm:max-w-md px-3 py-2 rounded-lg border"
            style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}
          >
            <Search
              className="w-4 h-4 shrink-0"
              style={{ color: 'var(--text-muted)' }}
              aria-hidden="true"
            />
            <input
              type="search"
              aria-label="Filter treaties"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter treaties by name, title, or IMO/UN..."
              className="w-full min-w-0 border-0 bg-transparent text-sm focus:outline-none py-0.5"
              style={{ color: 'var(--text)' }}
            />
          </div>
          <span
            className="text-xs font-mono tabular-nums shrink-0"
            style={{ color: 'var(--text-muted)' }}
          >
            Showing {visibleCount} of {TOTAL_CONVS} treaties
          </span>
        </div>
      </header>

      {grouped.length > 0 ? (
        <div className="space-y-6">
          {grouped.map((group) => (
            <section key={group.cat} className="folio-card overflow-hidden">
              <div
                className="px-4 sm:px-5 py-3 border-b flex items-center justify-between gap-2 text-xs font-mono uppercase tracking-wide"
                style={{
                  backgroundColor: 'var(--surface-low)',
                  borderColor: 'var(--border)',
                }}
              >
                <h2 className="font-bold m-0 text-xs break-words min-w-0" style={{ color: 'var(--text)' }}>
                  {group.cat}
                </h2>
                <span className="tabular-nums font-bold shrink-0" style={{ color: 'var(--primary)' }}>
                  {group.items.length}
                </span>
              </div>
              <ul className="divide-y m-0 p-0 list-none" style={{ borderColor: 'var(--border)' }}>
                {group.items.map((c) => (
                  <li key={c.i} style={{ borderColor: 'color-mix(in oklab, var(--border) 60%, transparent)' }}>
                    <a
                      href={`/treaty/${c.slug}/`}
                      onClick={(ev) => {
                        if (isModifiedClick(ev)) return;
                        ev.preventDefault();
                        onSelectTreaty(c.i);
                      }}
                      className="px-4 sm:px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 sm:gap-4 transition-colors hover:bg-[var(--surface-low)] no-underline text-inherit min-w-0"
                    >
                      <span className="flex items-center gap-2.5 min-w-0 flex-1">
                        <AgencyBadge org={c.o} />
                        <span className="font-headline text-sm sm:text-base font-semibold break-words min-w-0" style={{ color: 'var(--primary)' }}>
                          {c.short}
                        </span>
                      </span>
                      <span
                        className="text-xs font-mono tabular-nums pl-9 sm:pl-0 shrink-0"
                        style={{ color: 'var(--text-muted)' }}
                      >
                        {c.ratified} {c.ratified === 1 ? 'party' : 'parties'}
                        {c.denounced > 0 ? ` · ${c.denounced} denounced` : ''}
                      </span>
                    </a>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      ) : (
        <div
          className="folio-card p-8 text-center text-sm font-mono"
          style={{ color: 'var(--text-muted)' }}
        >
          No treaties match &ldquo;{query.trim()}&rdquo;.
        </div>
      )}
    </div>
  );
}

export default function ConventionsView({
  selectedConvIdx,
  setSelectedConvIdx,
  onViewConvOnMap,
  onOpenCompare,
  onJumpEntity,
}) {
  if (selectedConvIdx === null || selectedConvIdx === undefined || !CONVENTIONS[selectedConvIdx]) {
    return <TreatiesHub onSelectTreaty={setSelectedConvIdx} />;
  }
  return (
    <TreatyDetail
      selectedConvIdx={selectedConvIdx}
      setSelectedConvIdx={setSelectedConvIdx}
      onViewConvOnMap={onViewConvOnMap}
      onOpenCompare={onOpenCompare}
      onJumpEntity={onJumpEntity}
    />
  );
}

function TreatyDetail({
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

  const sel = CONVENTIONS[selectedConvIdx];
  const meta = useMemo(() => getTreatyMetadata(sel), [sel]);

  const assocApplied = useMemo(
    () => ENTITIES.filter((e) => e.type === 'A' && e.s[sel.i] === 'x'),
    [sel]
  );

  const denouncingEntities = useMemo(
    () =>
      ENTITIES.filter((e) => e.type !== 'A' && e.s[sel.i] === 'd').sort((a, b) =>
        a.name.localeCompare(b.name)
      ),
    [sel]
  );

  const matchingEntities = useMemo(() => {
    const q = entitySearch.trim().toLowerCase();
    return ENTITIES.filter((e) => {
      if (e.type === 'A') return false;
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
    meta.adopted ? (meta.adopted.startsWith('ADOPTED') ? meta.adopted : `Adopted ${meta.adopted}`) : null,
    meta.inForce ? `In Force ${meta.inForce}` : null,
    `${sel.ratified} ${sel.ratified === 1 ? 'Party' : 'Parties'}`,
  ].filter(Boolean);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
      {/* Mobile Collapsible Drawer Trigger */}
      <div className="lg:hidden">
        <button
          type="button"
          onClick={() => setDrawerOpen((v) => !v)}
          aria-expanded={drawerOpen}
          className="w-full px-4 py-3 rounded-xl border flex items-center justify-between text-xs font-mono uppercase tracking-wider cursor-pointer"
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

      {/* Left 3 Columns: Instrument Selector & Contents Rail */}
      <aside
        aria-label="Treaty navigation and filter"
        className={`lg:col-span-3 lg:sticky lg:top-20 folio-card p-4 space-y-5 ${
          drawerOpen ? 'block' : 'hidden lg:block'
        }`}
      >
        {/* Treaty Switcher */}
        <div className="space-y-1.5">
          <label
            htmlFor="treaty-switcher-select"
            className="block text-xs font-mono uppercase tracking-wide"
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
            className="w-full px-3 py-2 rounded-lg text-sm border"
            style={{
              backgroundColor: 'var(--bg)',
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
        <nav aria-label="Document outline" className="space-y-1.5">
          <div
            className="text-xs font-mono uppercase tracking-wide"
            style={{ color: 'var(--text-muted)' }}
          >
            Contents
          </div>
          <ul className="space-y-1">
            {OUTLINE_ITEMS.map((item) => {
              const isActive = activeSection === item.id;
              return (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => jumpToSection(item.id)}
                    className="w-full text-left px-3 py-2 rounded-lg text-sm transition-colors cursor-pointer block"
                    style={{
                      borderLeft: isActive ? '2px solid var(--primary)' : '2px solid transparent',
                      color: isActive ? 'var(--primary)' : 'var(--text-muted)',
                      fontWeight: isActive ? 700 : 400,
                      backgroundColor: isActive ? 'var(--surface-low)' : 'transparent',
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
        <div className="space-y-2 pt-3 border-t" style={{ borderColor: 'var(--border)' }}>
          <label
            htmlFor="treaty-sidebar-state-search"
            className="block text-xs font-mono uppercase tracking-wide"
            style={{ color: 'var(--text-muted)' }}
          >
            Filter States in Treaty
          </label>
          <div
            className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg border"
            style={{ backgroundColor: 'var(--bg)', borderColor: 'var(--border)' }}
          >
            <Search
              className="w-4 h-4 shrink-0"
              style={{ color: 'var(--text-muted)' }}
              aria-hidden="true"
            />
            <input
              id="treaty-sidebar-state-search"
              type="search"
              value={entitySearch}
              onChange={(e) => setEntitySearch(e.target.value)}
              placeholder="Search state name..."
              className="w-full border-0 bg-transparent text-sm focus:outline-none py-0.5"
              style={{ color: 'var(--text)' }}
            />
          </div>
          <div className="text-xs font-mono tabular-nums" style={{ color: 'var(--text-muted)' }}>
            {matchingEntities.length} of {PARTY_ELIGIBLE_COUNT} shown
          </div>
        </div>
      </aside>

      {/* Right 9 Columns: Treaty Dossier Content */}
      <article className="lg:col-span-9 min-w-0 w-full space-y-8">
        {/* Treaty Header */}
        <header
          id="treaty-overview"
          className="scroll-mt-24 pb-6 border-b space-y-4"
          style={{ borderColor: 'var(--border)' }}
        >
          <div className="flex flex-col xl:flex-row xl:items-start justify-between gap-4">
            <div className="space-y-2 min-w-0">
              <div
                className="text-xs font-mono uppercase tracking-wide"
                style={{ color: 'var(--secondary)' }}
              >
                {sel.c}
              </div>
              <h1 className="font-display text-3xl sm:text-4xl lg:text-[42px] font-bold leading-[1.12] tracking-tight text-balance">
                {sel.short}
              </h1>
              <p className="text-sm sm:text-base leading-snug max-w-prose" style={{ color: 'var(--text-muted)' }}>
                {sel.title}
              </p>
              <div
                className="text-xs font-mono uppercase tracking-wide leading-relaxed tabular-nums"
                style={{ color: 'var(--text-muted)' }}
              >
                {metadataParts.join(' · ')}
              </div>
            </div>

            {/* Action Bar */}
            <div className="flex flex-wrap items-center gap-2 shrink-0 pt-1">
              <button
                type="button"
                onClick={() => onViewConvOnMap(sel.i)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-sm font-bold border cursor-pointer transition-colors hover:opacity-85"
                style={{
                  backgroundColor: 'var(--surface)',
                  borderColor: 'var(--border)',
                  color: 'var(--primary)',
                }}
              >
                <Globe className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>View on Atlas</span>
              </button>
              <button
                type="button"
                onClick={onOpenCompare}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-sm font-bold border cursor-pointer transition-colors hover:opacity-85"
                style={{
                  backgroundColor: 'var(--surface)',
                  borderColor: 'var(--border)',
                  color: 'var(--primary)',
                }}
              >
                <GitCompareArrows className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Compare</span>
              </button>
              <button
                type="button"
                onClick={exportConvCSV}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-sm font-bold border cursor-pointer transition-colors hover:opacity-85"
                style={{
                  backgroundColor: 'var(--surface)',
                  borderColor: 'var(--border)',
                  color: 'var(--primary)',
                }}
              >
                <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Export CSV</span>
              </button>
            </div>
          </div>

          <p
            className="max-w-prose text-base sm:text-lg leading-relaxed pt-1"
            style={{ color: 'var(--text-muted)' }}
          >
            {meta.summary}
          </p>
        </header>

        {/* Section 2: Ratification Summary */}
        <section id="treaty-summary" className="scroll-mt-24 space-y-4">
          <h2
            className="text-xs font-mono uppercase tracking-wide"
            style={{ color: 'var(--text-muted)' }}
          >
            Ratification Summary
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="folio-card p-5 flex flex-col gap-1">
              <div className="text-xs font-mono uppercase" style={{ color: 'var(--text-muted)' }}>
                Contracting Parties
              </div>
              <div className="flex items-baseline gap-2">
                <span className="font-headline text-3xl font-bold tabular-nums" style={{ color: 'var(--primary)' }}>
                  {sel.ratified}
                </span>
                <span className="text-xs font-mono tabular-nums" style={{ color: 'var(--primary)' }}>
                  {sel.pct.toFixed(1)}%
                </span>
              </div>
            </div>
            <div className="folio-card p-5 flex flex-col gap-1">
              <div className="text-xs font-mono uppercase" style={{ color: 'var(--text-muted)' }}>
                Formal Denunciations
              </div>
              <div className="flex items-baseline gap-2">
                <span
                  className="font-headline text-3xl font-bold tabular-nums"
                  style={{ color: sel.denounced > 0 ? 'var(--secondary)' : 'var(--text)' }}
                >
                  {sel.denounced}
                </span>
                <span className="text-xs font-mono tabular-nums" style={{ color: 'var(--text-muted)' }}>
                  {((sel.denounced / PARTY_ELIGIBLE_COUNT) * 100).toFixed(1)}%
                </span>
              </div>
            </div>
            <div className="folio-card p-5 flex flex-col gap-1">
              <div className="text-xs font-mono uppercase" style={{ color: 'var(--text-muted)' }}>
                Non-Parties
              </div>
              <div className="flex items-baseline gap-2">
                <span className="font-headline text-3xl font-bold tabular-nums">{sel.notParty}</span>
                <span className="text-xs font-mono tabular-nums" style={{ color: 'var(--text-muted)' }}>
                  {((sel.notParty / PARTY_ELIGIBLE_COUNT) * 100).toFixed(1)}%
                </span>
              </div>
            </div>
          </div>

          {assocApplied.length > 0 && (
            <p className="text-sm leading-relaxed" style={{ color: 'var(--text-muted)' }}>
              <strong style={{ color: 'var(--text)' }}>Also applies to:</strong>{' '}
              {assocApplied.map((e, idx) => (
                <React.Fragment key={e.idx}>
                  {idx > 0 && '; '}
                  <a
                    href={`/state/${e.slug}/`}
                    onClick={(ev) => {
                      if (ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.altKey || ev.button !== 0) return;
                      ev.preventDefault();
                      onJumpEntity(e.idx);
                    }}
                    className="underline underline-offset-4 hover:opacity-80"
                    style={{ color: 'var(--primary)' }}
                  >
                    {e.name}
                  </a>
                </React.Fragment>
              ))}{' '}
              (IMO Associate {assocApplied.length === 1 ? 'Member' : 'Members'}).
            </p>
          )}

          {/* Proportion Bar */}
          <div className="space-y-1.5">
            <div
              className="w-full h-2.5 rounded-full flex overflow-hidden"
              style={{ backgroundColor: 'var(--surface-high)' }}
            >
              <div
                className="h-full"
                style={{ width: `${(sel.ratified / PARTY_ELIGIBLE_COUNT) * 100}%`, backgroundColor: 'var(--primary-container)' }}
              />
              <div
                className="h-full"
                style={{ width: `${(sel.denounced / PARTY_ELIGIBLE_COUNT) * 100}%`, backgroundColor: 'var(--accent)' }}
              />
            </div>
            <div
              className="flex items-center justify-between text-xs font-mono"
              style={{ color: 'var(--text-muted)' }}
            >
              <span>DEPOSITORY RECORD AS OF {meta.asOf.toUpperCase()}</span>
              <span className="tabular-nums">{PARTY_ELIGIBLE_COUNT} STATES &amp; REGIONAL ORGS</span>
            </div>
          </div>

          <p className="text-sm leading-relaxed" style={{ color: 'var(--text-muted)' }}>
            This page lists parties (States and organizations bound by the treaty). Signature alone does not make a
            State a party, so signatories are not counted.
          </p>
        </section>

        {/* Section 3: Parties & Ratification Ledger */}
        <section id="treaty-parties" className="scroll-mt-24 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <h2
              className="text-xs font-mono uppercase tracking-wide"
              style={{ color: 'var(--text-muted)' }}
            >
              Parties &amp; Ratification Ledger
            </h2>

            <div className="flex flex-wrap items-center gap-1.5">
              {[
                ['ALL', `All (${PARTY_ELIGIBLE_COUNT})`],
                ['x', `Parties (${sel.ratified})`],
                ['d', `Denounced (${sel.denounced})`],
                ['.', `Non-Parties (${sel.notParty})`],
              ].map(([val, lbl]) => {
                const active = entityStatus === val;
                return (
                  <button
                    type="button"
                    key={val}
                    onClick={() => setEntityStatus(val)}
                    className="px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap cursor-pointer transition-colors tabular-nums border"
                    style={
                      active
                        ? {
                            backgroundColor: 'var(--primary)',
                            color: 'var(--primary-fg)',
                            borderColor: 'var(--primary)',
                          }
                        : {
                            backgroundColor: 'var(--surface)',
                            color: 'var(--text-muted)',
                            borderColor: 'var(--border)',
                          }
                    }
                  >
                    {lbl}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="folio-card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <caption className="sr-only">Ratification status ledger for {sel.n}</caption>
                <thead>
                  <tr
                    className="border-b text-xs font-mono uppercase tracking-wide"
                    style={{
                      backgroundColor: 'var(--surface-low)',
                      borderColor: 'var(--border)',
                      color: 'var(--text-muted)',
                    }}
                  >
                    <th scope="col" className="px-5 py-3 font-bold">
                      State / Entity
                    </th>
                    <th scope="col" className="px-3 py-3 font-bold hidden sm:table-cell">
                      Classification
                    </th>
                    <th scope="col" className="px-3 py-3 font-bold">
                      Status
                    </th>
                    <th scope="col" className="px-5 py-3 font-bold text-right">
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
                        className="cursor-pointer transition-colors hover:bg-[var(--surface-low)]"
                        style={{ borderColor: 'color-mix(in oklab, var(--border) 60%, transparent)' }}
                      >
                        <td className="px-5 py-3 font-headline text-sm sm:text-base font-semibold">
                          <a
                            href={`/state/${e.slug}/`}
                            onClick={(ev) => {
                              ev.stopPropagation();
                              if (ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.altKey || ev.button !== 0) return;
                              ev.preventDefault();
                              onJumpEntity(e.idx);
                            }}
                            className="text-left hover:underline cursor-pointer text-inherit no-underline"
                          >
                            {e.name}
                          </a>
                        </td>
                        <td
                          className="px-3 py-3 text-xs font-mono hidden sm:table-cell"
                          style={{ color: 'var(--text-muted)' }}
                        >
                          {e.typeLabel}
                        </td>
                        <td className="px-3 py-3 text-xs font-mono whitespace-nowrap">
                          {st === 'x' ? (
                            <span className="inline-flex items-center gap-1.5 font-bold" style={{ color: 'var(--primary)' }}>
                              <span className="w-2 h-2 rounded-full" style={{ backgroundColor: 'var(--primary)' }} aria-hidden="true" />
                              Party
                            </span>
                          ) : st === 'd' ? (
                            <span className="inline-flex items-center gap-1.5 font-bold" style={{ color: 'var(--secondary)' }}>
                              <span className="w-2 h-2 rounded-full" style={{ backgroundColor: 'var(--secondary)' }} aria-hidden="true" />
                              Denounced
                            </span>
                          ) : (
                            <span style={{ color: 'var(--text-muted)' }}>— Non-Party</span>
                          )}
                        </td>
                        <td
                          className="px-5 py-3 text-xs font-mono tabular-nums text-right whitespace-nowrap"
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
                        className="px-5 py-8 text-center text-sm font-mono"
                        style={{ color: 'var(--text-muted)' }}
                      >
                        No states match the current filter.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        {/* Section 4: Denunciations */}
        <section
          id="treaty-denunciations"
          className="scroll-mt-24 space-y-3 pt-4 border-t"
          style={{ borderColor: 'var(--border)' }}
        >
          <h2
            className="text-xs font-mono uppercase tracking-wide"
            style={{ color: 'var(--text-muted)' }}
          >
            Denunciations ({sel.denounced})
          </h2>
          {denouncingEntities.length > 0 ? (
            <div className="space-y-3">
              <p className="max-w-prose text-sm sm:text-base leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                The following {denouncingEntities.length} states have formally denounced this instrument—typically upon
                migrating to a superseding protocol or updated liability regime.
              </p>
              <div className="flex flex-wrap gap-2">
                {denouncingEntities.map((e) => (
                  <a
                    key={e.idx}
                    href={`/state/${e.slug}/`}
                    onClick={(ev) => {
                      if (ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.altKey || ev.button !== 0) return;
                      ev.preventDefault();
                      onJumpEntity(e.idx);
                    }}
                    className="px-3 py-1.5 rounded-lg text-xs font-mono border cursor-pointer transition-colors hover:opacity-80 no-underline"
                    style={{
                      backgroundColor: 'var(--accent-soft)',
                      borderColor: 'color-mix(in oklab, var(--accent) 35%, transparent)',
                      color: 'var(--on-secondary-container)',
                    }}
                  >
                    {e.name}
                  </a>
                ))}
              </div>
            </div>
          ) : (
            <p className="max-w-prose text-sm sm:text-base leading-relaxed" style={{ color: 'var(--text-muted)' }}>
              No formal denunciations are recorded for this instrument in the depository ledger as of {meta.asOf}.
            </p>
          )}
        </section>

        {/* Section 5: Key Provisions & Official Sources */}
        <section
          id="treaty-provisions"
          className="scroll-mt-24 space-y-4 pt-4 border-t"
          style={{ borderColor: 'var(--border)' }}
        >
          <h2
            className="text-xs font-mono uppercase tracking-wide"
            style={{ color: 'var(--text-muted)' }}
          >
            Key Provisions &amp; Official Depository
          </h2>
          <ul className="max-w-prose space-y-2.5 text-sm sm:text-base leading-relaxed list-disc pl-5" style={{ color: 'var(--text)' }}>
            {meta.provisions.map((item, idx) => (
              <li key={idx}>{item}</li>
            ))}
          </ul>
          <div className="pt-1">
            <a
              href={meta.sourceUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-bold border transition-colors hover:opacity-85"
              style={{
                backgroundColor: 'var(--surface)',
                borderColor: 'var(--border)',
                color: 'var(--primary)',
              }}
            >
              <span>Official Depository: {meta.sourceLabel}</span>
              <ExternalLink className="w-4 h-4 shrink-0" aria-hidden="true" />
            </a>
          </div>
        </section>
      </article>
    </div>
  );
}
