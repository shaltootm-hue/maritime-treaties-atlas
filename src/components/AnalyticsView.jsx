import React, { useState, useMemo } from 'react';
import {
  CATEGORIES,
  CAT_COLORS,
  CONVENTIONS,
  ENTITIES,
  downloadCSV,
} from '../utils/maritimeStore';

export default function AnalyticsView({ onJumpEntity, onViewConvOnMap }) {
  const [mustHave, setMustHave] = useState([0]); // UNCLOS 1982
  const [mustNot, setMustNot] = useState([3]); // BBNJ 2023
  const [denounced, setDenounced] = useState([]);

  const queryMatches = useMemo(() => {
    return ENTITIES.filter((e) => {
      for (const ci of mustHave) if (e.s[ci] !== 'x') return false;
      for (const ci of mustNot) if (e.s[ci] === 'x') return false;
      for (const ci of denounced) if (e.s[ci] !== 'd') return false;
      return true;
    });
  }, [mustHave, mustNot, denounced]);

  const topConvs = useMemo(
    () => [...CONVENTIONS].sort((a, b) => b.ratified - a.ratified).slice(0, 10),
    []
  );
  const lowConvs = useMemo(
    () => [...CONVENTIONS].sort((a, b) => a.ratified - b.ratified).slice(0, 10),
    []
  );
  const denConvs = useMemo(
    () => CONVENTIONS.filter((c) => c.denounced > 0).sort((a, b) => b.denounced - a.denounced),
    []
  );
  const catAvg = useMemo(
    () =>
      CATEGORIES.map((cat) => {
        const items = CONVENTIONS.filter((c) => c.c === cat);
        return { cat, count: items.length, avg: items.reduce((s, c) => s + c.pct, 0) / items.length };
      }),
    []
  );

  function exportQueryCSV() {
    const csvRows = [['Entity', 'Type', 'Total Ratified', 'UN Ratified', 'IMO Ratified', 'Rank']];
    queryMatches.forEach((e) =>
      csvRows.push([e.name, e.typeLabel, e.ratified, e.unRat, e.imoRat, e.rank])
    );
    downloadCSV('Maritime_Query_Results.csv', csvRows);
  }

  return (
    <div className="space-y-5">
      {/* Custom Query Builder */}
      <div
        className="rounded-xl border p-4 sm:p-5 space-y-4"
        style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold">Cross-Treaty Query Builder (UN + IMO)</h2>
            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
              Combine UNCLOS, BBNJ, and IMO rules to discover exact groups of states.
            </p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            <button
              onClick={() => { setMustHave([0]); setMustNot([3]); setDenounced([]); }}
              className="px-2.5 py-1 text-xs rounded-md cursor-pointer hover:opacity-80"
              style={{ backgroundColor: 'var(--surface-muted)' }}
            >
              UNCLOS, not BBNJ
            </button>
            <button
              onClick={() => { setMustHave([6, 28]); setMustNot([0]); setDenounced([]); }}
              className="px-2.5 py-1 text-xs rounded-md cursor-pointer hover:opacity-80"
              style={{ backgroundColor: 'var(--surface-muted)' }}
            >
              SOLAS + MARPOL, not UNCLOS
            </button>
            <button
              onClick={() => { setMustHave([39]); setMustNot([]); setDenounced([37]); }}
              className="px-2.5 py-1 text-xs rounded-md cursor-pointer hover:opacity-80"
              style={{ backgroundColor: 'var(--surface-muted)' }}
            >
              Denounced CLC 69 → Joined CLC 92
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {/* MUST HAVE */}
          <div className="rounded-lg border p-3 space-y-2" style={{ backgroundColor: 'var(--bg)', borderColor: 'var(--border)' }}>
            <div className="text-xs font-semibold" style={{ color: 'var(--success)' }}>
              MUST HAVE RATIFIED (✓)
            </div>
            <div className="flex flex-wrap gap-1.5">
              {mustHave.map((ci) => (
                <span
                  key={ci}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs"
                  style={{
                    backgroundColor: 'color-mix(in srgb, var(--success) 16%, transparent)',
                    color: 'var(--success)',
                  }}
                >
                  {CONVENTIONS[ci].n}
                  <button onClick={() => setMustHave(mustHave.filter((x) => x !== ci))} className="cursor-pointer">
                    ×
                  </button>
                </span>
              ))}
              {mustHave.length === 0 && (
                <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
                  None
                </span>
              )}
            </div>
            <select
              value=""
              onChange={(e) => {
                if (e.target.value !== '') setMustHave([...mustHave, Number(e.target.value)]);
              }}
              className="w-full px-2 py-1 text-xs rounded border"
              style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)', color: 'var(--text)' }}
            >
              <option value="">+ Add required treaty...</option>
              {CONVENTIONS.filter((c) => !mustHave.includes(c.i)).map((c) => (
                <option key={c.i} value={c.i}>
                  [{c.o}] {c.n}
                </option>
              ))}
            </select>
          </div>

          {/* MUST NOT */}
          <div className="rounded-lg border p-3 space-y-2" style={{ backgroundColor: 'var(--bg)', borderColor: 'var(--border)' }}>
            <div className="text-xs font-semibold" style={{ color: 'var(--danger)' }}>
              NOT RATIFIED (Exclude ✓)
            </div>
            <div className="flex flex-wrap gap-1.5">
              {mustNot.map((ci) => (
                <span
                  key={ci}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs"
                  style={{
                    backgroundColor: 'color-mix(in srgb, var(--danger) 15%, transparent)',
                    color: 'var(--danger)',
                  }}
                >
                  {CONVENTIONS[ci].n}
                  <button onClick={() => setMustNot(mustNot.filter((x) => x !== ci))} className="cursor-pointer">
                    ×
                  </button>
                </span>
              ))}
              {mustNot.length === 0 && (
                <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
                  None
                </span>
              )}
            </div>
            <select
              value=""
              onChange={(e) => {
                if (e.target.value !== '') setMustNot([...mustNot, Number(e.target.value)]);
              }}
              className="w-full px-2 py-1 text-xs rounded border"
              style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)', color: 'var(--text)' }}
            >
              <option value="">+ Add excluded treaty...</option>
              {CONVENTIONS.filter((c) => !mustNot.includes(c.i)).map((c) => (
                <option key={c.i} value={c.i}>
                  [{c.o}] {c.n}
                </option>
              ))}
            </select>
          </div>

          {/* DENOUNCED */}
          <div className="rounded-lg border p-3 space-y-2" style={{ backgroundColor: 'var(--bg)', borderColor: 'var(--border)' }}>
            <div className="text-xs font-semibold" style={{ color: 'var(--warning)' }}>
              DENOUNCED (d)
            </div>
            <div className="flex flex-wrap gap-1.5">
              {denounced.map((ci) => (
                <span
                  key={ci}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs"
                  style={{
                    backgroundColor: 'color-mix(in srgb, var(--warning) 20%, transparent)',
                    color: 'var(--warning)',
                  }}
                >
                  {CONVENTIONS[ci].n}
                  <button onClick={() => setDenounced(denounced.filter((x) => x !== ci))} className="cursor-pointer">
                    ×
                  </button>
                </span>
              ))}
              {denounced.length === 0 && (
                <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
                  None
                </span>
              )}
            </div>
            <select
              value=""
              onChange={(e) => {
                if (e.target.value !== '') setDenounced([...denounced, Number(e.target.value)]);
              }}
              className="w-full px-2 py-1 text-xs rounded border"
              style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)', color: 'var(--text)' }}
            >
              <option value="">+ Add denounced treaty...</option>
              {denConvs
                .filter((c) => !denounced.includes(c.i))
                .map((c) => (
                  <option key={c.i} value={c.i}>
                    {c.n} ({c.denounced})
                  </option>
                ))}
            </select>
          </div>
        </div>

        <div className="pt-2 border-t space-y-2" style={{ borderColor: 'var(--border)' }}>
          <div className="flex items-center justify-between">
            <div className="text-xs font-medium">
              <strong className="text-sm tabular-nums" style={{ color: 'var(--primary)' }}>
                {queryMatches.length}
              </strong>{' '}
              matching entities ({((queryMatches.length / ENTITIES.length) * 100).toFixed(1)}%)
            </div>
            <button
              onClick={exportQueryCSV}
              className="px-2.5 py-1 text-xs font-medium rounded-lg border cursor-pointer"
              style={{ backgroundColor: 'var(--bg)', borderColor: 'var(--border)' }}
            >
              Export Matches CSV
            </button>
          </div>
          <div className="flex flex-wrap gap-1.5 max-h-40 overflow-y-auto">
            {queryMatches.map((e) => (
              <button
                key={e.idx}
                onClick={() => onJumpEntity(e.idx)}
                className="px-2.5 py-1 text-xs rounded-md border cursor-pointer hover:opacity-80"
                style={{ backgroundColor: 'var(--bg)', borderColor: 'var(--border)' }}
              >
                {e.name}
              </button>
            ))}
            {queryMatches.length === 0 && (
              <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
                No entities match this combination of rules.
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Domain Average Adoption */}
      <div
        className="rounded-xl border p-4 sm:p-5 space-y-3"
        style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}
      >
        <h3 className="text-sm sm:text-base font-semibold">Average Global Adoption by Maritime Domain</h3>
        <div className="space-y-2.5">
          {catAvg.map((x) => (
            <div key={x.cat} className="space-y-1">
              <div className="flex justify-between text-xs">
                <span className="font-medium">
                  {x.cat}{' '}
                  <span style={{ color: 'var(--text-muted)' }}>({x.count} instruments)</span>
                </span>
                <span className="font-mono tabular-nums">{x.avg.toFixed(1)}% avg coverage</span>
              </div>
              <div className="w-full h-2.5 rounded-full overflow-hidden" style={{ backgroundColor: 'var(--surface-muted)' }}>
                <div
                  className="h-full rounded-full"
                  style={{ width: `${x.avg}%`, backgroundColor: CAT_COLORS[x.cat] }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Top 10 & Least 10 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div
          className="rounded-xl border p-4 sm:p-5 space-y-3"
          style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}
        >
          <h3 className="text-sm sm:text-base font-semibold">Top 10 Most Widely Ratified (Click to Map)</h3>
          <div className="space-y-2">
            {topConvs.map((c) => (
              <button
                key={c.i}
                onClick={() => onViewConvOnMap(c.i)}
                className="w-full text-left cursor-pointer hover:opacity-80"
              >
                <div className="flex justify-between text-xs mb-0.5">
                  <span className="truncate pr-2">
                    [{c.o}] {c.n}
                  </span>
                  <span className="font-mono tabular-nums shrink-0">
                    {c.ratified} ({c.pct.toFixed(0)}%)
                  </span>
                </div>
                <div className="w-full h-2 rounded-full overflow-hidden" style={{ backgroundColor: 'var(--surface-muted)' }}>
                  <div className="h-full rounded-full" style={{ width: `${c.pct}%`, backgroundColor: 'var(--success)' }} />
                </div>
              </button>
            ))}
          </div>
        </div>

        <div
          className="rounded-xl border p-4 sm:p-5 space-y-3"
          style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}
        >
          <h3 className="text-sm sm:text-base font-semibold">10 Least Ratified Instruments (Click to Map)</h3>
          <div className="space-y-2">
            {lowConvs.map((c) => (
              <button
                key={c.i}
                onClick={() => onViewConvOnMap(c.i)}
                className="w-full text-left cursor-pointer hover:opacity-80"
              >
                <div className="flex justify-between text-xs mb-0.5">
                  <span className="truncate pr-2">
                    [{c.o}] {c.n}
                  </span>
                  <span className="font-mono tabular-nums shrink-0">
                    {c.ratified} ({c.pct.toFixed(1)}%)
                  </span>
                </div>
                <div className="w-full h-2 rounded-full overflow-hidden" style={{ backgroundColor: 'var(--surface-muted)' }}>
                  <div
                    className="h-full rounded-full"
                    style={{ width: `${Math.max(c.pct, 1)}%`, backgroundColor: 'var(--warning)' }}
                  />
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Denunciation Tracker */}
      <div
        className="rounded-xl border p-4 sm:p-5 space-y-3"
        style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}
      >
        <div>
          <h3 className="text-sm sm:text-base font-semibold">Denunciation Tracker (Click to Map)</h3>
          <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
            IMO treaties with formal denunciations as states transition to newer protocols (e.g., CLC 69 → CLC 92).
          </p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          {denConvs.map((c) => (
            <button
              key={c.i}
              onClick={() => onViewConvOnMap(c.i)}
              className="text-left p-3 rounded-lg border cursor-pointer hover:opacity-80"
              style={{ backgroundColor: 'var(--bg)', borderColor: 'var(--border)' }}
            >
              <div className="text-xs font-semibold truncate">{c.n}</div>
              <div className="flex items-baseline justify-between mt-1.5">
                <span className="text-lg font-semibold tabular-nums" style={{ color: 'var(--warning)' }}>
                  {c.denounced}{' '}
                  <span className="text-xs font-normal" style={{ color: 'var(--text-muted)' }}>
                    den.
                  </span>
                </span>
                <span className="text-xs tabular-nums" style={{ color: 'var(--text-muted)' }}>
                  {c.ratified} active
                </span>
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
