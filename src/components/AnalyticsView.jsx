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
      accent: 'var(--primary)',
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
      accent: 'var(--secondary)',
    },
    {
      label: 'Highest Coverage',
      value: `${topEntity.ratified}/${TOTAL_CONVS}`,
      sub: `${topEntity.name} · ${topEntity.pct.toFixed(1)}%`,
      accent: 'var(--primary)',
    },
  ];

  return (
    <div className="space-y-7">
      {/* Header + 4-Column Archive Stats Cards */}
      <header className="space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div className="space-y-1.5 min-w-0">
            <div
              className="text-xs font-mono uppercase tracking-wide"
              style={{ color: 'var(--secondary)' }}
            >
              Analytical Ledger · UN DOALOS &amp; IMO Dataset
            </div>
            <h1 className="font-display text-3xl sm:text-4xl lg:text-[42px] font-bold leading-[1.1] tracking-tight">
              Query &amp; Global Statistics
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {onCopyDeepLink && (
              <button
                type="button"
                onClick={onCopyDeepLink}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg text-sm font-bold border cursor-pointer transition-colors hover:opacity-85"
                style={{
                  backgroundColor: 'var(--surface)',
                  borderColor: copiedLink ? 'var(--success)' : 'var(--border)',
                  color: copiedLink ? 'var(--success)' : 'var(--primary)',
                }}
              >
                {copiedLink ? (
                  <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
                ) : (
                  <Link2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                )}
                <span>{copiedLink ? 'Copied' : 'Share'}</span>
              </button>
            )}
            <button
              type="button"
              onClick={exportQueryCSV}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg text-sm font-bold border cursor-pointer transition-colors hover:opacity-85"
              style={{
                backgroundColor: 'var(--surface)',
                borderColor: 'var(--border)',
                color: 'var(--primary)',
              }}
            >
              <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Export Matches CSV</span>
            </button>
          </div>
        </div>

        {/* 4-Column KPI Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {kpiCells.map((cell) => (
            <div key={cell.label} className="folio-card p-5 flex flex-col gap-1">
              <span className="text-xs font-mono uppercase" style={{ color: 'var(--text-muted)' }}>
                {cell.label}
              </span>
              <div className="flex items-baseline gap-2 flex-wrap">
                <span
                  className="font-headline text-2xl sm:text-3xl font-bold tabular-nums"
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

      {/* Cross-Treaty Query Builder */}
      <section aria-label="Cross-treaty query builder" className="folio-card overflow-hidden">
        <div
          className="px-5 py-3.5 border-b flex flex-col lg:flex-row lg:items-center justify-between gap-3"
          style={{ backgroundColor: 'var(--surface-low)', borderColor: 'var(--border)' }}
        >
          <h2 className="text-xs font-mono uppercase tracking-wide font-bold">
            Cross-Treaty Query Builder (UN + IMO)
          </h2>
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                setMustHave([0]);
                setMustNot([3]);
                setDenounced([]);
              }}
              className="px-3 py-1.5 rounded-lg text-xs font-mono border cursor-pointer transition-colors hover:border-[var(--primary)]"
              style={{
                backgroundColor: 'var(--surface-variant)',
                borderColor: 'transparent',
                color: 'var(--primary)',
              }}
            >
              UNCLOS, NOT BBNJ
            </button>
            <button
              type="button"
              onClick={() => {
                setMustHave([6, 28]);
                setMustNot([0]);
                setDenounced([]);
              }}
              className="px-3 py-1.5 rounded-lg text-xs font-mono border cursor-pointer transition-colors hover:border-[var(--primary)]"
              style={{
                backgroundColor: 'var(--surface)',
                borderColor: 'var(--border)',
                color: 'var(--text-muted)',
              }}
            >
              SOLAS + MARPOL, NOT UNCLOS
            </button>
            <button
              type="button"
              onClick={() => {
                setMustHave([39]);
                setMustNot([]);
                setDenounced([37]);
              }}
              className="px-3 py-1.5 rounded-lg text-xs font-mono border cursor-pointer transition-colors hover:border-[var(--primary)]"
              style={{
                backgroundColor: 'var(--surface)',
                borderColor: 'var(--border)',
                color: 'var(--text-muted)',
              }}
            >
              CLC 69 DEN. → CLC 92
            </button>
            <button
              type="button"
              onClick={() => {
                setMustHave([]);
                setMustNot([]);
                setDenounced([]);
              }}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-mono border cursor-pointer transition-colors hover:opacity-80"
              style={{
                backgroundColor: 'var(--surface)',
                borderColor: 'var(--border)',
                color: 'var(--secondary)',
              }}
              title="Clear all query rules"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Clear</span>
            </button>
          </div>
        </div>

        {/* 3 Rule Columns */}
        <div
          className="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x border-b"
          style={{ borderColor: 'var(--border)' }}
        >
          {/* MUST HAVE */}
          <div className="p-5 space-y-3" style={{ borderColor: 'var(--border)' }}>
            <div className="flex items-center gap-1.5 text-xs font-mono uppercase font-bold" style={{ color: 'var(--primary)' }}>
              <span className="w-2 h-2 rounded-full" style={{ backgroundColor: 'var(--primary)' }} aria-hidden="true" />
              <span>Must Have Ratified</span>
            </div>
            <div className="flex flex-wrap gap-1.5 min-h-[32px]">
              {mustHave.map((ci) => (
                <span
                  key={ci}
                  className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-mono"
                  style={{
                    backgroundColor: 'var(--surface-variant)',
                    color: 'var(--primary)',
                  }}
                >
                  <span className="truncate max-w-[190px]">{CONVENTIONS[ci].n}</span>
                  <button
                    type="button"
                    onClick={() => setMustHave(mustHave.filter((x) => x !== ci))}
                    className="cursor-pointer hover:opacity-70"
                    aria-label={`Remove ${CONVENTIONS[ci].n}`}
                  >
                    <X className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </span>
              ))}
              {mustHave.length === 0 && (
                <span className="text-xs font-mono py-1" style={{ color: 'var(--text-muted)' }}>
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
              className="w-full min-w-0 px-3 py-2 rounded-lg text-sm border"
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
          <div className="p-5 space-y-3" style={{ borderColor: 'var(--border)' }}>
            <div className="flex items-center gap-1.5 text-xs font-mono uppercase font-bold" style={{ color: 'var(--secondary)' }}>
              <span>✕ Excluded (Not Party)</span>
            </div>
            <div className="flex flex-wrap gap-1.5 min-h-[32px]">
              {mustNot.map((ci) => (
                <span
                  key={ci}
                  className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-mono"
                  style={{
                    backgroundColor: 'var(--accent-soft)',
                    color: 'var(--on-secondary-container)',
                  }}
                >
                  <span className="truncate max-w-[190px]">{CONVENTIONS[ci].n}</span>
                  <button
                    type="button"
                    onClick={() => setMustNot(mustNot.filter((x) => x !== ci))}
                    className="cursor-pointer hover:opacity-70"
                    aria-label={`Remove ${CONVENTIONS[ci].n}`}
                  >
                    <X className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </span>
              ))}
              {mustNot.length === 0 && (
                <span className="text-xs font-mono py-1" style={{ color: 'var(--text-muted)' }}>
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
              className="w-full min-w-0 px-3 py-2 rounded-lg text-sm border"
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
          <div className="p-5 space-y-3" style={{ borderColor: 'var(--border)' }}>
            <div className="flex items-center gap-1.5 text-xs font-mono uppercase font-bold" style={{ color: 'var(--text-muted)' }}>
              <span className="w-2 h-2 rounded-full" style={{ backgroundColor: 'var(--accent)' }} aria-hidden="true" />
              <span>Formally Denounced</span>
            </div>
            <div className="flex flex-wrap gap-1.5 min-h-[32px]">
              {denounced.map((ci) => (
                <span
                  key={ci}
                  className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-mono"
                  style={{
                    backgroundColor: 'var(--accent-soft)',
                    color: 'var(--on-secondary-container)',
                  }}
                >
                  <span className="truncate max-w-[190px]">{CONVENTIONS[ci].n}</span>
                  <button
                    type="button"
                    onClick={() => setDenounced(denounced.filter((x) => x !== ci))}
                    className="cursor-pointer hover:opacity-70"
                    aria-label={`Remove ${CONVENTIONS[ci].n}`}
                  >
                    <X className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </span>
              ))}
              {denounced.length === 0 && (
                <span className="text-xs font-mono py-1" style={{ color: 'var(--text-muted)' }}>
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
              className="w-full min-w-0 px-3 py-2 rounded-lg text-sm border"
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
        <div className="p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="font-headline text-xl font-bold tabular-nums" style={{ color: 'var(--secondary)' }}>
                {queryMatches.length}
              </span>
              <span className="font-mono text-xs uppercase tabular-nums" style={{ color: 'var(--text-muted)' }}>
                Matching Entities ({((queryMatches.length / ENTITIES.length) * 100).toFixed(1)}%)
              </span>
            </div>
            <span className="font-mono text-xs uppercase" style={{ color: 'var(--text-muted)' }}>
              Click any state to open dossier
            </span>
          </div>
          <div className="flex flex-wrap gap-2 max-h-48 overflow-y-auto">
            {queryMatches.map((e) => (
              <a
                key={e.idx}
                href={`/state/${e.slug}/`}
                onClick={(ev) => {
                  if (ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.altKey || ev.button !== 0) return;
                  ev.preventDefault();
                  onJumpEntity(e.idx);
                }}
                className="px-3.5 py-1.5 rounded-lg text-sm border cursor-pointer transition-colors hover:border-[var(--primary)] no-underline"
                style={{ backgroundColor: 'var(--bg)', borderColor: 'var(--border)', color: 'var(--text)' }}
              >
                {e.name}
              </a>
            ))}
            {queryMatches.length === 0 && (
              <span className="text-sm font-mono" style={{ color: 'var(--text-muted)' }}>
                No entities match this combination of rules.
              </span>
            )}
          </div>
        </div>
      </section>

      {/* Domain Average Adoption */}
      <section aria-label="Average global adoption by maritime domain" className="folio-card overflow-hidden">
        <div
          className="px-5 py-3 border-b text-xs font-mono uppercase tracking-wide font-bold"
          style={{ backgroundColor: 'var(--surface-low)', borderColor: 'var(--border)', color: 'var(--text)' }}
        >
          Average Global Adoption by Maritime Domain
        </div>
        <div className="p-5 space-y-4">
          {catAvg.map((x) => (
            <div key={x.cat} className="space-y-1.5">
              <div className="flex justify-between gap-2 text-sm">
                <span className="font-headline font-semibold">
                  {x.cat}{' '}
                  <span className="font-mono text-xs font-normal" style={{ color: 'var(--text-muted)' }}>
                    ({x.count} instruments)
                  </span>
                </span>
                <span className="font-mono text-xs tabular-nums shrink-0">{x.avg.toFixed(1)}%</span>
              </div>
              <div className="w-full h-2.5 rounded-full overflow-hidden" style={{ backgroundColor: 'var(--surface-high)' }}>
                <div className="h-full rounded-full" style={{ width: `${x.avg}%`, backgroundColor: CAT_COLORS[x.cat] }} />
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Top 10 & Least 10 Rankings */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="folio-card overflow-hidden">
          <div
            className="px-5 py-3 border-b text-xs font-mono uppercase tracking-wide font-bold"
            style={{ backgroundColor: 'var(--surface-low)', borderColor: 'var(--border)', color: 'var(--text)' }}
          >
            Top 10 Most Widely Ratified · Click to Map
          </div>
          <div className="divide-y" style={{ borderColor: 'var(--border)' }}>
            {topConvs.map((c, idx) => (
              <button
                type="button"
                key={c.i}
                onClick={() => onViewConvOnMap(c.i)}
                className="w-full text-left px-5 py-3 space-y-1.5 cursor-pointer transition-colors hover:bg-[var(--surface-low)]"
                style={{ borderColor: 'color-mix(in oklab, var(--border) 60%, transparent)' }}
              >
                <div className="flex items-baseline justify-between gap-2 text-sm">
                  <span className="truncate font-medium">
                    <span className="font-mono text-xs mr-2" style={{ color: 'var(--text-muted)' }}>
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                    [{c.o}] {c.n}
                  </span>
                  <span className="font-mono text-xs font-bold tabular-nums shrink-0" style={{ color: 'var(--primary)' }}>
                    {c.ratified} ({c.pct.toFixed(0)}%)
                  </span>
                </div>
                <div className="w-full h-2 rounded-full overflow-hidden" style={{ backgroundColor: 'var(--surface-high)' }}>
                  <div className="h-full rounded-full" style={{ width: `${c.pct}%`, backgroundColor: 'var(--primary-container)' }} />
                </div>
              </button>
            ))}
          </div>
        </section>

        <section className="folio-card overflow-hidden">
          <div
            className="px-5 py-3 border-b text-xs font-mono uppercase tracking-wide font-bold"
            style={{ backgroundColor: 'var(--surface-low)', borderColor: 'var(--border)', color: 'var(--text)' }}
          >
            10 Least Ratified Instruments · Click to Map
          </div>
          <div className="divide-y" style={{ borderColor: 'var(--border)' }}>
            {lowConvs.map((c, idx) => (
              <button
                type="button"
                key={c.i}
                onClick={() => onViewConvOnMap(c.i)}
                className="w-full text-left px-5 py-3 space-y-1.5 cursor-pointer transition-colors hover:bg-[var(--surface-low)]"
                style={{ borderColor: 'color-mix(in oklab, var(--border) 60%, transparent)' }}
              >
                <div className="flex items-baseline justify-between gap-2 text-sm">
                  <span className="truncate font-medium">
                    <span className="font-mono text-xs mr-2" style={{ color: 'var(--text-muted)' }}>
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                    [{c.o}] {c.n}
                  </span>
                  <span className="font-mono text-xs font-bold tabular-nums shrink-0" style={{ color: 'var(--secondary)' }}>
                    {c.ratified} ({c.pct.toFixed(1)}%)
                  </span>
                </div>
                <div className="w-full h-2 rounded-full overflow-hidden" style={{ backgroundColor: 'var(--surface-high)' }}>
                  <div
                    className="h-full rounded-full"
                    style={{ width: `${Math.max(c.pct, 1)}%`, backgroundColor: 'var(--accent)' }}
                  />
                </div>
              </button>
            ))}
          </div>
        </section>
      </div>

      {/* Denunciation Tracker Ledger */}
      <section aria-label="Denunciation tracker" className="folio-card overflow-hidden">
        <div
          className="px-5 py-3 border-b flex flex-col sm:flex-row sm:items-center justify-between gap-1"
          style={{ backgroundColor: 'var(--surface-low)', borderColor: 'var(--border)' }}
        >
          <span className="text-xs font-mono uppercase tracking-wide font-bold" style={{ color: 'var(--text)' }}>
            Denunciation Tracker ({denConvs.length} Instruments) · Click to Map
          </span>
          <span className="text-xs font-mono" style={{ color: 'var(--text-muted)' }}>
            Protocol Migrations &amp; Formal Withdrawals
          </span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
          {denConvs.map((c) => (
            <button
              type="button"
              key={c.i}
              onClick={() => onViewConvOnMap(c.i)}
              className="text-left p-4 border-b sm:border-r cursor-pointer transition-colors hover:bg-[var(--surface-low)]"
              style={{ borderColor: 'color-mix(in oklab, var(--border) 60%, transparent)' }}
            >
              <div className="font-headline text-sm font-semibold truncate">{c.n}</div>
              <div className="flex items-baseline justify-between mt-2">
                <span className="font-headline text-2xl font-bold tabular-nums" style={{ color: 'var(--secondary)' }}>
                  {c.denounced}{' '}
                  <span className="text-xs font-mono font-normal" style={{ color: 'var(--text-muted)' }}>
                    den.
                  </span>
                </span>
                <span className="text-xs font-mono tabular-nums" style={{ color: 'var(--text-muted)' }}>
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
