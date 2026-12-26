import React, { useState, useMemo } from 'react';
import { ArrowRight, Download, Globe, Search } from 'lucide-react';
import {
  CATEGORIES,
  CONVENTIONS,
  ENTITIES,
  TOTAL_CONVS,
  downloadCSV,
  getEntityDomainStats,
  getTreatyMetadata,
} from '../utils/maritimeStore';
import { AgencyBadge } from './Badges';

function isModifiedClick(e) {
  return e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0;
}

function StatesHub({ onSelectEntity }) {
  const [query, setQuery] = useState('');

  const grouped = useMemo(() => {
    const q = query.trim().toLowerCase();
    const sorted = [...ENTITIES]
      .filter((e) => {
        if (!q) return true;
        return e.name.toLowerCase().includes(q) || e.typeLabel.toLowerCase().includes(q);
      })
      .sort((a, b) => a.name.localeCompare(b.name));

    const map = new Map();
    for (const e of sorted) {
      const letter = e.name
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .charAt(0)
        .toUpperCase();
      if (!map.has(letter)) map.set(letter, []);
      map.get(letter).push(e);
    }
    return [...map.entries()];
  }, [query]);

  const visibleCount = useMemo(
    () => grouped.reduce((sum, [, list]) => sum + list.length, 0),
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
            Directory · {ENTITIES.length} Jurisdictions
          </div>
          <h1 className="font-display text-3xl sm:text-4xl lg:text-[42px] font-bold leading-[1.12] tracking-tight text-balance">
            All States and entities
          </h1>
          <p className="text-base leading-relaxed max-w-prose" style={{ color: 'var(--text-muted)' }}>
            Maritime treaty participation status across {ENTITIES.length} States, IMO Associate Members, and regional
            organizations.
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
              aria-label="Filter States and entities"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter States and entities..."
              className="w-full min-w-0 border-0 bg-transparent text-sm focus:outline-none py-0.5"
              style={{ color: 'var(--text)' }}
            />
          </div>
          <span
            className="text-xs font-mono tabular-nums shrink-0"
            style={{ color: 'var(--text-muted)' }}
          >
            Showing {visibleCount} of {ENTITIES.length} States and entities
          </span>
        </div>
      </header>

      {grouped.length > 0 ? (
        <div className="space-y-5">
          {grouped.map(([letter, list]) => (
            <section key={letter} className="folio-card overflow-hidden">
              <div
                className="px-4 sm:px-5 py-2.5 border-b flex items-center justify-between gap-2 text-xs font-mono uppercase tracking-wide"
                style={{
                  backgroundColor: 'var(--surface-low)',
                  borderColor: 'var(--border)',
                }}
              >
                <h2 className="font-bold m-0 text-sm" style={{ color: 'var(--text)' }}>
                  {letter}
                </h2>
                <span className="tabular-nums font-bold" style={{ color: 'var(--primary)' }}>
                  {list.length}
                </span>
              </div>
              <ul className="p-3 sm:p-4 m-0 list-none grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-4 gap-y-1">
                {list.map((e) => (
                  <li key={e.idx} className="min-w-0">
                    <a
                      href={`/state/${e.slug}/`}
                      onClick={(ev) => {
                        if (isModifiedClick(ev)) return;
                        ev.preventDefault();
                        onSelectEntity(e.idx);
                      }}
                      className="flex items-baseline justify-between gap-2 px-2 py-1.5 rounded-lg hover:bg-[var(--surface-low)] transition-colors no-underline min-w-0"
                    >
                      <span
                        className="font-headline text-sm font-semibold break-words min-w-0"
                        style={{ color: 'var(--primary)' }}
                      >
                        {e.name}
                      </span>
                      <span
                        className="text-xs font-mono tabular-nums shrink-0"
                        style={{ color: 'var(--text-muted)' }}
                      >
                        ({e.ratified}/{TOTAL_CONVS})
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
          No States or entities match &ldquo;{query.trim()}&rdquo;.
        </div>
      )}
    </div>
  );
}

export default function StatesView({
  selectedEntityIdx,
  setSelectedEntityIdx,
  onCompareState,
  onViewStateOnMap,
  onJumpConvention,
}) {
  if (selectedEntityIdx === null || selectedEntityIdx === undefined || !ENTITIES[selectedEntityIdx]) {
    return <StatesHub onSelectEntity={setSelectedEntityIdx} />;
  }
  return (
    <StateDetail
      selectedEntityIdx={selectedEntityIdx}
      setSelectedEntityIdx={setSelectedEntityIdx}
      onCompareState={onCompareState}
      onViewStateOnMap={onViewStateOnMap}
      onJumpConvention={onJumpConvention}
    />
  );
}

function StateDetail({
  selectedEntityIdx,
  setSelectedEntityIdx,
  onCompareState,
  onViewStateOnMap,
  onJumpConvention,
}) {
  const [convStatusFilter, setConvStatusFilter] = useState('ALL');
  const [convSearch, setConvSearch] = useState('');

  const sel = ENTITIES[selectedEntityIdx];

  const sortedEntitiesAlpha = useMemo(
    () => [...ENTITIES].sort((a, b) => a.name.localeCompare(b.name)),
    []
  );

  const summaryCells = useMemo(() => {
    const unStats = getEntityDomainStats(sel, 'UN Law of the Sea');
    const safetyStats = getEntityDomainStats(sel, 'Safety & Navigation');
    const envStats = getEntityDomainStats(sel, 'Marine Environment');
    return [
      {
        label: 'UN Law of the Sea',
        value: `${unStats.rat}/${unStats.total}`,
        sub: `${Math.round(unStats.pct)}%`,
        accent: 'var(--primary)',
      },
      {
        label: 'IMO Safety & SAR',
        value: `${safetyStats.rat}/${safetyStats.total}`,
        sub: `${Math.round(safetyStats.pct)}%`,
        accent: 'var(--text)',
      },
      {
        label: 'IMO Environment',
        value: `${envStats.rat}/${envStats.total}`,
        sub: `${Math.round(envStats.pct)}%`,
        accent: 'var(--primary)',
      },
      {
        label: 'Denunciations',
        value: String(sel.denounced),
        sub: sel.denounced === 1 ? 'instrument' : 'instruments',
        accent: sel.denounced > 0 ? 'var(--secondary)' : 'var(--text-muted)',
      },
    ];
  }, [sel]);

  const groupedTreaties = useMemo(() => {
    const q = convSearch.trim().toLowerCase();
    return CATEGORIES.map((cat) => {
      const domainAll = CONVENTIONS.filter((c) => c.c === cat);
      const domainRat = domainAll.filter((c) => sel.s[c.i] === 'x').length;
      const items = domainAll.filter((c) => {
        const st = sel.s[c.i];
        if (convStatusFilter !== 'ALL' && st !== convStatusFilter) return false;
        if (
          q &&
          !c.n.toLowerCase().includes(q) &&
          !c.title.toLowerCase().includes(q) &&
          !c.rawName.toLowerCase().includes(q) &&
          !c.c.toLowerCase().includes(q) &&
          c.o.toLowerCase() !== q
        ) {
          return false;
        }
        return true;
      });
      return {
        cat,
        domainRat,
        domainTotal: domainAll.length,
        items,
      };
    }).filter((g) => g.items.length > 0);
  }, [sel, convStatusFilter, convSearch]);

  const totalVisibleTreaties = useMemo(
    () => groupedTreaties.reduce((sum, g) => sum + g.items.length, 0),
    [groupedTreaties]
  );

  function exportStateCSV() {
    const rows = [['Agency', 'Convention', 'Domain', 'Status', 'Global Parties']];
    CONVENTIONS.forEach((c) =>
      rows.push([
        c.o,
        c.n,
        c.c,
        sel.s[c.i] === 'x' ? 'Ratified' : sel.s[c.i] === 'd' ? 'Denounced' : 'Not Party',
        c.ratified,
      ])
    );
    downloadCSV(`Maritime_Treaties_${sel.name.replace(/[^a-z0-9]/gi, '_')}.csv`, rows);
  }

  return (
    <div className="space-y-6">
      {/* Dossier Selector Bar */}
      <div
        className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b"
        style={{ borderColor: 'var(--border)' }}
      >
        <div className="flex flex-col sm:flex-row sm:items-center gap-3 min-w-0 w-full sm:w-auto">
          <label
            htmlFor="state-dossier-switcher"
            className="text-xs font-mono uppercase tracking-wide shrink-0"
            style={{ color: 'var(--text-muted)' }}
          >
            State Dossier ({ENTITIES.length})
          </label>
          <select
            id="state-dossier-switcher"
            value={sel.idx}
            onChange={(e) => setSelectedEntityIdx(Number(e.target.value))}
            className="w-full min-w-0 sm:w-72 px-3 py-1.5 rounded-lg text-sm border"
            style={{
              backgroundColor: 'var(--surface)',
              borderColor: 'var(--border)',
              color: 'var(--text)',
            }}
          >
            {sortedEntitiesAlpha.map((e) => (
              <option key={e.idx} value={e.idx}>
                {e.name} — #{e.rank} ({e.ratified}/{TOTAL_CONVS})
              </option>
            ))}
          </select>
        </div>
        <span
          className="inline-flex items-center px-3 py-1 rounded-full border text-xs font-mono uppercase self-start sm:self-auto"
          style={{
            backgroundColor: 'var(--surface-low)',
            borderColor: 'var(--border)',
            color: 'var(--text-muted)',
          }}
        >
          Classification: {sel.typeLabel}
        </span>
      </div>

      {/* Country Hero Header */}
      <header className="space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div className="space-y-1.5 min-w-0">
            <div
              className="text-xs font-mono uppercase tracking-wide tabular-nums"
              style={{ color: 'var(--secondary)' }}
            >
              Rank #{sel.rank} · {sel.ratified}/{TOTAL_CONVS} Treaties · {sel.pct.toFixed(1)}% Coverage
            </div>
            <h1 className="font-display text-3xl sm:text-4xl lg:text-[48px] font-bold leading-[1.1] tracking-tight">
              {sel.name}
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onCompareState(sel.idx)}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-bold cursor-pointer transition-opacity hover:opacity-90"
              style={{
                backgroundColor: 'var(--secondary)',
                color: 'var(--secondary-fg)',
              }}
            >
              <span>Compare State</span>
              <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => onViewStateOnMap(sel.idx)}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg text-sm font-bold border cursor-pointer transition-colors hover:opacity-85"
              style={{
                backgroundColor: 'var(--surface)',
                borderColor: 'var(--border)',
                color: 'var(--primary)',
              }}
            >
              <Globe className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>View on Atlas Map</span>
            </button>
            <button
              type="button"
              onClick={exportStateCSV}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg text-sm font-bold border cursor-pointer transition-colors hover:opacity-85"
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

        {/* 4-Column Compliance Summary Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {summaryCells.map((cell) => (
            <div key={cell.label} className="folio-card p-5 flex flex-col gap-1">
              <span className="font-mono text-xs uppercase" style={{ color: 'var(--text-muted)' }}>
                {cell.label}
              </span>
              <div className="flex items-baseline gap-2">
                <span
                  className="font-headline text-2xl sm:text-3xl font-bold tabular-nums"
                  style={{ color: cell.accent }}
                >
                  {cell.value}
                </span>
                <span className="font-mono text-xs tabular-nums" style={{ color: 'var(--text-muted)' }}>
                  {cell.sub}
                </span>
              </div>
            </div>
          ))}
        </div>
      </header>

      {/* Scannable Vertical Treaty Ledger with Filter Bar */}
      <section aria-label="State treaty ratification ledger" className="space-y-4">
        <div
          className="sticky top-16 z-20 rounded-2xl border p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
          style={{
            backgroundColor: 'var(--surface-low)',
            borderColor: 'var(--border)',
          }}
        >
          <div className="flex flex-wrap items-center gap-1.5">
            {[
              ['ALL', `All (${TOTAL_CONVS})`],
              ['x', `Ratified (${sel.ratified})`],
              ['.', `Not Ratified (${sel.notParty})`],
              ['d', `Denounced (${sel.denounced})`],
            ].map(([val, lbl]) => {
              const active = convStatusFilter === val;
              return (
                <button
                  type="button"
                  key={val}
                  onClick={() => setConvStatusFilter(val)}
                  className="px-3.5 py-2 rounded-lg text-xs font-bold whitespace-nowrap cursor-pointer transition-colors tabular-nums border"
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

          <div
            className="flex items-center gap-2 sm:w-72 px-3 py-1.5 rounded-lg border"
            style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}
          >
            <Search
              className="w-4 h-4 shrink-0"
              style={{ color: 'var(--text-muted)' }}
              aria-hidden="true"
            />
            <input
              type="search"
              aria-label="Filter treaties by keyword"
              value={convSearch}
              onChange={(e) => setConvSearch(e.target.value)}
              placeholder="Filter treaties by keyword..."
              className="w-full border-0 bg-transparent text-sm focus:outline-none py-0.5"
              style={{ color: 'var(--text)' }}
            />
          </div>
        </div>

        {groupedTreaties.length > 0 ? (
          <div className="space-y-5">
            {groupedTreaties.map((group) => (
              <div key={group.cat} className="folio-card overflow-hidden">
                {/* Domain Section Header */}
                <div
                  className="px-5 py-3 border-b flex items-center justify-between gap-2 text-xs font-mono uppercase tracking-wide"
                  style={{
                    backgroundColor: 'var(--surface-low)',
                    borderColor: 'var(--border)',
                  }}
                >
                  <span className="font-bold" style={{ color: 'var(--text)' }}>
                    {group.cat}
                  </span>
                  <span className="tabular-nums font-bold" style={{ color: 'var(--primary)' }}>
                    {group.domainRat}/{group.domainTotal} Ratified
                  </span>
                </div>

                {/* Treaty Rows */}
                <div className="divide-y" style={{ borderColor: 'var(--border)' }}>
                  {group.items.map((c) => {
                    const st = sel.s[c.i];
                    const meta = getTreatyMetadata(c);
                    const dateStamp = meta.inForce
                      ? `In force ${meta.inForce}`
                      : meta.adopted
                        ? meta.adopted
                        : `${c.ratified} ${c.ratified === 1 ? 'party' : 'parties'}`;
                    return (
                      <a
                        key={c.i}
                        href={`/treaty/${c.slug}/`}
                        onClick={(ev) => {
                          if (ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.altKey || ev.button !== 0) return;
                          ev.preventDefault();
                          onJumpConvention(c.i);
                        }}
                        className="w-full text-left px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-4 transition-colors cursor-pointer hover:bg-[var(--surface-low)] no-underline text-inherit"
                        style={{ borderColor: 'color-mix(in oklab, var(--border) 60%, transparent)' }}
                      >
                        <div className="flex items-center gap-3 min-w-0 flex-1">
                          <AgencyBadge org={c.o} />
                          <span className="font-headline text-sm sm:text-base font-semibold truncate">
                            {c.n}
                          </span>
                        </div>

                        <div className="flex items-center justify-between sm:justify-end gap-4 sm:gap-6 shrink-0 pl-10 sm:pl-0">
                          <span className="text-xs font-mono whitespace-nowrap">
                            {st === 'x' ? (
                              <span
                                className="inline-flex items-center gap-1.5 font-bold"
                                style={{ color: 'var(--primary)' }}
                              >
                                <span
                                  className="w-2 h-2 rounded-full"
                                  style={{ backgroundColor: 'var(--primary)' }}
                                  aria-hidden="true"
                                />
                                Active Party
                              </span>
                            ) : st === 'd' ? (
                              <span
                                className="inline-flex items-center gap-1.5 font-bold"
                                style={{ color: 'var(--secondary)' }}
                              >
                                <span
                                  className="w-2 h-2 rounded-full"
                                  style={{ backgroundColor: 'var(--secondary)' }}
                                  aria-hidden="true"
                                />
                                Denounced
                              </span>
                            ) : (
                              <span style={{ color: 'var(--text-muted)' }}>— Not Party</span>
                            )}
                          </span>
                          <span
                            className="text-xs font-mono tabular-nums whitespace-nowrap text-right min-w-[130px]"
                            style={{ color: 'var(--text-muted)' }}
                          >
                            {dateStamp}
                          </span>
                        </div>
                      </a>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div
            className="folio-card p-10 text-center text-sm font-mono"
            style={{ color: 'var(--text-muted)' }}
          >
            No treaties match this filter ({totalVisibleTreaties} shown).
          </div>
        )}
      </section>
    </div>
  );
}
