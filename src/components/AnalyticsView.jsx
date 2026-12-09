import React, { useState, useMemo } from 'react';
import { Check, Download, Link2, RotateCcw, X } from 'lucide-react';
import {
  CATEGORIES,
  CAT_COLORS,
  CONVENTIONS,
  ENTITIES,
  TOTAL_CONVS,
  TOTAL_DENUNCIATIONS,
  TOTAL_RATIFICATIONS,
  downloadCSV,
} from '../utils/maritimeStore';

export default function AnalyticsView({
  onJumpEntity,
  onViewConvOnMap,
  onCopyDeepLink,
  copiedLink = false,
}) {
  const [mustHave, setMustHave] = useState([0]); // UNCLOS 1982
  const [mustNot, setMustNot] = useState([3]); // BBNJ 2023
  const [denounced, setDenounced] = useState([]);

  const queryMatches = useMemo(() => {
    return ENTITIES.filter((e) => {
      for (const ci of mustHave) if (e.s[ci] !== 'x') return false;
      for (const ci of mustNot) if (e.s[ci] === 'x') return false;
      for (const ci of denounced) if (e.s[ci] !== 'd') return false;
      return true;
    }).sort((a, b) => a.name.localeCompare(b.name));
  }, [mustHave, mustNot, denounced]);

  const topEntity = useMemo(
    () => [...ENTITIES].sort((a, b) => b.ratified - a.ratified || a.name.localeCompare(b.name))[0],
    []
  );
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

  const kpiCells = [
    {
      label: 'Total Ratifications',
      value: TOTAL_RATIFICATIONS.toLocaleString(),
      sub: `across ${ENTITIES.length} entities`,
      accent: 'var(--success)',
    },
    {
      label: 'Active Treaties',
      value: String(TOTAL_CONVS),
      sub: '4 UN · 60 IMO',
      accent: 'var(--text)',
    },
    {
      label: 'Formal Denunciations',
      value: String(TOTAL_DENUNCIATIONS),
      sub: `${denConvs.length} instruments`,
      accent: 'var(--warning)',
    },
    {
      label: 'Highest Coverage',
      value: `${topEntity.ratified}/${TOTAL_CONVS}`,
      sub: `${topEntity.name} · ${topEntity.pct.toFixed(1)}%`,
      accent: 'var(--text)',
    },
  ];

  return (
    <div className="space-y-8 py-2">
      {/* Archival Header + 4-Cell Editorial KPI Strip */}
      <header className="space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div className="space-y-2 min-w-0">
            <div
              className="text-xs font-mono uppercase tracking-widest font-semibold"
              style={{ color: 'var(--primary)' }}
            >
              ANALYTICAL LEDGER · UN DOALOS &amp; IMO DATASET
            </div>
            <h1 className="serif-display text-3xl sm:text-4xl lg:text-[42px] font-bold leading-[1.08] tracking-tight">
              Query &amp; Global Statistics
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {onCopyDeepLink && (
              <button
                type="button"
                onClick={onCopyDeepLink}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-mono uppercase tracking-wider border cursor-pointer hover:opacity-85"
                style={{
                  backgroundColor: 'var(--surface)',
                  borderColor: copiedLink ? 'var(--success)' : 'var(--border)',
                  color: 'var(--text)',
                }}
              >
                {copiedLink ? (
                  <Check className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                ) : (
                  <Link2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                )}
                <span>{copiedLink ? 'Copied' : 'Share'}</span>
              </button>
            )}
            <button
              type="button"
              onClick={exportQueryCSV}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-mono uppercase tracking-wider border cursor-pointer hover:opacity-85"
              style={{
                backgroundColor: 'var(--surface)',
                borderColor: 'var(--border-strong)',
                color: 'var(--text)',
              }}
            >
              <Download className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>Export Matches CSV</span>
            </button>
          </div>
        </div>

        {/* 2px-Top-Bordered, 1px-Divided 4-Cell KPI Strip */}
        <div
          className="grid grid-cols-2 lg:grid-cols-4 border"
          style={{
            backgroundColor: 'var(--surface)',
            borderColor: 'var(--border)',
            borderTop: '2px solid var(--border-strong)',
          }}
        >
          {kpiCells.map((cell, i) => (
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
              <div className="mt-1.5 flex items-baseline gap-2 flex-wrap">
                <span
                  className="serif-display text-2xl sm:text-3xl font-bold tabular-nums"
                  style={{ color: cell.accent }}
                >
                  {cell.value}
                </span>
                <span className="text-xs font-mono" style={{ color: 'var(--text-muted)' }}>
                  {cell.sub}
                </span>
              </div>
            </div>
          ))}
        </div>
      </header>

      {/* Clean Cross-Treaty Query Builder */}
      <section
        aria-label="Cross-treaty query builder"
        className="border"
        style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}
      >
        <div
          className="px-4 py-3 border-b flex flex-col lg:flex-row lg:items-center justify-between gap-2.5"
          style={{ backgroundColor: 'var(--surface-muted)', borderColor: 'var(--border)' }}
        >
          <div>
            <h2 className="text-xs font-mono uppercase tracking-widest font-semibold">
              Cross-Treaty Query Builder (UN + IMO)
            </h2>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                setMustHave([0]);
                setMustNot([3]);
                setDenounced([]);
              }}
              className="px-2.5 py-1 text-[11px] font-mono uppercase tracking-wider border cursor-pointer hover:opacity-80"
              style={{ backgroundColor: 'var(--bg)', borderColor: 'var(--border)', color: 'var(--text)' }}
            >
              UNCLOS, not BBNJ
            </button>
            <button
              type="button"
              onClick={() => {
                setMustHave([6, 28]);
                setMustNot([0]);
                setDenounced([]);
              }}
              className="px-2.5 py-1 text-[11px] font-mono uppercase tracking-wider border cursor-pointer hover:opacity-80"
              style={{ backgroundColor: 'var(--bg)', borderColor: 'var(--border)', color: 'var(--text)' }}
            >
              SOLAS + MARPOL, not UNCLOS
            </button>
            <button
              type="button"
              onClick={() => {
                setMustHave([39]);
                setMustNot([]);
                setDenounced([37]);
              }}
              className="px-2.5 py-1 text-[11px] font-mono uppercase tracking-wider border cursor-pointer hover:opacity-80"
              style={{ backgroundColor: 'var(--bg)', borderColor: 'var(--border)', color: 'var(--text)' }}
            >
              CLC 69 Den. → CLC 92
            </button>
            <button
              type="button"
              onClick={() => {
                setMustHave([]);
                setMustNot([]);
                setDenounced([]);
              }}
              className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-mono uppercase tracking-wider border cursor-pointer hover:opacity-80"
              style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)', color: 'var(--text-muted)' }}
              title="Clear all query rules"
            >
              <RotateCcw className="w-3 h-3" aria-hidden="true" />
              <span>Clear</span>
            </button>
          </div>
        </div>

        {/* 3 Hairline-Divided Rule Columns */}
        <div
          className="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x border-b"
          style={{ borderColor: 'var(--border)' }}
        >
          {/* MUST HAVE */}
          <div className="p-4 space-y-2.5" style={{ borderColor: 'var(--border)' }}>
            <div className="text-[11px] font-mono uppercase tracking-wider font-semibold" style={{ color: 'var(--success)' }}>
              ● Must Have Ratified
            </div>
            <div className="flex flex-wrap gap-1.5 min-h-[26px]">
              {mustHave.map((ci) => (
                <span
                  key={ci}
                  className="inline-flex items-center gap-1.5 px-2 py-0.5 text-xs font-mono border"
                  style={{
                    backgroundColor: 'color-mix(in srgb, var(--success) 10%, var(--bg))',
                    borderColor: 'color-mix(in srgb, var(--success) 35%, transparent)',
                    color: 'var(--success)',
                  }}
                >
                  <span className="truncate max-w-[180px]">{CONVENTIONS[ci].n}</span>
                  <button
                    type="button"
                    onClick={() => setMustHave(mustHave.filter((x) => x !== ci))}
                    className="cursor-pointer hover:opacity-70"
                    aria-label={`Remove ${CONVENTIONS[ci].n}`}
                  >
                    <X className="w-3 h-3" aria-hidden="true" />
                  </button>
                </span>
              ))}
              {mustHave.length === 0 && (
                <span className="text-xs font-mono" style={{ color: 'var(--text-muted)' }}>
                  — None selected
                </span>
              )}
            </div>
            <select
              aria-label="Add required ratified treaty"
              value=""
              onChange={(e) => {
                if (e.target.value !== '') setMustHave([...mustHave, Number(e.target.value)]);
              }}
              className="w-full min-w-0 px-2.5 py-1.5 text-xs border"
              style={{ backgroundColor: 'var(--bg)', borderColor: 'var(--border)', color: 'var(--text)' }}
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
          <div className="p-4 space-y-2.5" style={{ borderColor: 'var(--border)' }}>
            <div className="text-[11px] font-mono uppercase tracking-wider font-semibold" style={{ color: 'var(--primary)' }}>
              ✕ Excluded (Not Party)
            </div>
            <div className="flex flex-wrap gap-1.5 min-h-[26px]">
              {mustNot.map((ci) => (
                <span
                  key={ci}
                  className="inline-flex items-center gap-1.5 px-2 py-0.5 text-xs font-mono border"
                  style={{
                    backgroundColor: 'color-mix(in srgb, var(--primary) 10%, var(--bg))',
                    borderColor: 'color-mix(in srgb, var(--primary) 35%, transparent)',
                    color: 'var(--primary)',
                  }}
                >
                  <span className="truncate max-w-[180px]">{CONVENTIONS[ci].n}</span>
                  <button
                    type="button"
                    onClick={() => setMustNot(mustNot.filter((x) => x !== ci))}
                    className="cursor-pointer hover:opacity-70"
                    aria-label={`Remove ${CONVENTIONS[ci].n}`}
                  >
                    <X className="w-3 h-3" aria-hidden="true" />
                  </button>
                </span>
              ))}
              {mustNot.length === 0 && (
                <span className="text-xs font-mono" style={{ color: 'var(--text-muted)' }}>
                  — None selected
                </span>
              )}
            </div>
            <select
              aria-label="Add excluded treaty"
              value=""
              onChange={(e) => {
                if (e.target.value !== '') setMustNot([...mustNot, Number(e.target.value)]);
              }}
              className="w-full min-w-0 px-2.5 py-1.5 text-xs border"
              style={{ backgroundColor: 'var(--bg)', borderColor: 'var(--border)', color: 'var(--text)' }}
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
          <div className="p-4 space-y-2.5" style={{ borderColor: 'var(--border)' }}>
            <div className="text-[11px] font-mono uppercase tracking-wider font-semibold" style={{ color: 'var(--warning)' }}>
              ● Formally Denounced
            </div>
            <div className="flex flex-wrap gap-1.5 min-h-[26px]">
              {denounced.map((ci) => (
                <span
                  key={ci}
                  className="inline-flex items-center gap-1.5 px-2 py-0.5 text-xs font-mono border"
                  style={{
                    backgroundColor: 'color-mix(in srgb, var(--warning) 12%, var(--bg))',
                    borderColor: 'color-mix(in srgb, var(--warning) 35%, transparent)',
                    color: 'var(--warning)',
                  }}
                >
                  <span className="truncate max-w-[180px]">{CONVENTIONS[ci].n}</span>
                  <button
                    type="button"
                    onClick={() => setDenounced(denounced.filter((x) => x !== ci))}
                    className="cursor-pointer hover:opacity-70"
                    aria-label={`Remove ${CONVENTIONS[ci].n}`}
                  >
                    <X className="w-3 h-3" aria-hidden="true" />
                  </button>
                </span>
              ))}
              {denounced.length === 0 && (
                <span className="text-xs font-mono" style={{ color: 'var(--text-muted)' }}>
                  — None selected
                </span>
              )}
            </div>
            <select
              aria-label="Add denounced treaty"
              value=""
              onChange={(e) => {
                if (e.target.value !== '') setDenounced([...denounced, Number(e.target.value)]);
              }}
              className="w-full min-w-0 px-2.5 py-1.5 text-xs border"
              style={{ backgroundColor: 'var(--bg)', borderColor: 'var(--border)', color: 'var(--text)' }}
            >
              <option value="">+ Add denounced treaty...</option>
              {denConvs
                .filter((c) => !denounced.includes(c.i))
                .map((c) => (
                  <option key={c.i} value={c.i}>
                    {c.n} ({c.denounced} den.)
                  </option>
                ))}
            </select>
          </div>
        </div>

        {/* Query Results Strip */}
        <div className="p-4 space-y-3">
          <div className="flex items-center justify-between gap-2 text-xs font-mono">
            <span>
              <strong className="text-sm tabular-nums" style={{ color: 'var(--primary)' }}>
                {queryMatches.length}
              </strong>{' '}
              MATCHING ENTITIES ({((queryMatches.length / ENTITIES.length) * 100).toFixed(1)}%)
            </span>
            <span style={{ color: 'var(--text-muted)' }}>CLICK ANY STATE TO OPEN DOSSIER</span>
          </div>
          <div className="flex flex-wrap gap-1.5 max-h-44 overflow-y-auto">
            {queryMatches.map((e) => (
              <button
                type="button"
                key={e.idx}
                onClick={() => onJumpEntity(e.idx)}
                className="px-2.5 py-1 text-xs font-mono border cursor-pointer transition-colors hover:bg-[var(--surface-muted)]"
                style={{ backgroundColor: 'var(--bg)', borderColor: 'var(--border)', color: 'var(--text)' }}
              >
                {e.name}
              </button>
            ))}
            {queryMatches.length === 0 && (
              <span className="text-xs font-mono" style={{ color: 'var(--text-muted)' }}>
                No entities match this combination of rules.
              </span>
            )}
          </div>
        </div>
      </section>

      {/* Domain Average Adoption */}
      <section
        aria-label="Average global adoption by maritime domain"
        className="border"
        style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}
      >
        <div
          className="px-4 py-2.5 border-b text-xs font-mono uppercase tracking-widest font-semibold"
          style={{ backgroundColor: 'var(--surface-muted)', borderColor: 'var(--border)', color: 'var(--text-muted)' }}
        >
          Average Global Adoption by Maritime Domain
        </div>
        <div className="p-4 sm:p-5 space-y-3.5">
          {catAvg.map((x) => (
            <div key={x.cat} className="space-y-1.5">
              <div className="flex justify-between gap-2 text-xs">
                <span className="font-medium">
                  {x.cat}{' '}
                  <span className="font-mono text-[11px]" style={{ color: 'var(--text-muted)' }}>
                    ({x.count} instruments)
                  </span>
                </span>
                <span className="font-mono tabular-nums shrink-0">{x.avg.toFixed(1)}%</span>
              </div>
              <div className="w-full h-2 overflow-hidden" style={{ backgroundColor: 'var(--surface-muted)' }}>
                <div className="h-full" style={{ width: `${x.avg}%`, backgroundColor: CAT_COLORS[x.cat] }} />
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Top 10 & Least 10 Rankings */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section
          className="border"
          style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}
        >
          <div
            className="px-4 py-2.5 border-b text-xs font-mono uppercase tracking-widest font-semibold"
            style={{ backgroundColor: 'var(--surface-muted)', borderColor: 'var(--border)', color: 'var(--text-muted)' }}
          >
            Top 10 Most Widely Ratified · Click to Map
          </div>
          <div className="divide-y" style={{ borderColor: 'var(--border)' }}>
            {topConvs.map((c, idx) => (
              <button
                type="button"
                key={c.i}
                onClick={() => onViewConvOnMap(c.i)}
                className="w-full text-left px-4 py-2.5 space-y-1.5 cursor-pointer transition-colors hover:bg-[var(--surface-muted)]/60"
                style={{ borderColor: 'var(--border)' }}
              >
                <div className="flex items-baseline justify-between gap-2 text-xs">
                  <span className="truncate font-medium">
                    <span className="font-mono mr-2" style={{ color: 'var(--text-muted)' }}>
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                    [{c.o}] {c.n}
                  </span>
                  <span className="font-mono tabular-nums shrink-0" style={{ color: 'var(--success)' }}>
                    {c.ratified} ({c.pct.toFixed(0)}%)
                  </span>
                </div>
                <div className="w-full h-1.5 overflow-hidden" style={{ backgroundColor: 'var(--surface-muted)' }}>
                  <div className="h-full" style={{ width: `${c.pct}%`, backgroundColor: 'var(--success)' }} />
                </div>
              </button>
            ))}
          </div>
        </section>

        <section
          className="border"
          style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}
        >
          <div
            className="px-4 py-2.5 border-b text-xs font-mono uppercase tracking-widest font-semibold"
            style={{ backgroundColor: 'var(--surface-muted)', borderColor: 'var(--border)', color: 'var(--text-muted)' }}
          >
            10 Least Ratified Instruments · Click to Map
          </div>
          <div className="divide-y" style={{ borderColor: 'var(--border)' }}>
            {lowConvs.map((c, idx) => (
              <button
                type="button"
                key={c.i}
                onClick={() => onViewConvOnMap(c.i)}
                className="w-full text-left px-4 py-2.5 space-y-1.5 cursor-pointer transition-colors hover:bg-[var(--surface-muted)]/60"
                style={{ borderColor: 'var(--border)' }}
              >
                <div className="flex items-baseline justify-between gap-2 text-xs">
                  <span className="truncate font-medium">
                    <span className="font-mono mr-2" style={{ color: 'var(--text-muted)' }}>
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                    [{c.o}] {c.n}
                  </span>
                  <span className="font-mono tabular-nums shrink-0" style={{ color: 'var(--warning)' }}>
                    {c.ratified} ({c.pct.toFixed(1)}%)
                  </span>
                </div>
                <div className="w-full h-1.5 overflow-hidden" style={{ backgroundColor: 'var(--surface-muted)' }}>
                  <div
                    className="h-full"
                    style={{ width: `${Math.max(c.pct, 1)}%`, backgroundColor: 'var(--warning)' }}
                  />
                </div>
              </button>
            ))}
          </div>
        </section>
      </div>

      {/* Denunciation Tracker Ledger */}
      <section
        aria-label="Denunciation tracker"
        className="border"
        style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}
      >
        <div
          className="px-4 py-2.5 border-b flex flex-col sm:flex-row sm:items-center justify-between gap-1"
          style={{ backgroundColor: 'var(--surface-muted)', borderColor: 'var(--border)' }}
        >
          <span className="text-xs font-mono uppercase tracking-widest font-semibold" style={{ color: 'var(--text-muted)' }}>
            Denunciation Tracker ({denConvs.length} Instruments) · Click to Map
          </span>
          <span className="text-[11px] font-mono" style={{ color: 'var(--text-muted)' }}>
            PROTOCOL MIGRATIONS &amp; FORMAL WITHDRAWALS
          </span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 border-collapse">
          {denConvs.map((c) => (
            <button
              type="button"
              key={c.i}
              onClick={() => onViewConvOnMap(c.i)}
              className="text-left p-4 border-b sm:border-r cursor-pointer transition-colors hover:bg-[var(--surface-muted)]/60"
              style={{ borderColor: 'var(--border)' }}
            >
              <div className="text-xs font-medium truncate">{c.n}</div>
              <div className="flex items-baseline justify-between mt-2">
                <span className="serif-display text-2xl font-bold tabular-nums" style={{ color: 'var(--warning)' }}>
                  {c.denounced}{' '}
                  <span className="text-[11px] font-mono font-normal" style={{ color: 'var(--text-muted)' }}>
                    den.
                  </span>
                </span>
                <span className="text-[11px] font-mono tabular-nums" style={{ color: 'var(--text-muted)' }}>
                  {c.ratified} active
                </span>
              </div>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
