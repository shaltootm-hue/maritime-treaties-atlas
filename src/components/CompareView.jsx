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
import { AgencyBadge } from './Badges';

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
    <div className="space-y-6">
      {/* Header */}
      <header className="space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div className="space-y-1.5 min-w-0">
            <div
              className="text-xs font-mono uppercase tracking-wide"
              style={{ color: 'var(--secondary)' }}
            >
              State Comparison · Side-by-Side Treaty Ledger
            </div>
            <h1 className="font-display text-3xl sm:text-4xl lg:text-[48px] font-bold leading-[1.1] tracking-tight">
              Compare States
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
              onClick={exportCSV}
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

        {/* Selected States & Presets Card */}
        <div className="folio-card p-4 space-y-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <span
              className="text-xs font-mono uppercase tracking-wide tabular-nums"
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
                  className="px-3 py-1 rounded-lg text-xs font-mono border cursor-pointer transition-colors hover:border-[var(--primary)]"
                  style={{
                    backgroundColor: 'var(--surface-low)',
                    borderColor: 'var(--border)',
                    color: 'var(--primary)',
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
                className="inline-flex items-center rounded-lg border min-w-0 max-w-full overflow-hidden"
                style={{ backgroundColor: 'var(--surface-low)', borderColor: 'var(--border)' }}
              >
                <select
                  aria-label={`Swap state ${slotIdx + 1}`}
                  value={e.idx}
                  onChange={(ev) => handleSwapState(slotIdx, ev.target.value)}
                  className="px-3 py-2 text-sm font-medium min-w-0 max-w-[190px] bg-transparent cursor-pointer"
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
                  className="px-2.5 py-2 border-l cursor-pointer hover:opacity-75"
                  style={{ borderColor: 'var(--border)', color: 'var(--text-muted)' }}
                  aria-label={`Remove ${e.name}`}
                  title={`Remove ${e.name}`}
                >
                  <X className="w-4 h-4" aria-hidden="true" />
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
                className="w-full sm:w-52 min-w-0 px-3 py-2 rounded-lg text-sm border"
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

        {/* Comparison Metrics Cards */}
        {selected.length > 0 && (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
            {selected.map((e) => (
              <a
                key={e.idx}
                href={`/state/${e.slug}/`}
                onClick={(ev) => {
                  if (ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.altKey || ev.button !== 0) return;
                  ev.preventDefault();
                  if (onJumpEntity) onJumpEntity(e.idx);
                }}
                className="folio-card text-left p-4 flex flex-col gap-1 cursor-pointer transition-colors hover:border-[var(--primary)] no-underline text-inherit"
                title={`Open ${e.name} full dossier`}
              >
                <span
                  className="text-xs font-mono uppercase truncate tabular-nums"
                  style={{ color: 'var(--text-muted)' }}
                >
                  #{e.rank} · {e.name}
                </span>
                <div className="flex items-baseline gap-1.5">
                  <span className="font-headline text-xl sm:text-2xl font-semibold tabular-nums">
                    {e.ratified}/{TOTAL_CONVS}
                  </span>
                  <span className="text-xs font-mono tabular-nums" style={{ color: 'var(--text-muted)' }}>
                    {e.pct.toFixed(1)}%
                  </span>
                </div>
              </a>
            ))}

            <div
              className="rounded-2xl border p-4 flex flex-col gap-1"
              style={{ backgroundColor: 'var(--surface-low)', borderColor: 'var(--border)' }}
            >
              <span className="text-xs font-mono uppercase" style={{ color: 'var(--primary)' }}>
                Shared
              </span>
              <div className="flex items-baseline gap-1.5">
                <span
                  className="font-headline text-xl sm:text-2xl font-semibold tabular-nums"
                  style={{ color: 'var(--primary)' }}
                >
                  {comparisonMetrics.shared}
                </span>
                <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
                  unanimous
                </span>
              </div>
            </div>

            <div
              className="rounded-2xl border p-4 flex flex-col gap-1"
              style={{ backgroundColor: 'var(--surface-low)', borderColor: 'var(--border)' }}
            >
              <span className="text-xs font-mono uppercase" style={{ color: 'var(--secondary)' }}>
                Divergences
              </span>
              <div className="flex items-baseline gap-1.5">
                <span
                  className="font-headline text-xl sm:text-2xl font-semibold tabular-nums"
                  style={{ color: comparisonMetrics.divergent > 0 ? 'var(--secondary)' : 'var(--text)' }}
                >
                  {comparisonMetrics.divergent}
                </span>
                <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
                  treaties
                </span>
              </div>
            </div>
          </div>
        )}
      </header>

      {/* Aligned Comparison Ledger */}
      <section aria-label="Aligned treaty comparison ledger" className="space-y-4">
        {/* Filter Bar */}
        <div
          className="sticky top-16 z-20 rounded-2xl border p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
          style={{ backgroundColor: 'var(--surface-low)', borderColor: 'var(--border)' }}
        >
          <div className="flex flex-wrap items-center gap-1.5">
            {[
              ['ALL', `All (${TOTAL_CONVS})`],
              ['SHARED', `Shared (${comparisonMetrics.shared})`],
              ['DIVERGENT', `Divergent (${comparisonMetrics.divergent})`],
              ['DENOUNCED', `Denounced (${comparisonMetrics.denouncedAny})`],
            ].map(([val, lbl]) => {
              const active = filterMode === val;
              return (
                <button
                  type="button"
                  key={val}
                  onClick={() => setFilterMode(val)}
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
              aria-label="Filter compared treaties by keyword"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter treaties by keyword..."
              className="w-full border-0 bg-transparent text-sm focus:outline-none py-0.5"
              style={{ color: 'var(--text)' }}
            />
          </div>
        </div>

        {selected.length === 0 ? (
          <div className="folio-card p-10 text-center text-sm font-mono" style={{ color: 'var(--text-muted)' }}>
            Add at least one state above to open the comparison ledger.
          </div>
        ) : totalVisibleRows === 0 ? (
          <div className="folio-card p-10 text-center text-sm font-mono" style={{ color: 'var(--text-muted)' }}>
            No treaties match this comparison filter.
          </div>
        ) : (
          <div className="folio-card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <caption className="sr-only">Side-by-side treaty comparison ledger</caption>
                <thead>
                  <tr
                    className="border-b text-xs font-mono uppercase"
                    style={{
                      backgroundColor: 'var(--surface-low)',
                      borderColor: 'var(--border)',
                      color: 'var(--text-muted)',
                    }}
                  >
                    <th
                      scope="col"
                      className="sticky-col px-4 py-3.5 font-bold min-w-[240px] border-r"
                      style={{ backgroundColor: 'var(--surface-low)', borderColor: 'var(--border)' }}
                    >
                      Instrument ({totalVisibleRows})
                    </th>
                    {selected.map((e) => (
                      <th
                        scope="col"
                        key={e.idx}
                        className="px-4 py-3.5 font-bold min-w-[140px] border-r last:border-r-0"
                        style={{ borderColor: 'var(--border)' }}
                      >
                        <div className="truncate max-w-[145px]" style={{ color: 'var(--text)' }}>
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
                          className="px-4 py-2 text-xs font-mono uppercase tracking-wide font-bold"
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
                          ? `In force ${meta.inForce}`
                          : meta.adopted || `${c.ratified} ${c.ratified === 1 ? 'party' : 'parties'}`;
                        return (
                          <tr
                            key={c.i}
                            className="border-b transition-colors hover:bg-[var(--surface-low)]"
                            style={{
                              borderColor: 'color-mix(in oklab, var(--border) 60%, transparent)',
                              backgroundColor: isDivergent
                                ? 'color-mix(in oklab, var(--accent-soft) 35%, var(--surface))'
                                : 'var(--surface)',
                            }}
                          >
                            <td
                              className="sticky-col px-4 py-3 border-r"
                              style={{
                                borderColor: 'color-mix(in oklab, var(--border) 60%, transparent)',
                                backgroundColor: isDivergent
                                  ? 'color-mix(in oklab, var(--accent-soft) 35%, var(--surface))'
                                  : 'var(--surface)',
                              }}
                            >
                              <a
                                href={`/treaty/${c.slug}/`}
                                onClick={(ev) => {
                                  if (ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.altKey || ev.button !== 0) return;
                                  ev.preventDefault();
                                  if (onJumpConvention) onJumpConvention(c.i);
                                }}
                                className="text-left group cursor-pointer block w-full no-underline text-inherit"
                              >
                                <div className="flex items-center gap-2 min-w-0">
                                  <AgencyBadge org={c.o} />
                                  <span className="font-headline text-sm font-semibold group-hover:underline">
                                    {c.n}
                                  </span>
                                </div>
                                <div
                                  className="text-[11px] font-mono mt-0.5 pl-10"
                                  style={{ color: 'var(--text-muted)' }}
                                >
                                  {dateStamp}
                                  {isDivergent ? ' · Divergent' : ''}
                                </div>
                              </a>
                            </td>
                            {selected.map((e) => {
                              const st = e.s[c.i];
                              return (
                                <td
                                  key={e.idx}
                                  className="px-4 py-3 text-xs font-mono whitespace-nowrap border-r last:border-r-0"
                                  style={{ borderColor: 'color-mix(in oklab, var(--border) 60%, transparent)' }}
                                >
                                  {st === 'x' ? (
                                    <span className="font-bold" style={{ color: 'var(--primary)' }}>
                                      ✓ Party
                                    </span>
                                  ) : st === 'd' ? (
                                    <span className="font-bold" style={{ color: 'var(--secondary)' }}>
                                      Denounced
                                    </span>
                                  ) : (
                                    <span style={{ color: 'var(--text-muted)' }}>— Not Party</span>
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
          </div>
        )}
      </section>
    </div>
  );
}
