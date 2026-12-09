import React, { useState, useMemo } from 'react';
import { Check, Download, Link2, Search, X } from 'lucide-react';
import {
  CATEGORIES,
  COMPARE_PRESETS,
  CONVENTIONS,
  ENTITIES,
  TOTAL_CONVS,
  downloadCSV,
  getTreatyMetadata,
} from '../utils/maritimeStore';

export default function CompareView({
  compareIds,
  setCompareIds,
  onJumpEntity,
  onJumpConvention,
  onCopyDeepLink,
  copiedLink = false,
}) {
  const [filterMode, setFilterMode] = useState('ALL');
  const [search, setSearch] = useState('');

  const selected = useMemo(
    () => compareIds.map((id) => ENTITIES[id]).filter(Boolean),
    [compareIds]
  );

  const sortedEntitiesAlpha = useMemo(
    () => [...ENTITIES].sort((a, b) => a.name.localeCompare(b.name)),
    []
  );

  const comparisonMetrics = useMemo(() => {
    if (selected.length < 2) {
      return { shared: 0, divergent: 0, denouncedAny: 0 };
    }
    let shared = 0;
    let divergent = 0;
    let denouncedAny = 0;
    for (const c of CONVENTIONS) {
      const vals = selected.map((e) => e.s[c.i]);
      if (vals.every((v) => v === 'x')) shared++;
      if (!vals.every((v) => v === vals[0])) divergent++;
      if (vals.some((v) => v === 'd')) denouncedAny++;
    }
    return { shared, divergent, denouncedAny };
  }, [selected]);

  const groupedRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return CATEGORIES.map((cat) => {
      const items = CONVENTIONS.filter((c) => {
        if (c.c !== cat) return false;
        if (q && !c.n.toLowerCase().includes(q) && !c.c.toLowerCase().includes(q) && c.o.toLowerCase() !== q) {
          return false;
        }
        if (selected.length >= 1) {
          const vals = selected.map((e) => e.s[c.i]);
          if (filterMode === 'SHARED' && !vals.every((v) => v === 'x')) return false;
          if (filterMode === 'DIVERGENT' && (selected.length < 2 || vals.every((v) => v === vals[0]))) {
            return false;
          }
          if (filterMode === 'DENOUNCED' && !vals.some((v) => v === 'd')) return false;
        }
        return true;
      });
      return { cat, items };
    }).filter((g) => g.items.length > 0);
  }, [selected, filterMode, search]);

  const totalVisibleRows = useMemo(
    () => groupedRows.reduce((sum, g) => sum + g.items.length, 0),
    [groupedRows]
  );

  function handleSwapState(slotIndex, nextIdx) {
    if (nextIdx === '') return;
    const num = Number(nextIdx);
    const next = [...compareIds];
    next[slotIndex] = num;
    // Deduplicate while preserving order
    setCompareIds([...new Set(next)]);
  }

  function exportCSV() {
    const flatRows = groupedRows.flatMap((g) => g.items);
    const csvRows = [['Agency', 'Instrument', 'Domain', ...selected.map((e) => e.name)]];
    flatRows.forEach((c) =>
      csvRows.push([
        c.o,
        c.n,
        c.c,
        ...selected.map((e) =>
          e.s[c.i] === 'x' ? 'Active Party' : e.s[c.i] === 'd' ? 'Denounced' : 'Non-Party'
        ),
      ])
    );
    downloadCSV('Maritime_Comparison.csv', csvRows);
  }

  return (
    <div className="space-y-8 py-2">
      {/* Archival Header */}
      <header className="space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div className="space-y-2 min-w-0">
            <div
              className="text-xs font-mono uppercase tracking-widest font-semibold"
              style={{ color: 'var(--primary)' }}
            >
              STATE COMPARISON · SIDE-BY-SIDE TREATY LEDGER
            </div>
            <h1 className="serif-display text-3xl sm:text-4xl lg:text-[42px] font-bold leading-[1.08] tracking-tight">
              Compare States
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
              onClick={exportCSV}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-mono uppercase tracking-wider border cursor-pointer hover:opacity-85"
              style={{
                backgroundColor: 'var(--surface)',
                borderColor: 'var(--border-strong)',
                color: 'var(--text)',
              }}
            >
              <Download className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>Export CSV</span>
            </button>
          </div>
        </div>

        {/* Hairline-Bordered State Selector Strip */}
        <div
          className="border p-3.5 space-y-3"
          style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}
        >
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-2 pb-2.5 border-b" style={{ borderColor: 'var(--border)' }}>
            <span
              className="text-[10px] font-mono uppercase tracking-widest font-semibold"
              style={{ color: 'var(--text-muted)' }}
            >
              Selected States ({selected.length}/5) · Presets
            </span>
            <div className="flex flex-wrap items-center gap-1.5">
              {COMPARE_PRESETS.map((p) => (
                <button
                  type="button"
                  key={p.label}
                  onClick={() => {
                    const ids = p.names
                      .map((n) => ENTITIES.find((e) => e.name === n)?.idx)
                      .filter((x) => x !== undefined);
                    setCompareIds(ids);
                  }}
                  className="px-2.5 py-1 text-[11px] font-mono uppercase tracking-wider border cursor-pointer transition-colors hover:bg-[var(--surface-muted)]"
                  style={{
                    backgroundColor: 'var(--bg)',
                    borderColor: 'var(--border)',
                    color: 'var(--text)',
                  }}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {selected.map((e, slotIdx) => (
              <div
                key={e.idx}
                className="inline-flex items-center border min-w-0 max-w-full"
                style={{ backgroundColor: 'var(--bg)', borderColor: 'var(--border-strong)' }}
              >
                <select
                  aria-label={`Swap state ${slotIdx + 1}`}
                  value={e.idx}
                  onChange={(ev) => handleSwapState(slotIdx, ev.target.value)}
                  className="px-2.5 py-1.5 text-xs font-medium min-w-0 max-w-[190px] bg-transparent cursor-pointer"
                  style={{ color: 'var(--text)' }}
                >
                  {sortedEntitiesAlpha
                    .filter((cand) => cand.idx === e.idx || !compareIds.includes(cand.idx))
                    .map((cand) => (
                      <option key={cand.idx} value={cand.idx}>
                        {cand.name}
                      </option>
                    ))}
                </select>
                <button
                  type="button"
                  onClick={() => setCompareIds(compareIds.filter((x) => x !== e.idx))}
                  className="px-2 py-1.5 border-l cursor-pointer hover:bg-[var(--surface-muted)]"
                  style={{ borderColor: 'var(--border)', color: 'var(--text-muted)' }}
                  aria-label={`Remove ${e.name}`}
                  title={`Remove ${e.name}`}
                >
                  <X className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            ))}

            {selected.length < 5 && (
              <select
                aria-label="Add state to comparison"
                value=""
                onChange={(ev) => {
                  if (ev.target.value !== '') setCompareIds([...compareIds, Number(ev.target.value)]);
                }}
                className="w-full sm:w-52 min-w-0 px-2.5 py-1.5 text-xs font-mono border"
                style={{
                  backgroundColor: 'var(--bg)',
                  borderColor: 'var(--border)',
                  color: 'var(--text)',
                }}
              >
                <option value="">+ Add state...</option>
                {sortedEntitiesAlpha
                  .filter((e) => !compareIds.includes(e.idx))
                  .map((e) => (
                    <option key={e.idx} value={e.idx}>
                      {e.name} ({e.ratified}/{TOTAL_CONVS})
                    </option>
                  ))}
              </select>
            )}
          </div>
        </div>

        {/* 2px-Top-Bordered, 1px-Divided Comparison Summary Strip */}
        {selected.length > 0 && (
          <div
            className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 border"
            style={{
              backgroundColor: 'var(--surface)',
              borderColor: 'var(--border)',
              borderTop: '2px solid var(--border-strong)',
            }}
          >
            {selected.map((e, idx) => (
              <button
                type="button"
                key={e.idx}
                onClick={() => onJumpEntity && onJumpEntity(e.idx)}
                className={`text-left p-4 cursor-pointer transition-colors hover:bg-[var(--surface-muted)]/60 ${
                  idx > 0 ? 'border-l' : ''
                } ${idx >= 2 ? 'border-t md:border-t-0' : ''}`}
                style={{ borderColor: 'var(--border)' }}
                title={`Open ${e.name} full dossier`}
              >
                <div
                  className="text-[10px] font-mono uppercase tracking-wider truncate"
                  style={{ color: 'var(--text-muted)' }}
                >
                  #{e.rank} · {e.name}
                </div>
                <div className="mt-1.5 flex items-baseline gap-1.5">
                  <span className="serif-display text-2xl font-bold tabular-nums">
                    {e.ratified}/{TOTAL_CONVS}
                  </span>
                  <span className="text-xs font-mono tabular-nums" style={{ color: 'var(--text-muted)' }}>
                    {e.pct.toFixed(1)}%
                  </span>
                </div>
              </button>
            ))}

            <div
              className="p-4 border-t lg:border-t-0 lg:border-l"
              style={{ borderColor: 'var(--border)' }}
            >
              <div className="text-[10px] font-mono uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                Shared Ratifications
              </div>
              <div className="mt-1.5 flex items-baseline gap-1.5">
                <span className="serif-display text-2xl font-bold tabular-nums" style={{ color: 'var(--success)' }}>
                  {comparisonMetrics.shared}
                </span>
                <span className="text-xs font-mono" style={{ color: 'var(--text-muted)' }}>
                  unanimous
                </span>
              </div>
            </div>

            <div
              className="p-4 border-t border-l lg:border-t-0"
              style={{ borderColor: 'var(--border)' }}
            >
              <div className="text-[10px] font-mono uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                Divergences
              </div>
              <div className="mt-1.5 flex items-baseline gap-1.5">
                <span
                  className="serif-display text-2xl font-bold tabular-nums"
                  style={{ color: comparisonMetrics.divergent > 0 ? 'var(--warning)' : 'var(--text)' }}
                >
                  {comparisonMetrics.divergent}
                </span>
                <span className="text-xs font-mono" style={{ color: 'var(--text-muted)' }}>
                  treaties
                </span>
              </div>
            </div>
          </div>
        )}
      </header>

      {/* Aligned Comparison Ledger */}
      <section aria-label="Aligned treaty comparison ledger" className="space-y-4">
        {/* Sticky Segmented Filter Bar */}
        <div
          className="sticky top-[78px] z-20 border px-3 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
          style={{ backgroundColor: 'var(--bg)', borderColor: 'var(--border)' }}
        >
          <div
            className="flex max-w-full overflow-x-auto no-scrollbar border"
            style={{ borderColor: 'var(--border)' }}
          >
            {[
              ['ALL', `All (${TOTAL_CONVS})`],
              ['SHARED', `Shared (${comparisonMetrics.shared})`],
              ['DIVERGENT', `Divergent (${comparisonMetrics.divergent})`],
              ['DENOUNCED', `Denounced (${comparisonMetrics.denouncedAny})`],
            ].map(([val, lbl], i) => {
              const active = filterMode === val;
              return (
                <button
                  type="button"
                  key={val}
                  onClick={() => setFilterMode(val)}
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
              aria-label="Filter compared treaties by keyword"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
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

        {selected.length === 0 ? (
          <div
            className="border p-10 text-center text-xs font-mono"
            style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)', color: 'var(--text-muted)' }}
          >
            Add at least one state above to open the comparison ledger.
          </div>
        ) : totalVisibleRows === 0 ? (
          <div
            className="border p-10 text-center text-xs font-mono"
            style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)', color: 'var(--text-muted)' }}
          >
            No treaties match this comparison filter.
          </div>
        ) : (
          <div
            className="border overflow-x-auto"
            style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}
          >
            <table className="w-full text-left border-collapse">
              <caption className="sr-only">Side-by-side treaty comparison ledger</caption>
              <thead>
                <tr
                  className="border-b text-[10px] font-mono uppercase tracking-widest"
                  style={{
                    backgroundColor: 'var(--surface-muted)',
                    borderColor: 'var(--border)',
                    color: 'var(--text-muted)',
                  }}
                >
                  <th
                    scope="col"
                    className="sticky-col px-4 py-2.5 font-semibold min-w-[240px] border-r"
                    style={{ backgroundColor: 'var(--surface-muted)', borderColor: 'var(--border)' }}
                  >
                    Instrument ({totalVisibleRows})
                  </th>
                  {selected.map((e) => (
                    <th
                      scope="col"
                      key={e.idx}
                      className="px-3 py-2.5 font-semibold min-w-[138px] border-r last:border-r-0"
                      style={{ borderColor: 'var(--border)' }}
                    >
                      <div className="truncate max-w-[140px]" style={{ color: 'var(--text)' }}>
                        {e.name}
                      </div>
                      <div className="tabular-nums font-normal mt-0.5">
                        {e.ratified}/{TOTAL_CONVS} · {e.pct.toFixed(0)}%
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {groupedRows.map((group) => (
                  <React.Fragment key={group.cat}>
                    <tr
                      className="border-y"
                      style={{ backgroundColor: 'var(--bg)', borderColor: 'var(--border)' }}
                    >
                      <th
                        colSpan={selected.length + 1}
                        scope="colgroup"
                        className="px-4 py-2 text-[10px] font-mono uppercase tracking-widest font-semibold"
                        style={{ color: 'var(--text-muted)' }}
                      >
                        {group.cat} ({group.items.length})
                      </th>
                    </tr>
                    {group.items.map((c) => {
                      const vals = selected.map((e) => e.s[c.i]);
                      const isDivergent = selected.length >= 2 && !vals.every((v) => v === vals[0]);
                      const meta = getTreatyMetadata(c);
                      const dateStamp = meta.inForce
                        ? `IN FORCE ${meta.inForce}`
                        : meta.adopted || `${c.ratified} PARTIES`;
                      return (
                        <tr
                          key={c.i}
                          className="border-b transition-colors hover:bg-[var(--surface-muted)]/60"
                          style={{
                            borderColor: 'var(--border)',
                            backgroundColor: isDivergent
                              ? 'color-mix(in srgb, var(--warning) 6%, var(--surface))'
                              : 'var(--surface)',
                          }}
                        >
                          <td
                            className="sticky-col px-4 py-2.5 border-r"
                            style={{
                              borderColor: 'var(--border)',
                              backgroundColor: isDivergent
                                ? 'color-mix(in srgb, var(--warning) 6%, var(--surface))'
                                : 'var(--surface)',
                            }}
                          >
                            <button
                              type="button"
                              onClick={() => onJumpConvention && onJumpConvention(c.i)}
                              className="text-left group cursor-pointer block w-full"
                            >
                              <div className="flex items-baseline gap-2 min-w-0">
                                <span
                                  className="text-[10px] font-mono uppercase px-1.5 py-0.5 border shrink-0"
                                  style={{
                                    borderColor: 'var(--border)',
                                    backgroundColor: 'var(--bg)',
                                    color: c.o === 'UN' ? 'var(--un-accent)' : 'var(--text-muted)',
                                  }}
                                >
                                  {c.o}
                                </span>
                                <span className="text-xs sm:text-sm font-medium group-hover:underline">
                                  {c.n}
                                </span>
                              </div>
                              <div
                                className="text-[10px] font-mono uppercase tracking-wider mt-0.5 pl-9"
                                style={{ color: 'var(--text-muted)' }}
                              >
                                {dateStamp}
                                {isDivergent ? ' · DIVERGENT' : ''}
                              </div>
                            </button>
                          </td>
                          {selected.map((e) => {
                            const st = e.s[c.i];
                            return (
                              <td
                                key={e.idx}
                                className="px-3 py-2.5 text-[11px] font-mono uppercase tracking-wider whitespace-nowrap border-r last:border-r-0"
                                style={{ borderColor: 'var(--border)' }}
                              >
                                {st === 'x' ? (
                                  <span className="font-semibold" style={{ color: 'var(--success)' }}>
                                    ● ACTIVE PARTY
                                  </span>
                                ) : st === 'd' ? (
                                  <span className="font-semibold" style={{ color: 'var(--warning)' }}>
                                    ● DENOUNCED
                                  </span>
                                ) : (
                                  <span style={{ color: 'var(--text-muted)' }}>— NON-PARTY</span>
                                )}
                              </td>
                            );
                          })}
                        </tr>
                      );
                    })}
                  </React.Fragment>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
