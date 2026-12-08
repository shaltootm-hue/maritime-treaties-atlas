import React, { useState, useMemo } from 'react';
import {
  CATEGORIES,
  CONVENTIONS,
  ENTITIES,
  TOTAL_CONVS,
  downloadCSV,
} from '../utils/maritimeStore';

export default function MatrixView({ onJumpEntity, onViewConvOnMap }) {
  const [catFilter, setCatFilter] = useState('UN Law of the Sea');
  const [search, setSearch] = useState('');
  const [minRat, setMinRat] = useState(0);

  const cols = useMemo(
    () => (catFilter === 'ALL' ? CONVENTIONS : CONVENTIONS.filter((c) => c.c === catFilter)),
    [catFilter]
  );

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return ENTITIES.filter((e) => (!q || e.name.toLowerCase().includes(q)) && e.ratified >= minRat);
  }, [search, minRat]);

  function exportCSV() {
    const csvRows = [['Entity', 'Total Ratified', ...cols.map((c) => `[${c.o}] ${c.n}`)]];
    rows.forEach((e) =>
      csvRows.push([e.name, e.ratified, ...cols.map((c) => (e.s[c.i] === '.' ? '' : e.s[c.i]))])
    );
    downloadCSV('Maritime_Matrix_Filtered.csv', csvRows);
  }

  return (
    <div
      className="rounded-xl border overflow-hidden"
      style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}
    >
      <div
        className="p-3.5 border-b flex flex-col lg:flex-row gap-2.5 lg:items-center justify-between"
        style={{ borderColor: 'var(--border)' }}
      >
        <div className="flex flex-wrap items-center gap-2">
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter states..."
            className="w-44 px-2.5 py-1.5 text-xs rounded-lg border focus:outline-none"
            style={{ backgroundColor: 'var(--bg)', borderColor: 'var(--border)', color: 'var(--text)' }}
          />
          <select
            value={catFilter}
            onChange={(e) => setCatFilter(e.target.value)}
            className="px-2.5 py-1.5 text-xs rounded-lg border"
            style={{ backgroundColor: 'var(--bg)', borderColor: 'var(--border)', color: 'var(--text)' }}
          >
            <option value="ALL">All {TOTAL_CONVS} Instruments</option>
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c} ({CONVENTIONS.filter((x) => x.c === c).length})
              </option>
            ))}
          </select>
          <label className="inline-flex items-center gap-1.5 text-xs" style={{ color: 'var(--text-muted)' }}>
            Min ratified:
            <input
              type="range"
              min="0"
              max="54"
              value={minRat}
              onChange={(e) => setMinRat(Number(e.target.value))}
              className="w-20"
              style={{ accentColor: 'var(--primary)' }}
            />
            <span className="font-mono tabular-nums w-5" style={{ color: 'var(--text)' }}>
              {minRat}
            </span>
          </label>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
            {rows.length} rows × {cols.length} cols
          </span>
          <button
            onClick={exportCSV}
            className="px-2.5 py-1.5 text-xs font-medium rounded-lg border cursor-pointer"
            style={{ backgroundColor: 'var(--bg)', borderColor: 'var(--border)' }}
          >
            Export View CSV
          </button>
        </div>
      </div>

      <div className="overflow-auto max-h-[600px]">
        <table className="border-collapse text-xs">
          <thead
            className="sticky top-0 z-20 border-b"
            style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}
          >
            <tr>
              <th
                className="sticky-col px-3 py-2 text-left font-semibold min-w-[190px] border-r z-30"
                style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}
              >
                State / Entity
              </th>
              <th
                className="px-2 py-2 text-center font-semibold border-r"
                style={{ borderColor: 'var(--border)' }}
              >
                Total
              </th>
              {cols.map((c) => (
                <th
                  key={c.i}
                  onClick={() => onViewConvOnMap(c.i)}
                  className="px-1.5 py-2 align-bottom border-r cursor-pointer hover:opacity-75"
                  style={{ borderColor: 'color-mix(in srgb, var(--border) 50%, transparent)' }}
                  title={`[${c.o}] ${c.n} (${c.ratified} parties) — click to view on map`}
                >
                  <div className="matrix-th text-xs font-medium mx-auto">{c.n}</div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y" style={{ borderColor: 'var(--border)' }}>
            {rows.map((e) => (
              <tr key={e.idx} style={{ borderColor: 'var(--border)' }}>
                <td
                  onClick={() => onJumpEntity(e.idx)}
                  className="sticky-col px-3 py-1.5 font-medium border-r whitespace-nowrap cursor-pointer hover:underline"
                  style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}
                >
                  {e.name}
                </td>
                <td
                  className="px-2 py-1.5 text-center font-mono tabular-nums border-r"
                  style={{ color: 'var(--text-muted)', borderColor: 'var(--border)' }}
                >
                  {e.ratified}
                </td>
                {cols.map((c) => {
                  const ch = e.s[c.i];
                  const cellStyle =
                    ch === 'x'
                      ? {
                          backgroundColor: 'color-mix(in srgb, var(--success) 16%, transparent)',
                          color: 'var(--success)',
                          fontWeight: 600,
                        }
                      : ch === 'd'
                      ? {
                          backgroundColor: 'color-mix(in srgb, var(--warning) 20%, transparent)',
                          color: 'var(--warning)',
                          fontWeight: 600,
                        }
                      : { color: 'var(--text-muted)', opacity: 0.25 };
                  return (
                    <td
                      key={c.i}
                      className="px-1.5 py-1 text-center border-r"
                      style={{
                        ...cellStyle,
                        borderColor: 'color-mix(in srgb, var(--border) 35%, transparent)',
                      }}
                      title={`${e.name} — ${c.n}: ${ch === 'x' ? 'Ratified' : ch === 'd' ? 'Denounced' : 'Not Party'}`}
                    >
                      {ch === 'x' ? '✓' : ch === 'd' ? 'd' : '·'}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
