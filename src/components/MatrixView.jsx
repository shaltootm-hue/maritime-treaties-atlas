import React, { useState, useMemo } from 'react';
import { Check, Download, Link2, Search } from 'lucide-react';
import {
  CATEGORIES,
  CONVENTIONS,
  ENTITIES,
  TOTAL_CONVS,
  downloadCSV,
  getTreatyMetadata,
} from '../utils/maritimeStore';

const MATRIX_SHORT_CODES = {
  0: 'UNCLOS 82',
  1: 'PART XI 94',
  2: 'FISH STOCKS 95',
  3: 'BBNJ 23',
  4: 'IMO CONV 48',
  5: 'IMO AMD 21',
  6: 'SOLAS 74',
  7: 'SOLAS PROT 78',
  8: 'SOLAS PROT 88',
  9: 'SOLAS AGR 96',
  10: 'LOAD LINES 66',
  11: 'LOAD LINES 88',
  12: 'TONNAGE 69',
  13: 'COLREG 72',
  14: 'CSC 72',
  15: 'CSC AMD 93',
  16: 'SFV PROT 93',
  17: 'CAPE TOWN 12',
  18: 'STCW 78',
  19: 'STCW-F 95',
  20: 'SAR 79',
  21: 'STP 71',
  22: 'SPACE STP 73',
  23: 'IMSO 76',
  24: 'INMARSAT OA 76',
  25: 'IMSO AMD 06',
  26: 'IMSO AMD 08',
  27: 'FAL 65',
  28: 'MARPOL I/II',
  29: 'MARPOL III',
  30: 'MARPOL IV',
  31: 'MARPOL V',
  32: 'MARPOL VI',
  33: 'LONDON 72',
  34: 'LONDON PROT 96',
  35: 'INTERVENTION 69',
  36: 'INTERVENTION 73',
  37: 'CLC 69',
  38: 'CLC PROT 76',
  39: 'CLC PROT 92',
  40: 'FUND PROT 76',
  41: 'FUND PROT 92',
  42: 'FUND PROT 03',
  43: 'NUCLEAR 71',
  44: 'PAL 74',
  45: 'PAL PROT 76',
  46: 'PAL PROT 90',
  47: 'PAL PROT 02',
  48: 'LLMC 76',
  49: 'LLMC PROT 96',
  50: 'SUA 88',
  51: 'SUA PROT 88',
  52: 'SUA 2005',
  53: 'SUA PROT 05',
  54: 'SALVAGE 89',
  55: 'OPRC 90',
  56: 'HNS 96',
  57: 'HNS PROT 10',
  58: 'OPRC/HNS 00',
  59: 'BUNKERS 01',
  60: 'AFS 01',
  61: 'BWM 04',
  62: 'NAIROBI WRC 07',
  63: 'HONG KONG 09',
};

function shortCode(conv) {
  return MATRIX_SHORT_CODES[conv.i] || conv.n.toUpperCase();
}

