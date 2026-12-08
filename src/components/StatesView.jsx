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

export default function StatesView({
  selectedEntityIdx,
  setSelectedEntityIdx,
  onCompareState,
  onViewStateOnMap,
  onJumpConvention,
}) {
  const [convStatusFilter, setConvStatusFilter] = useState('ALL');
  const [convSearch, setConvSearch] = useState('');

  const sel = ENTITIES[selectedEntityIdx] || ENTITIES[0];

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
        accent: 'var(--success)',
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
        accent: 'var(--text)',
      },
      {
        label: 'Denunciations',
        value: String(sel.denounced),
        sub: sel.denounced === 1 ? 'instrument' : 'instruments',
        accent: sel.denounced > 0 ? 'var(--warning)' : 'var(--text-muted)',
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
        if (q && !c.n.toLowerCase().includes(q) && !c.c.toLowerCase().includes(q) && c.o.toLowerCase() !== q) {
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
    <div className="max-w-5xl mx-auto space-y-8 py-2">
      {/* Slim State Switcher Strip */}
      <div
        className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b"
        style={{ borderColor: 'var(--border)' }}
      >
        <div className="flex flex-col sm:flex-row sm:items-center gap-2 min-w-0 w-full sm:w-auto">
          <label
            htmlFor="state-dossier-switcher"
            className="text-[10px] font-mono uppercase tracking-widest font-semibold shrink-0"
            style={{ color: 'var(--text-muted)' }}
          >
            State Dossier ({ENTITIES.length})
          </label>
          <select
            id="state-dossier-switcher"
            value={sel.idx}
            onChange={(e) => setSelectedEntityIdx(Number(e.target.value))}
            className="w-full min-w-0 sm:w-64 px-2.5 py-1.5 text-xs border"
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
        <div className="text-[11px] font-mono uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
          CLASSIFICATION: {sel.typeLabel}
        </div>
      </div>

      {/* Editorial Dossier Header */}
      <header className="space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div className="space-y-2 min-w-0">
            <div
              className="text-xs font-mono uppercase tracking-widest font-semibold tabular-nums"
              style={{ color: 'var(--primary)' }}
            >
              RANK #{sel.rank} · {sel.ratified}/{TOTAL_CONVS} TREATIES · {sel.pct.toFixed(1)}%
            </div>
            <h1 className="serif-display text-3xl sm:text-4xl lg:text-[42px] font-bold leading-[1.08] tracking-tight">
              {sel.name}
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onCompareState(sel.idx)}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-mono font-semibold uppercase tracking-wider cursor-pointer transition-opacity hover:opacity-90"
              style={{
                backgroundColor: 'var(--primary)',
                color: 'var(--primary-fg)',
              }}
            >
              <span>Compare State</span>
              <ArrowRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => onViewStateOnMap(sel.idx)}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-mono uppercase tracking-wider border cursor-pointer hover:opacity-85"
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
              onClick={exportStateCSV}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-mono uppercase tracking-wider border cursor-pointer hover:opacity-85"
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

        {/* 4-Cell Horizontal Summary Strip Separated by 1px Vertical Hairlines */}
        <div
          className="grid grid-cols-2 lg:grid-cols-4 border"
          style={{
            backgroundColor: 'var(--surface)',
            borderColor: 'var(--border)',
            borderTop: '2px solid var(--border-strong)',
          }}
        >
          {summaryCells.map((cell, i) => (
            <div
              key={cell.label}
              className={`p-4 sm:p-5 ${i >= 2 ? 'border-t lg:border-t-0' : ''} ${
                i % 2 === 1 ? 'border-l' : i > 0 ? 'lg:border-l' : ''
              }`}
              style={{ borderColor: 'var(--border)' }}
            >
              <div
                className="text-[10px] sm:text-[11px] font-mono uppercase tracking-wider"
                style={{ color: 'var(--text-muted)' }}
              >
                {cell.label}
              </div>
              <div className="mt-1.5 flex items-baseline gap-2">
                <span
                  className="serif-display text-2xl sm:text-3xl font-bold tabular-nums"
                  style={{ color: cell.accent }}
                >
                  {cell.value}
                </span>
                <span className="text-xs font-mono tabular-nums" style={{ color: 'var(--text-muted)' }}>
                  {cell.sub}
                </span>
              </div>
            </div>
          ))}
        </div>
      </header>

      {/* Scannable Vertical Treaty Ledger with Sticky Filter Bar */}
      <section aria-label="State treaty ratification ledger" className="space-y-4">
        <div
          className="sticky top-[78px] z-20 border px-3 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
          style={{
            backgroundColor: 'var(--bg)',
            borderColor: 'var(--border)',
          }}
        >
          <div className="flex max-w-full overflow-x-auto no-scrollbar border" style={{ borderColor: 'var(--border)' }}>
            {[
              ['ALL', `All (${TOTAL_CONVS})`],
              ['x', `Ratified (${sel.ratified})`],
              ['.', `Not Ratified (${sel.notParty})`],
              ['d', `Denounced (${sel.denounced})`],
            ].map(([val, lbl], i) => {
              const active = convStatusFilter === val;
              return (
                <button
                  type="button"
                  key={val}
                  onClick={() => setConvStatusFilter(val)}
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

          <div className="relative sm:w-64">
            <Search
              className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
              style={{ color: 'var(--text-muted)' }}
              aria-hidden="true"
            />
            <input
              type="search"
              aria-label="Filter treaties by keyword"
              value={convSearch}
              onChange={(e) => setConvSearch(e.target.value)}
              placeholder="Filter treaties by keyword..."
              className="w-full pl-8 pr-3 py-1.5 text-xs border"
              style={{
                backgroundColor: 'var(--surface)',
                borderColor: 'var(--border)',
                color: 'var(--text)',
              }}
            />
          </div>
        </div>

        {groupedTreaties.length > 0 ? (
          <div className="space-y-6">
            {groupedTreaties.map((group) => (
              <div
                key={group.cat}
                className="border"
                style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}
              >
                {/* Quiet Uppercase Monospace Domain Section Header */}
                <div
                  className="px-4 py-2.5 border-b flex items-center justify-between gap-2 text-[11px] font-mono uppercase tracking-widest"
                  style={{
                    backgroundColor: 'var(--surface-muted)',
                    borderColor: 'var(--border)',
                    color: 'var(--text-muted)',
                  }}
                >
                  <span className="font-semibold">{group.cat}</span>
                  <span className="tabular-nums">
                    {group.domainRat}/{group.domainTotal} RATIFIED
                  </span>
                </div>

                {/* Archival Treaty Rows */}
                <div className="divide-y" style={{ borderColor: 'var(--border)' }}>
                  {group.items.map((c) => {
                    const st = sel.s[c.i];
                    const meta = getTreatyMetadata(c);
                    const dateStamp = meta.inForce
                      ? `IN FORCE ${meta.inForce}`
                      : meta.adopted
                        ? meta.adopted
                        : `${c.ratified} PARTIES`;
                    return (
                      <button
                        type="button"
                        key={c.i}
                        onClick={() => onJumpConvention(c.i)}
                        className="w-full text-left px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-4 transition-colors cursor-pointer hover:bg-[var(--surface-muted)]/60"
                        style={{ borderColor: 'var(--border)' }}
                      >
                        <div className="flex items-baseline gap-2.5 min-w-0 flex-1">
                          <span
                            className="text-[10px] font-mono uppercase tracking-wider px-1.5 py-0.5 border shrink-0"
                            style={{
                              borderColor: 'var(--border)',
                              color: c.o === 'UN' ? 'var(--un-accent)' : 'var(--text-muted)',
                              backgroundColor: 'var(--bg)',
                            }}
                          >
                            {c.o}
                          </span>
                          <span className="text-sm font-medium truncate">{c.n}</span>
                        </div>

                        <div className="flex items-center justify-between sm:justify-end gap-4 sm:gap-6 shrink-0 pl-9 sm:pl-0">
                          <span className="text-[11px] font-mono uppercase tracking-wider whitespace-nowrap">
                            {st === 'x' ? (
                              <span className="font-semibold" style={{ color: 'var(--success)' }}>
                                ● ACTIVE PARTY
                              </span>
                            ) : st === 'd' ? (
                              <span className="font-semibold" style={{ color: 'var(--warning)' }}>
                                ✕ DENOUNCED
                              </span>
                            ) : (
                              <span style={{ color: 'var(--text-muted)' }}>· NOT PARTY</span>
                            )}
                          </span>
                          <span
                            className="text-[11px] font-mono tabular-nums whitespace-nowrap text-right min-w-[118px]"
                            style={{ color: 'var(--text-muted)' }}
                          >
                            {dateStamp}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div
            className="border p-10 text-center text-xs font-mono"
            style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)', color: 'var(--text-muted)' }}
          >
            No treaties match this filter ({totalVisibleTreaties} shown).
          </div>
        )}
      </section>
    </div>
  );
}
