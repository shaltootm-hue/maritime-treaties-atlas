import React, { useState, useMemo } from 'react';
import {
  CATEGORIES,
  CAT_COLORS,
  CONVENTIONS,
  ENTITIES,
  TOTAL_CONVS,
  downloadCSV,
} from '../utils/maritimeStore';
import { AgencyBadge, StatusBadge } from './Badges';

export default function ConventionsView({
  selectedConvIdx,
  setSelectedConvIdx,
  onViewConvOnMap,
  onJumpEntity,
}) {
  const [query, setQuery] = useState('');
  const [agencyFilter, setAgencyFilter] = useState('ALL');
  const [catFilter, setCatFilter] = useState('ALL');
  const [sortBy, setSortBy] = useState('imo_order');
  const [mobileDetail, setMobileDetail] = useState(false);

  const [entityStatus, setEntityStatus] = useState('x');
  const [entitySearch, setEntitySearch] = useState('');

  const filteredConvs = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = CONVENTIONS.filter((c) => {
      if (agencyFilter !== 'ALL' && c.o !== agencyFilter) return false;
      if (catFilter !== 'ALL' && c.c !== catFilter) return false;
      if (q && !c.n.toLowerCase().includes(q) && !c.c.toLowerCase().includes(q)) return false;
      return true;
    });
    if (sortBy === 'ratified_desc') list.sort((a, b) => b.ratified - a.ratified || a.i - b.i);
    else if (sortBy === 'ratified_asc') list.sort((a, b) => a.ratified - b.ratified || a.i - b.i);
    else if (sortBy === 'denounced_desc') list.sort((a, b) => b.denounced - a.denounced || b.ratified - a.ratified);
    else if (sortBy === 'name_asc') list.sort((a, b) => a.n.localeCompare(b.n));
    else list.sort((a, b) => a.i - b.i);
    return list;
  }, [query, agencyFilter, catFilter, sortBy]);

  const sel = CONVENTIONS[selectedConvIdx] || CONVENTIONS[0];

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
    const rows = [['Entity', 'Type', 'Status', 'Total Ratifications']];
    ENTITIES.forEach((e) =>
      rows.push([
        e.name,
        e.typeLabel,
        e.s[sel.i] === 'x' ? 'Ratified' : e.s[sel.i] === 'd' ? 'Denounced' : 'Not Party',
        e.ratified,
      ])
    );
    downloadCSV(`${sel.o}_${sel.n.replace(/[^a-z0-9]/gi, '_')}.csv`, rows);
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
      {/* Master List */}
      <div
        className={`lg:col-span-5 rounded-xl border overflow-hidden flex-col ${
          mobileDetail ? 'hidden lg:flex' : 'flex'
        }`}
        style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}
      >
        <div className="p-3 border-b space-y-2" style={{ borderColor: 'var(--border)' }}>
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={`Search ${TOTAL_CONVS} UN & IMO treaties...`}
            className="w-full px-3 py-1.5 text-xs sm:text-sm rounded-lg border focus:outline-none"
            style={{ backgroundColor: 'var(--bg)', borderColor: 'var(--border)', color: 'var(--text)' }}
          />
          <div className="flex gap-2">
            <select
              value={agencyFilter}
              onChange={(e) => setAgencyFilter(e.target.value)}
              className="px-2 py-1 text-xs rounded-lg border"
              style={{ backgroundColor: 'var(--bg)', borderColor: 'var(--border)', color: 'var(--text)' }}
            >
              <option value="ALL">UN + IMO</option>
              <option value="UN">UN Only (4)</option>
              <option value="IMO">IMO Only (60)</option>
            </select>
            <select
              value={catFilter}
              onChange={(e) => setCatFilter(e.target.value)}
              className="flex-1 min-w-0 px-2 py-1 text-xs rounded-lg border"
              style={{ backgroundColor: 'var(--bg)', borderColor: 'var(--border)', color: 'var(--text)' }}
            >
              <option value="ALL">All Domains</option>
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="px-2 py-1 text-xs rounded-lg border"
              style={{ backgroundColor: 'var(--bg)', borderColor: 'var(--border)', color: 'var(--text)' }}
            >
              <option value="imo_order">Official Order</option>
              <option value="ratified_desc">Most Ratified</option>
              <option value="ratified_asc">Least Ratified</option>
              <option value="denounced_desc">Denunciations</option>
              <option value="name_asc">A–Z</option>
            </select>
          </div>
          <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
            {filteredConvs.length} instruments
          </div>
        </div>

        <div className="max-h-[580px] overflow-y-auto divide-y" style={{ borderColor: 'var(--border)' }}>
          {filteredConvs.map((c) => {
            const active = c.i === sel.i;
            return (
              <button
                key={c.i}
                onClick={() => {
                  setSelectedConvIdx(c.i);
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
                    className="text-xs sm:text-sm font-medium flex items-center gap-1.5 min-w-0"
                    style={active ? { color: 'var(--primary)' } : undefined}
                  >
                    <AgencyBadge org={c.o} />
                    <span className="truncate">{c.n}</span>
                  </div>
                  <div className="text-xs flex items-center gap-1.5 mt-0.5" style={{ color: 'var(--text-muted)' }}>
                    <span
                      className="w-2 h-2 rounded-full shrink-0"
                      style={{ backgroundColor: CAT_COLORS[c.c] }}
                    />
                    <span className="truncate">{c.c}</span>
                    {c.denounced > 0 && (
                      <span className="shrink-0" style={{ color: 'var(--warning)' }}>
                        · {c.denounced} den.
                      </span>
                    )}
                  </div>
                </div>
                <div className="shrink-0 text-right">
                  <div className="text-xs sm:text-sm font-semibold tabular-nums">{c.ratified}</div>
                  <div className="text-xs tabular-nums" style={{ color: 'var(--text-muted)' }}>
                    {c.pct.toFixed(0)}%
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Detail Panel */}
      <div className={`lg:col-span-7 space-y-4 ${mobileDetail ? 'block' : 'hidden lg:block'}`}>
        <button
          onClick={() => setMobileDetail(false)}
          className="lg:hidden inline-flex items-center gap-1 text-xs font-medium cursor-pointer"
          style={{ color: 'var(--primary)' }}
        >
          ← Back to Conventions list
        </button>

        <div
          className="rounded-xl border p-4 sm:p-5 space-y-4"
          style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}
        >
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <AgencyBadge org={sel.o} />
                <span
                  className="inline-flex items-center gap-1.5 text-xs font-medium px-2 py-0.5 rounded-full"
                  style={{ backgroundColor: 'var(--surface-muted)', color: 'var(--text-muted)' }}
                >
                  <span className="w-2 h-2 rounded-full" style={{ backgroundColor: CAT_COLORS[sel.c] }} />
                  {sel.c}
                </span>
              </div>
              <h2 className="text-lg sm:text-xl font-semibold mt-1.5">{sel.n}</h2>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                onClick={() => onViewConvOnMap(sel.i)}
                className="px-3 py-1.5 text-xs font-medium rounded-lg cursor-pointer hover:opacity-90"
                style={{ backgroundColor: 'var(--primary)', color: 'var(--primary-fg)' }}
              >
                View on Map
              </button>
              <button
                onClick={exportConvCSV}
                className="px-3 py-1.5 text-xs font-medium rounded-lg border cursor-pointer"
                style={{ backgroundColor: 'var(--bg)', borderColor: 'var(--border)' }}
              >
                CSV
              </button>
            </div>
          </div>

          <div className="space-y-2">
            <div
              className="w-full h-3 rounded-full overflow-hidden flex"
              style={{ backgroundColor: 'var(--surface-muted)' }}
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

            <div className="grid grid-cols-3 gap-2 text-center pt-1">
              <div className="rounded-lg border p-2" style={{ backgroundColor: 'var(--bg)', borderColor: 'var(--border)' }}>
                <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
                  Contracting Parties
                </div>
                <div className="text-base font-semibold tabular-nums" style={{ color: 'var(--success)' }}>
                  {sel.ratified}{' '}
                  <span className="text-xs font-normal" style={{ color: 'var(--text-muted)' }}>
                    ({sel.pct.toFixed(1)}%)
                  </span>
                </div>
              </div>
              <div className="rounded-lg border p-2" style={{ backgroundColor: 'var(--bg)', borderColor: 'var(--border)' }}>
                <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
                  Denounced
                </div>
                <div className="text-base font-semibold tabular-nums" style={{ color: 'var(--warning)' }}>
                  {sel.denounced}
                </div>
              </div>
              <div className="rounded-lg border p-2" style={{ backgroundColor: 'var(--bg)', borderColor: 'var(--border)' }}>
                <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
                  Not Party
                </div>
                <div className="text-base font-semibold tabular-nums">{sel.notParty}</div>
              </div>
            </div>
          </div>
        </div>

        {/* Entities Grid */}
        <div
          className="rounded-xl border overflow-hidden"
          style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}
        >
          <div
            className="p-3.5 border-b flex flex-col sm:flex-row gap-2 sm:items-center justify-between"
            style={{ borderColor: 'var(--border)' }}
          >
            <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
              {[
                ['x', `Parties (${sel.ratified})`],
                ['d', `Denounced (${sel.denounced})`],
                ['.', `Not Party (${sel.notParty})`],
                ['ALL', `All (${ENTITIES.length})`],
              ].map(([val, lbl]) => (
                <button
                  key={val}
                  onClick={() => setEntityStatus(val)}
                  className="px-2.5 py-1 text-xs font-medium rounded-md whitespace-nowrap cursor-pointer"
                  style={
                    entityStatus === val
                      ? { backgroundColor: 'var(--primary)', color: 'var(--primary-fg)' }
                      : { backgroundColor: 'var(--surface-muted)', color: 'var(--text-muted)' }
                  }
                >
                  {lbl}
                </button>
              ))}
            </div>
            <input
              type="search"
              value={entitySearch}
              onChange={(e) => setEntitySearch(e.target.value)}
              placeholder="Filter states..."
              className="w-full sm:w-44 px-2.5 py-1 text-xs rounded-lg border focus:outline-none"
              style={{ backgroundColor: 'var(--bg)', borderColor: 'var(--border)', color: 'var(--text)' }}
            />
          </div>

          <div className="p-3 max-h-[420px] overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-1.5">
            {matchingEntities.map((e) => (
              <button
                key={e.idx}
                onClick={() => onJumpEntity(e.idx)}
                className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg border text-left transition-colors cursor-pointer hover:opacity-85"
                style={{ backgroundColor: 'var(--bg)', borderColor: 'var(--border)' }}
              >
                <div className="min-w-0">
                  <div className="text-xs sm:text-sm font-medium truncate">{e.name}</div>
                  <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
                    {e.ratified}/{TOTAL_CONVS} total
                  </div>
                </div>
                <StatusBadge status={e.s[sel.i]} compact />
              </button>
            ))}
            {matchingEntities.length === 0 && (
              <div className="col-span-2 p-6 text-center text-xs" style={{ color: 'var(--text-muted)' }}>
                No entities match.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