export default function MatrixView({
  onJumpEntity,
  onViewConvOnMap,
  onCopyDeepLink,
  copiedLink = false,
}) {
  const [catFilter, setCatFilter] = useState('UN Law of the Sea');
  const [sortBy, setSortBy] = useState('ratified_desc');
  const [search, setSearch] = useState('');
  const [minRat, setMinRat] = useState(0);
  const [hoveredCell, setHoveredCell] = useState(null);

  const cols = useMemo(
    () => (catFilter === 'ALL' ? CONVENTIONS : CONVENTIONS.filter((c) => c.c === catFilter)),
    [catFilter]
  );

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = ENTITIES.filter(
      (e) => (!q || e.name.toLowerCase().includes(q)) && e.ratified >= minRat
    );
    if (sortBy === 'ratified_desc') list.sort((a, b) => b.ratified - a.ratified || a.name.localeCompare(b.name));
    else if (sortBy === 'ratified_asc') list.sort((a, b) => a.ratified - b.ratified || a.name.localeCompare(b.name));
    else if (sortBy === 'denounced_desc') list.sort((a, b) => b.denounced - a.denounced || b.ratified - a.ratified);
    else list.sort((a, b) => a.name.localeCompare(b.name));
    return list;
  }, [search, minRat, sortBy]);

  const activeInspection = useMemo(() => {
    if (!hoveredCell) return null;
    const ent = ENTITIES[hoveredCell.entityIdx];
    const conv = CONVENTIONS[hoveredCell.convIdx];
    if (!ent || !conv) return null;
    const st = ent.s[conv.i];
    const meta = getTreatyMetadata(conv);
    return {
      ent,
      conv,
      st,
      dateStamp: meta.inForce ? `IN FORCE ${meta.inForce}` : meta.adopted || `AS OF ${meta.asOf.toUpperCase()}`,
    };
  }, [hoveredCell]);

  function exportCSV() {
    const csvRows = [['Entity', 'Rank', 'Total Ratified', ...cols.map((c) => `[${c.o}] ${c.n}`)]];
    rows.forEach((e) =>
      csvRows.push([e.name, e.rank, e.ratified, ...cols.map((c) => (e.s[c.i] === '.' ? '' : e.s[c.i]))])
    );
    downloadCSV('Maritime_Matrix_Filtered.csv', csvRows);
  }

  return (
    <div className="space-y-5 py-2">
      {/* Archival Header */}
      <header className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="space-y-2 min-w-0">
          <div
            className="text-xs font-mono uppercase tracking-widest font-semibold"
            style={{ color: 'var(--primary)' }}
          >
            CROSS-REFERENCE LEDGER · {ENTITIES.length} ENTITIES × {TOTAL_CONVS} TREATIES
          </div>
          <h1 className="serif-display text-3xl sm:text-4xl lg:text-[42px] font-bold leading-[1.08] tracking-tight">
            Ratification Matrix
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
            <span>Export View CSV</span>
          </button>
        </div>
      </header>

      {/* Single Slim Compact Control Toolbar */}
      <div
        role="toolbar"
        aria-label="Matrix controls"
        className="border px-2.5 py-2 flex flex-wrap xl:flex-nowrap items-center gap-2"
        style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}
      >
        <div className="relative w-full sm:w-48 shrink-0">
          <Search
            className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
            style={{ color: 'var(--text-muted)' }}
            aria-hidden="true"
          />
          <input
            type="search"
            aria-label="Filter states in matrix"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter states..."
            className="w-full pl-8 pr-2.5 py-1 text-xs border"
            style={{ backgroundColor: 'var(--bg)', borderColor: 'var(--border)', color: 'var(--text)' }}
          />
        </div>

        <select
          aria-label="Filter treaty domain"
          value={catFilter}
          onChange={(e) => setCatFilter(e.target.value)}
          className="flex-1 min-w-[180px] px-2.5 py-1 text-xs font-medium border"
          style={{ backgroundColor: 'var(--bg)', borderColor: 'var(--border)', color: 'var(--text)' }}
        >
          <option value="ALL">Domain: All {TOTAL_CONVS} Instruments</option>
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>
              Domain: {c} ({CONVENTIONS.filter((x) => x.c === c).length})
            </option>
          ))}
        </select>

        <select
          aria-label="Sort states"
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value)}
          className="w-full sm:w-40 px-2 py-1 text-xs border shrink-0"
          style={{ backgroundColor: 'var(--bg)', borderColor: 'var(--border)', color: 'var(--text)' }}
        >
          <option value="ratified_desc">Sort: Most Ratified</option>
          <option value="name_asc">Sort: Name A–Z</option>
          <option value="ratified_asc">Sort: Least Ratified</option>
          <option value="denounced_desc">Sort: Denunciations</option>
        </select>

        <select
          aria-label="Minimum ratifications filter"
          value={minRat}
          onChange={(e) => setMinRat(Number(e.target.value))}
          className="w-full sm:w-36 px-2 py-1 text-xs font-mono border shrink-0"
          style={{ backgroundColor: 'var(--bg)', borderColor: 'var(--border)', color: 'var(--text)' }}
        >
          <option value={0}>Min: All (0+)</option>
          <option value={10}>Min: 10+</option>
          <option value={25}>Min: 25+</option>
          <option value={40}>Min: 40+</option>
          <option value={50}>Min: 50+</option>
        </select>

        {/* Compact Legend + Dimensions */}
        <div
          className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] font-mono shrink-0 ml-auto pl-1"
          style={{ color: 'var(--text-muted)' }}
        >
          <span className="inline-flex items-center gap-1">
            <span className="w-2.5 h-2.5 inline-block" style={{ backgroundColor: 'var(--success)' }} />
            Party
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="w-2.5 h-2.5 inline-block" style={{ backgroundColor: 'var(--warning)' }} />
            Denounced
          </span>
          <span className="inline-flex items-center gap-1">
            <span
              className="w-2.5 h-2.5 border inline-block"
              style={{ backgroundColor: 'var(--bg)', borderColor: 'var(--border)' }}
            />
            Non-Party
          </span>
          <span className="tabular-nums border-l pl-2.5" style={{ borderColor: 'var(--border)' }}>
            {rows.length}×{cols.length}
          </span>
        </div>
      </div>

      {/* Archival Cross-Reference Table */}
      <div
        className="border overflow-hidden"
        style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}
      >
        <div
          className="overflow-auto max-h-[540px]"
          onMouseLeave={() => setHoveredCell(null)}
        >
          <table className="w-full border-collapse text-xs">
            <caption className="sr-only">Maritime treaty ratification cross-reference matrix</caption>
            <thead
              className="sticky top-0 z-20 border-b"
              style={{ backgroundColor: 'var(--surface-muted)', borderColor: 'var(--border-strong)' }}
            >
              <tr>
                <th
                  scope="col"
                  className="sticky-col px-3 py-2.5 text-left text-[10px] font-mono uppercase tracking-widest font-semibold min-w-[210px] border-r z-30"
                  style={{ backgroundColor: 'var(--surface-muted)', borderColor: 'var(--border)', color: 'var(--text-muted)' }}
                >
                  State / Entity
                </th>
                <th
                  scope="col"
                  className="px-2.5 py-2.5 text-center text-[10px] font-mono uppercase tracking-widest font-semibold border-r whitespace-nowrap"
                  style={{ borderColor: 'var(--border)', color: 'var(--text-muted)' }}
                >
                  Total
                </th>
                {cols.map((c) => {
                  const isColHover = hoveredCell && hoveredCell.convIdx === c.i;
                  return (
                    <th
                      scope="col"
                      key={c.i}
                      onClick={() => onViewConvOnMap(c.i)}
                      className="px-2 pt-6 pb-2.5 align-bottom border-r cursor-pointer transition-colors"
                      style={{
                        borderColor: 'var(--border)',
                        backgroundColor: isColHover
                          ? 'color-mix(in srgb, var(--text) 10%, var(--surface-muted))'
                          : 'var(--surface-muted)',
                      }}
                      title={`[${c.o}] ${c.n} (${c.ratified} parties) — click to map`}
                    >
                      <div className="matrix-th text-[10px] font-mono uppercase tracking-wider font-medium mx-auto">
                        {shortCode(c)}
                      </div>
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody className="divide-y" style={{ borderColor: 'var(--border)' }}>
              {rows.map((e) => {
                const isRowHover = hoveredCell && hoveredCell.entityIdx === e.idx;
                return (
                  <tr
                    key={e.idx}
                    style={{
                      borderColor: 'var(--border)',
                      backgroundColor: isRowHover
                        ? 'color-mix(in srgb, var(--text) 5%, var(--surface))'
                        : 'var(--surface)',
                    }}
                  >
                    <td
                      onClick={() => onJumpEntity(e.idx)}
                      className="sticky-col px-3 py-1.5 border-r whitespace-nowrap cursor-pointer"
                      style={{
                        borderColor: 'var(--border)',
                        backgroundColor: isRowHover
                          ? 'color-mix(in srgb, var(--text) 6%, var(--surface))'
                          : 'var(--surface)',
                      }}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-medium hover:underline truncate max-w-[155px]">{e.name}</span>
                        <span className="text-[10px] font-mono tabular-nums" style={{ color: 'var(--text-muted)' }}>
                          #{e.rank}
                        </span>
                      </div>
                    </td>
                    <td
                      className="px-2.5 py-1.5 text-center font-mono tabular-nums border-r whitespace-nowrap"
                      style={{ color: 'var(--text-muted)', borderColor: 'var(--border)' }}
                    >
                      {e.ratified}/{TOTAL_CONVS}
                    </td>
                    {cols.map((c) => {
                      const ch = e.s[c.i];
                      const isColHover = hoveredCell && hoveredCell.convIdx === c.i;
                      const isExactCell = isRowHover && isColHover;
                      const meta = getTreatyMetadata(c);
                      const statusLabel =
                        ch === 'x' ? 'Active Party' : ch === 'd' ? 'Denounced' : 'Non-Party';
                      const dateInfo = meta.inForce ? `In force ${meta.inForce}` : meta.adopted || `As of ${meta.asOf}`;
                      return (
                        <td
                          key={c.i}
                          tabIndex={0}
                          onMouseEnter={() => setHoveredCell({ entityIdx: e.idx, convIdx: c.i })}
                          onFocus={() => setHoveredCell({ entityIdx: e.idx, convIdx: c.i })}
                          className="px-1.5 py-1.5 text-center border-r cursor-crosshair"
                          style={{
                            borderColor: 'var(--border)',
                            backgroundColor: isExactCell
                              ? 'color-mix(in srgb, var(--text) 14%, var(--surface))'
                              : isColHover
                                ? 'color-mix(in srgb, var(--text) 5%, var(--surface))'
                                : undefined,
                          }}
                          title={`${e.name} · ${c.n} — ${statusLabel} (${dateInfo})`}
                        >
                          {ch === 'x' ? (
                            <span
                              className="inline-block w-3 h-3 align-middle"
                              style={{ backgroundColor: 'var(--success)' }}
                              aria-label="Active party"
                            />
                          ) : ch === 'd' ? (
                            <span
                              className="inline-block w-3 h-3 align-middle"
                              style={{ backgroundColor: 'var(--warning)' }}
                              aria-label="Denounced"
                            />
                          ) : (
                            <span
                              className="inline-block w-2 h-2 border align-middle opacity-35"
                              style={{ borderColor: 'var(--border)', backgroundColor: 'var(--bg)' }}
                              aria-label="Non-party"
                            />
                          )}
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
              {rows.length === 0 && (
                <tr>
                  <td
                    colSpan={cols.length + 2}
                    className="p-8 text-center text-xs font-mono"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    No states match this matrix filter.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Live Crosshair Inspection Readout Bar */}
        <div
          className="px-3.5 py-2 border-t flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono"
          style={{
            backgroundColor: 'var(--bg)',
            borderColor: 'var(--border)',
            color: 'var(--text-muted)',
          }}
        >
          {activeInspection ? (
            <>
              <div className="flex flex-wrap items-center gap-2 min-w-0">
                <strong style={{ color: 'var(--text)' }}>{activeInspection.ent.name}</strong>
                <span>×</span>
                <span className="truncate" style={{ color: 'var(--text)' }}>
                  [{activeInspection.conv.o}] {activeInspection.conv.n}
                </span>
              </div>
              <div className="flex items-center gap-3 shrink-0">
                {activeInspection.st === 'x' ? (
                  <span className="font-semibold" style={{ color: 'var(--success)' }}>
                    ● ACTIVE PARTY
                  </span>
                ) : activeInspection.st === 'd' ? (
                  <span className="font-semibold" style={{ color: 'var(--warning)' }}>
                    ● DENOUNCED
                  </span>
                ) : (
                  <span>— NON-PARTY</span>
                )}
                <span>·</span>
                <span>{activeInspection.dateStamp}</span>
              </div>
            </>
          ) : (
            <span>HOVER OR FOCUS ANY CELL TO INSPECT INTERSECTION · CLICK A STATE OR TREATY HEADER TO DRILL IN</span>
          )}
        </div>
      </div>
    </div>
  );
}
