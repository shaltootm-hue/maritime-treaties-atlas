import React, { useState, useMemo } from 'react';
import {
  CATEGORIES,
  COMPARE_PRESETS,
  CONVENTIONS,
  ENTITIES,
  TOTAL_CONVS,
  downloadCSV,
} from '../utils/maritimeStore';
import { AgencyBadge, StatusBadge } from './Badges';

export default function CompareView({ compareIds, setCompareIds }) {
  const [filterMode, setFilterMode] = useState('ALL');
  const [agencyFilter, setAgencyFilter] = useState('ALL');
  const [catFilter, setCatFilter] = useState('ALL');

  const selected = useMemo(
    () => compareIds.map((id) => ENTITIES[id]).filter(Boolean),
    [compareIds]
  );

  const rows = useMemo(() => {
    return CONVENTIONS.filter((c) => {
      if (agencyFilter !== 'ALL' && c.o !== agencyFilter) return false;
      if (catFilter !== 'ALL' && c.c !== catFilter) return false;
      if (selected.length >= 2) {
        const vals = selected.map((e) => e.s[c.i]);
        if (filterMode === 'DIFF' && vals.every((v) => v === vals[0])) return false;
        if (filterMode === 'SHARED' && !vals.every((v) => v === 'x')) return false;
        if (filterMode === 'NONE' && !vals.every((v) => v === '.')) return false;
      }
      return true;
    });
  }, [selected, filterMode, agencyFilter, catFilter]);

  function exportCSV() {
    const csvRows = [['Agency', 'Instrument', 'Domain', ...selected.map((e) => e.name)]];
    rows.forEach((c) =>
      csvRows.push([c.o, c.n, c.c, ...selected.map((e) => (e.s[c.i] === '.' ? '' : e.s[c.i]))])
    );
    downloadCSV('Maritime_Comparison.csv', csvRows);
  }

  return (
    <div className="space-y-4">
      <div
        className="rounded-xs border p-4 space-y-3"
        style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-sm sm:text-base font-semibold">Side-by-Side State Comparison</h2>
            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
              Compare up to 5 states across UNCLOS, BBNJ, and all 60 IMO treaties.
            </p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {COMPARE_PRESETS.map((p) => (
              <button
                key={p.label}
                onClick={() => {
                  const ids = p.names
                    .map((n) => ENTITIES.find((e) => e.name === n)?.idx)
                    .filter((x) => x !== undefined);
                  setCompareIds(ids);
                }}
                className="px-2.5 py-1 text-xs rounded-md cursor-pointer hover:opacity-80"
                style={{ backgroundColor: 'var(--surface-muted)', color: 'var(--text)' }}
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 pt-1">
          {selected.map((e) => (
            <span
              key={e.idx}
              className="inline-flex items-center gap-1.5 pl-2.5 pr-1.5 py-1 rounded-full text-xs font-medium border"
              style={{
                backgroundColor: 'color-mix(in srgb, var(--primary) 12%, transparent)',
                color: 'var(--primary)',
                borderColor: 'color-mix(in srgb, var(--primary) 28%, transparent)',
              }}
            >
              {e.name} <span className="opacity-70">({e.ratified})</span>
              <button
                onClick={() => setCompareIds(compareIds.filter((x) => x !== e.idx))}
                className="w-4 h-4 rounded-full inline-flex items-center justify-center cursor-pointer hover:opacity-70"
                title="Remove"
              >
                ×
              </button>
            </span>
          ))}

          {selected.length < 5 && (
            <select
              value=""
              onChange={(e) => {
                if (e.target.value !== '') setCompareIds([...compareIds, Number(e.target.value)]);
              }}
              className="px-2.5 py-1 text-xs rounded-xs border"
              style={{ backgroundColor: 'var(--bg)', borderColor: 'var(--border)', color: 'var(--text)' }}
            >
              <option value="">+ Add state...</option>
              {ENTITIES.filter((e) => !compareIds.includes(e.idx))
                .sort((a, b) => a.name.localeCompare(b.name))
                .map((e) => (
                  <option key={e.idx} value={e.idx}>
                    {e.name} ({e.ratified}/{TOTAL_CONVS})
                  </option>
                ))}
            </select>
          )}
        </div>
      </div>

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
              ['ALL', 'All'],
              ['DIFF', 'Differences Only'],
              ['SHARED', 'All Ratified'],
              ['NONE', 'None Ratified'],
            ].map(([val, lbl]) => (
              <button
                key={val}
                onClick={() => setFilterMode(val)}
                className="px-2.5 py-1 text-xs font-medium rounded-md whitespace-nowrap cursor-pointer"
                style={
                  filterMode === val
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
              value={agencyFilter}
              onChange={(e) => setAgencyFilter(e.target.value)}
              className="px-2 py-1 text-xs rounded-xs border"
              style={{ backgroundColor: 'var(--bg)', borderColor: 'var(--border)', color: 'var(--text)' }}
            >
              <option value="ALL">UN + IMO</option>
              <option value="UN">UN Only</option>
              <option value="IMO">IMO Only</option>
            </select>
            <select
              value={catFilter}
              onChange={(e) => setCatFilter(e.target.value)}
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
            <button
              onClick={exportCSV}
              className="px-2.5 py-1 text-xs font-medium rounded-xs border cursor-pointer"
              style={{ backgroundColor: 'var(--bg)', borderColor: 'var(--border)' }}
            >
              CSV
            </button>
          </div>
        </div>

        {selected.length === 0 ? (
          <div className="p-8 text-center text-xs" style={{ color: 'var(--text-muted)' }}>
            Add at least one state above to start comparing.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b" style={{ borderColor: 'var(--border)', backgroundColor: 'var(--bg)' }}>
                  <th
                    className="sticky-col px-4 py-2.5 text-xs font-semibold min-w-[240px]"
                    style={{ backgroundColor: 'var(--surface)', color: 'var(--text-muted)' }}
                  >
                    Instrument ({rows.length})
                  </th>
                  {selected.map((e) => (
                    <th key={e.idx} className="px-3 py-2.5 text-center text-xs font-semibold min-w-[110px]">
                      <div className="truncate max-w-[130px] mx-auto">{e.name}</div>
                      <div className="text-xs font-normal tabular-nums" style={{ color: 'var(--text-muted)' }}>
                        {e.ratified}/{TOTAL_CONVS}
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y" style={{ borderColor: 'var(--border)' }}>
                {rows.map((c) => (
                  <tr key={c.i} style={{ borderColor: 'var(--border)' }}>
                    <td className="sticky-col px-4 py-2" style={{ backgroundColor: 'var(--surface)' }}>
                      <div className="text-xs sm:text-sm font-medium flex items-center gap-1.5">
                        <AgencyBadge org={c.o} />
                        <span>{c.n}</span>
                      </div>
                      <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
                        {c.c}
                      </div>
                    </td>
                    {selected.map((e) => (
                      <td key={e.idx} className="px-3 py-2 text-center">
                        <StatusBadge status={e.s[c.i]} compact />
                      </td>
                    ))}
                  </tr>
                ))}
                {rows.length === 0 && (
                  <tr>
                    <td
                      colSpan={selected.length + 1}
                      className="p-8 text-center text-xs"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      No instruments match this comparison filter.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
