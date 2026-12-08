import React, { useState, useMemo } from 'react';
import {
  CATEGORIES,
  CAT_COLORS,
  CONVENTIONS,
  ENTITIES,
  TOTAL_CONVS,
  downloadCSV,
  getEntityDomainStats,
} from '../utils/maritimeStore';
import { AgencyBadge, StatusBadge } from './Badges';

export default function StatesView({
  selectedEntityIdx,
  setSelectedEntityIdx,
  compareIds,
  onToggleCompare,
  onViewStateOnMap,
  onJumpConvention,
}) {
  const [query, setQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState('ALL');
  const [sortBy, setSortBy] = useState('ratified_desc');
  const [mobileDetail, setMobileDetail] = useState(false);

  const [convStatusFilter, setConvStatusFilter] = useState('ALL');
  const [convAgencyFilter, setConvAgencyFilter] = useState('ALL');
  const [convCatFilter, setConvCatFilter] = useState('ALL');
  const [convSearch, setConvSearch] = useState('');

  const filteredEntities = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = ENTITIES.filter((e) => {
      if (typeFilter !== 'ALL' && e.type !== typeFilter) return false;
      if (q && !e.name.toLowerCase().includes(q)) return false;
      return true;
    });
    if (sortBy === 'ratified_desc') list.sort((a, b) => b.ratified - a.ratified || a.name.localeCompare(b.name));
    else if (sortBy === 'ratified_asc') list.sort((a, b) => a.ratified - b.ratified || a.name.localeCompare(b.name));
    else if (sortBy === 'denounced_desc') list.sort((a, b) => b.denounced - a.denounced || b.ratified - a.ratified);
    else list.sort((a, b) => a.name.localeCompare(b.name));
    return list;
  }, [query, typeFilter, sortBy]);

  const sel = ENTITIES[selectedEntityIdx] || ENTITIES[0];
  const inCompare = compareIds.includes(sel.idx);

  const catStats = useMemo(
    () => CATEGORIES.map((cat) => ({ cat, ...getEntityDomainStats(sel, cat) })),
    [sel]
  );

  const entityConvs = useMemo(() => {
    const q = convSearch.trim().toLowerCase();
    return CONVENTIONS.filter((c) => {
      const st = sel.s[c.i];
      if (convStatusFilter !== 'ALL' && st !== convStatusFilter) return false;
      if (convAgencyFilter !== 'ALL' && c.o !== convAgencyFilter) return false;
      if (convCatFilter !== 'ALL' && c.c !== convCatFilter) return false;
      if (q && !c.n.toLowerCase().includes(q) && !c.c.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [sel, convStatusFilter, convAgencyFilter, convCatFilter, convSearch]);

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
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
      {/* Master List */}
      <div
        className={`lg:col-span-4 rounded-xs border overflow-hidden flex-col ${
          mobileDetail ? 'hidden lg:flex' : 'flex'
        }`}
        style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}
      >
        <div className="p-3 border-b space-y-2" style={{ borderColor: 'var(--border)' }}>
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={`Search ${ENTITIES.length} states & entities...`}
            className="w-full px-3 py-1.5 text-xs sm:text-sm rounded-xs border focus:outline-none"
            style={{ backgroundColor: 'var(--bg)', borderColor: 'var(--border)', color: 'var(--text)' }}
          />
          <div className="flex gap-2">
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="flex-1 min-w-0 px-2 py-1 text-xs rounded-xs border"
              style={{ backgroundColor: 'var(--bg)', borderColor: 'var(--border)', color: 'var(--text)' }}
            >
              <option value="ALL">All Entities ({ENTITIES.length})</option>
              <option value="S">States (197)</option>
              <option value="A">Associate Members (3)</option>
              <option value="R">Regional Org (1)</option>
            </select>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="flex-1 min-w-0 px-2 py-1 text-xs rounded-xs border"
              style={{ backgroundColor: 'var(--bg)', borderColor: 'var(--border)', color: 'var(--text)' }}
            >
              <option value="ratified_desc">Most Ratified</option>
              <option value="ratified_asc">Least Ratified</option>
              <option value="name_asc">Name A–Z</option>
              <option value="denounced_desc">Most Denunciations</option>
            </select>
          </div>
          <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
            {filteredEntities.length} matching entities
          </div>
        </div>

        <div className="max-h-[580px] overflow-y-auto divide-y" style={{ borderColor: 'var(--border)' }}>
          {filteredEntities.map((e) => {
            const active = e.idx === sel.idx;
            return (
              <button
                key={e.idx}
                onClick={() => {
                  setSelectedEntityIdx(e.idx);
                  setMobileDetail(true);
                }}
                className="w-full text-left px-3.5 py-2.5 flex items-center justify-between gap-2 transition-colors cursor-pointer"
                style={{
                  backgroundColor: active
                    ? 'color-mix(in srgb, var(--primary) 10%, transparent)'
                    : 'transparent',
                  borderColor: 'var(--border)',
                }}
              >
                <div className="min-w-0">
                  <div
                    className="text-xs sm:text-sm font-medium truncate"
                    style={active ? { color: 'var(--primary)' } : undefined}
                  >
                    {e.name}
                  </div>
                  <div className="text-xs flex items-center gap-2 mt-0.5" style={{ color: 'var(--text-muted)' }}>
                    <span>#{e.rank}</span>
                    <span>UN {e.unRat}/4</span>
                    {e.denounced > 0 && <span style={{ color: 'var(--warning)' }}>{e.denounced} den.</span>}
                  </div>
                </div>
                <div className="shrink-0 text-right">
                  <div className="text-xs sm:text-sm font-semibold tabular-nums">
                    {e.ratified}
                    <span className="font-normal" style={{ color: 'var(--text-muted)' }}>
                      /{TOTAL_CONVS}
                    </span>
                  </div>
                  <div
                    className="w-16 h-1.5 rounded-full overflow-hidden mt-1"
                    style={{ backgroundColor: 'var(--surface-muted)' }}
                  >
                    <div
                      className="h-full rounded-full"
                      style={{ width: `${e.pct.toFixed(1)}%`, backgroundColor: 'var(--primary)' }}
                    />
                  </div>
                </div>
              </button>
            );
          })}
          {filteredEntities.length === 0 && (
            <div className="p-6 text-center text-xs" style={{ color: 'var(--text-muted)' }}>
              No entities match your search.
            </div>
          )}
        </div>
      </div>

      {/* Detail Panel */}
      <div className={`lg:col-span-8 space-y-4 ${mobileDetail ? 'block' : 'hidden lg:block'}`}>
        <button
          onClick={() => setMobileDetail(false)}
          className="lg:hidden inline-flex items-center gap-1 text-xs font-medium cursor-pointer"
          style={{ color: 'var(--primary)' }}
        >
          ← Back to States list
        </button>

        <div
          className="rounded-xs border p-4 sm:p-5 space-y-4"
          style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}
        >
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-lg sm:text-xl font-semibold">{sel.name}</h2>
                <span
                  className="px-2 py-0.5 text-xs rounded-full"
                  style={{ backgroundColor: 'var(--surface-muted)', color: 'var(--text-muted)' }}
                >
                  {sel.typeLabel}
                </span>
                <span
                  className="px-2 py-0.5 text-xs rounded-full font-medium"
                  style={{
                    backgroundColor: 'color-mix(in srgb, var(--primary) 12%, transparent)',
                    color: 'var(--primary)',
                  }}
                >
                  Rank #{sel.rank}
                </span>
              </div>
              <p className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>
                Ratified{' '}
                <strong style={{ color: 'var(--text)' }}>
                  {sel.ratified}/{TOTAL_CONVS}
                </strong>{' '}
                ({sel.pct.toFixed(1)}%) —{' '}
                <strong style={{ color: 'var(--un-accent)' }}>UN: {sel.unRat}/4</strong> ·{' '}
                <strong style={{ color: 'var(--text)' }}>IMO: {sel.imoRat}/60</strong> ·{' '}
                <strong style={{ color: 'var(--warning)' }}>{sel.denounced}</strong> denounced
              </p>
            </div>

            <div className="flex items-center gap-2 shrink-0 flex-wrap">
              <button
                onClick={() => onViewStateOnMap(sel.idx)}
                className="px-3 py-1.5 text-xs font-medium rounded-xs border cursor-pointer"
                style={{ backgroundColor: 'var(--bg)', borderColor: 'var(--border)' }}
              >
                View on Map
              </button>
              <button
                onClick={() => onToggleCompare(sel.idx)}
                className="px-3 py-1.5 text-xs font-medium rounded-xs border cursor-pointer"
                style={
                  inCompare
                    ? { backgroundColor: 'var(--primary)', color: 'var(--primary-fg)', borderColor: 'var(--primary)' }
                    : { backgroundColor: 'var(--bg)', borderColor: 'var(--border)' }
                }
              >
                {inCompare ? '✓ In Compare' : '+ Compare'}
              </button>
              <button
                onClick={exportStateCSV}
                className="px-3 py-1.5 text-xs font-medium rounded-xs border cursor-pointer"
                style={{ backgroundColor: 'var(--bg)', borderColor: 'var(--border)' }}
              >
                CSV
              </button>
            </div>
          </div>

          <div
            className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2 pt-3 border-t"
            style={{ borderColor: 'var(--border)' }}
          >
            {catStats.map((cs) => (
              <div
                key={cs.cat}
                className="rounded-xs border p-2.5"
                style={{ backgroundColor: 'var(--bg)', borderColor: 'var(--border)' }}
              >
                <div className="text-xs truncate" style={{ color: 'var(--text-muted)' }} title={cs.cat}>
                  {cs.cat}
                </div>
                <div className="flex items-baseline justify-between mt-1">
                  <span className="text-sm font-semibold tabular-nums">
                    {cs.rat}/{cs.total}
                  </span>
                  <span className="text-xs tabular-nums" style={{ color: 'var(--text-muted)' }}>
                    {Math.round(cs.pct)}%
                  </span>
                </div>
                <div
                  className="w-full h-1.5 rounded-full overflow-hidden mt-1.5"
                  style={{ backgroundColor: 'var(--surface-muted)' }}
                >
                  <div
                    className="h-full rounded-full"
                    style={{ width: `${cs.pct}%`, backgroundColor: CAT_COLORS[cs.cat] }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Treaties List */}
        <div
          className="rounded-xs border overflow-hidden"
          style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}
        >
          <div
            className="p-3.5 border-b flex flex-col sm:flex-row gap-2 sm:items-center justify-between"
            style={{ borderColor: 'var(--border)' }}
          >
            <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
              {[
                ['ALL', `All (${TOTAL_CONVS})`],
                ['x', `Ratified (${sel.ratified})`],
                ['d', `Denounced (${sel.denounced})`],
                ['.', `Not Party (${sel.notParty})`],
              ].map(([val, lbl]) => (
                <button
                  key={val}
                  onClick={() => setConvStatusFilter(val)}
                  className="px-2.5 py-1 text-xs font-medium rounded-md whitespace-nowrap cursor-pointer"
                  style={
                    convStatusFilter === val
                      ? { backgroundColor: 'var(--primary)', color: 'var(--primary-fg)' }
                      : { backgroundColor: 'var(--surface-muted)', color: 'var(--text-muted)' }
                  }
                >
                  {lbl}
                </button>
              ))}
            </div>

            <div className="flex gap-2">
              <select
                value={convAgencyFilter}
                onChange={(e) => setConvAgencyFilter(e.target.value)}
                className="px-2 py-1 text-xs rounded-xs border"
                style={{ backgroundColor: 'var(--bg)', borderColor: 'var(--border)', color: 'var(--text)' }}
              >
                <option value="ALL">UN + IMO</option>
                <option value="UN">UN Only (4)</option>
                <option value="IMO">IMO Only (60)</option>
              </select>
              <select
                value={convCatFilter}
                onChange={(e) => setConvCatFilter(e.target.value)}
                className="px-2 py-1 text-xs rounded-xs border"
                style={{ backgroundColor: 'var(--bg)', borderColor: 'var(--border)', color: 'var(--text)' }}
              >
                <option value="ALL">All Domains</option>
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
              <input
                type="search"
                value={convSearch}
                onChange={(e) => setConvSearch(e.target.value)}
                placeholder="Filter..."
                className="w-28 sm:w-36 px-2.5 py-1 text-xs rounded-xs border focus:outline-none"
                style={{ backgroundColor: 'var(--bg)', borderColor: 'var(--border)', color: 'var(--text)' }}
              />
            </div>
          </div>

          <div className="divide-y max-h-[420px] overflow-y-auto" style={{ borderColor: 'var(--border)' }}>
            {entityConvs.map((c) => (
              <div
                key={c.i}
                onClick={() => onJumpConvention(c.i)}
                className="px-4 py-2.5 flex items-center justify-between gap-3 cursor-pointer hover:opacity-85"
                style={{ borderColor: 'var(--border)' }}
              >
                <div className="min-w-0">
                  <div className="text-xs sm:text-sm font-medium flex items-center gap-1.5 min-w-0">
                    <AgencyBadge org={c.o} />
                    <span className="truncate">{c.n}</span>
                  </div>
                  <div className="text-xs flex items-center gap-2 mt-0.5" style={{ color: 'var(--text-muted)' }}>
                    <span
                      className="inline-block w-2 h-2 rounded-full"
                      style={{ backgroundColor: CAT_COLORS[c.c] }}
                    />
                    <span>{c.c}</span>
                    <span>·</span>
                    <span>{c.ratified} parties globally</span>
                  </div>
                </div>
                <StatusBadge status={sel.s[c.i]} />
              </div>
            ))}
            {entityConvs.length === 0 && (
              <div className="p-6 text-center text-xs" style={{ color: 'var(--text-muted)' }}>
                No treaties match this filter.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
