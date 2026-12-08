import React, { useState, useRef, useMemo } from 'react';
import mapData from '../data/worldMap.json';
import {
  CATEGORIES,
  CAT_COLORS,
  CONVENTIONS,
  ENTITIES,
  QUICK_MAP_CONVENTIONS,
  REGIONS,
  TOTAL_CONVS,
  getEntityDomainStats,
} from '../utils/maritimeStore';
import { AgencyBadge, StatusBadge } from './Badges';

export default function WorldMapView({
  mapMode,
  setMapMode,
  mapConvIdx,
  setMapConvIdx,
  mapHeatmapCat,
  setMapHeatmapCat,
  mapEntityIdx,
  setMapEntityIdx,
  onOpenFullState,
}) {
  const [showPins, setShowPins] = useState(true);
  const [activeRegion, setActiveRegion] = useState('world');
  const [transform, setTransform] = useState({ k: 1, tx: 0, ty: 0 });
  const [tooltip, setTooltip] = useState(null);
  const [inspFilter, setInspFilter] = useState('ALL');
  const [inspSearch, setInspSearch] = useState('');

  const stageRef = useRef(null);
  const svgRef = useRef(null);
  const dragRef = useRef(null);

  const selectedEntity = ENTITIES[mapEntityIdx] || ENTITIES[0];
  const currentConv = CONVENTIONS[mapConvIdx] || CONVENTIONS[0];

  const sortedEntitiesAlpha = useMemo(
    () => [...ENTITIES].sort((a, b) => a.name.localeCompare(b.name)),
    []
  );

  function clamp(k, tx, ty) {
    if (k <= 1) return { k: 1, tx: 0, ty: 0 };
    return {
      k,
      tx: Math.min(0, Math.max(960 * (1 - k), tx)),
      ty: Math.min(0, Math.max(500 * (1 - k), ty)),
    };
  }

  function zoomBy(factor, cx = 480, cy = 250) {
    setTransform((prev) => {
      const nextK = Math.min(8, Math.max(1, prev.k * factor));
      const ratio = nextK / prev.k;
      const nextTx = cx - (cx - prev.tx) * ratio;
      const nextTy = cy - (cy - prev.ty) * ratio;
      if (nextK === 1) setActiveRegion('world');
      else setActiveRegion('');
      return clamp(nextK, nextTx, nextTy);
    });
  }

  function handleWheel(e) {
    e.preventDefault();
    if (!svgRef.current) return;
    const rect = svgRef.current.getBoundingClientRect();
    const cx = ((e.clientX - rect.left) / rect.width) * 960;
    const cy = ((e.clientY - rect.top) / rect.height) * 500;
    zoomBy(e.deltaY < 0 ? 1.25 : 0.8, cx, cy);
  }

  function handlePointerDown(e) {
    if (e.target.closest('button') || e.target.closest('input')) return;
    dragRef.current = {
      sx: e.clientX,
      sy: e.clientY,
      otx: transform.tx,
      oty: transform.ty,
    };
  }

  function handlePointerMove(e) {
    if (!dragRef.current || !svgRef.current) return;
    const rect = svgRef.current.getBoundingClientRect();
    const dx = ((e.clientX - dragRef.current.sx) / rect.width) * 960;
    const dy = ((e.clientY - dragRef.current.sy) / rect.height) * 500;
    setActiveRegion('');
    setTransform((prev) => clamp(prev.k, dragRef.current.otx + dx, dragRef.current.oty + dy));
  }

  function handlePointerUp() {
    dragRef.current = null;
  }

  function getFill(entityIdx) {
    if (entityIdx < 0) return { fill: 'var(--surface-muted)', opacity: 0.65 };
    const ent = ENTITIES[entityIdx];
    if (mapMode === 'convention') {
      const ch = ent.s[mapConvIdx];
      if (ch === 'x') return { fill: 'var(--success)', opacity: 0.85 };
      if (ch === 'd') return { fill: 'var(--warning)', opacity: 0.92 };
      return { fill: 'var(--surface-muted)', opacity: 1 };
    }
    const st = getEntityDomainStats(ent, mapHeatmapCat);
    const p = st.pct;
    if (p === 0) return { fill: 'var(--surface-muted)', opacity: 0.9 };
    if (p < 25) return { fill: 'var(--primary)', opacity: 0.25 };
    if (p < 50) return { fill: 'var(--primary)', opacity: 0.48 };
    if (p < 75) return { fill: 'var(--primary)', opacity: 0.72 };
    return { fill: 'var(--primary)', opacity: 0.96 };
  }

  function showTip(e, idx, isPin) {
    if (!stageRef.current) return;
    const rect = stageRef.current.getBoundingClientRect();
    let x = e.clientX - rect.left + 12;
    let y = e.clientY - rect.top + 12;
    if (x + 230 > rect.width) x = Math.max(8, e.clientX - rect.left - 230);
    if (y + 95 > rect.height) y = Math.max(8, e.clientY - rect.top - 95);
    setTooltip({ idx, isPin, x, y });
  }

  const catStats = useMemo(
    () => CATEGORIES.map((cat) => ({ cat, ...getEntityDomainStats(selectedEntity, cat) })),
    [selectedEntity]
  );

  const inspConvs = useMemo(() => {
    const q = inspSearch.trim().toLowerCase();
    return CONVENTIONS.filter((c) => {
      const ch = selectedEntity.s[c.i];
      if (inspFilter !== 'ALL' && ch !== inspFilter) return false;
      if (q && !c.n.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [selectedEntity, inspFilter, inspSearch]);

  const strokeW = Math.max(0.25, 0.7 / transform.k);
  const selStrokeW = Math.max(0.7, 1.8 / transform.k);
  const pinR = Math.max(1.8, 3.6 / Math.sqrt(transform.k));
  const ringR = Math.max(2.8, 5.4 / Math.sqrt(transform.k));

  return (
    <div className="space-y-3.5">
      {/* Controls Bar */}
      <div
        className="rounded-xs border p-3 sm:p-4 space-y-3"
        style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}
      >
        <div className="flex flex-col md:flex-row gap-2.5 md:items-center justify-between">
          <div
            className="inline-flex p-1 rounded-xs border self-start shrink-0"
            style={{ backgroundColor: 'var(--surface-muted)', borderColor: 'var(--border)' }}
          >
            <button
              onClick={() => setMapMode('convention')}
              className="px-3 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer"
              style={
                mapMode === 'convention'
                  ? { backgroundColor: 'var(--surface)', color: 'var(--text)' }
                  : { color: 'var(--text-muted)' }
              }
            >
              By Convention
            </button>
            <button
              onClick={() => setMapMode('heatmap')}
              className="px-3 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer"
              style={
                mapMode === 'heatmap'
                  ? { backgroundColor: 'var(--surface)', color: 'var(--text)' }
                  : { color: 'var(--text-muted)' }
              }
            >
              Coverage Heatmap
            </button>
          </div>

          {mapMode === 'convention' ? (
            <div className="flex-1 min-w-0 flex flex-col sm:flex-row gap-2">
              <select
                value={mapConvIdx}
                onChange={(e) => setMapConvIdx(Number(e.target.value))}
                className="flex-1 min-w-0 px-3 py-1.5 text-xs sm:text-sm font-medium rounded-xs border focus:outline-none"
                style={{
                  backgroundColor: 'var(--bg)',
                  borderColor: 'var(--border)',
                  color: 'var(--text)',
                }}
              >
                {CATEGORIES.map((cat) => (
                  <optgroup key={cat} label={cat}>
                    {CONVENTIONS.filter((c) => c.c === cat).map((c) => (
                      <option key={c.i} value={c.i}>
                        [{c.o}] {c.n} — {c.ratified} parties
                        {c.denounced ? ` (${c.denounced} den.)` : ''}
                      </option>
                    ))}
                  </optgroup>
                ))}
              </select>
              <select
                value=""
                onChange={(e) => {
                  if (e.target.value !== '') setMapEntityIdx(Number(e.target.value));
                }}
                className="sm:w-48 px-2.5 py-1.5 text-xs rounded-xs border"
                style={{
                  backgroundColor: 'var(--bg)',
                  borderColor: 'var(--border)',
                  color: 'var(--text)',
                }}
              >
                <option value="">Inspect a state...</option>
                {sortedEntitiesAlpha.map((e) => (
                  <option key={e.idx} value={e.idx}>
                    {e.name}
                  </option>
                ))}
              </select>
            </div>
          ) : (
            <div className="flex-1 min-w-0 flex flex-col sm:flex-row gap-2 sm:items-center justify-between">
              <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
                {['ALL', ...CATEGORIES].map((cat) => {
                  const active = mapHeatmapCat === cat;
                  return (
                    <button
                      key={cat}
                      onClick={() => setMapHeatmapCat(cat)}
                      className="px-2.5 py-1 text-xs rounded-md whitespace-nowrap cursor-pointer transition-colors"
                      style={
                        active
                          ? { backgroundColor: 'var(--primary)', color: 'var(--primary-fg)', fontWeight: 500 }
                          : { backgroundColor: 'var(--surface-muted)', color: 'var(--text-muted)' }
                      }
                    >
                      {cat === 'ALL' ? `All ${TOTAL_CONVS}` : cat}
                    </button>
                  );
                })}
              </div>
              <select
                value=""
                onChange={(e) => {
                  if (e.target.value !== '') setMapEntityIdx(Number(e.target.value));
                }}
                className="sm:w-44 px-2.5 py-1.5 text-xs rounded-xs border shrink-0"
                style={{
                  backgroundColor: 'var(--bg)',
                  borderColor: 'var(--border)',
                  color: 'var(--text)',
                }}
              >
                <option value="">Inspect a state...</option>
                {sortedEntitiesAlpha.map((e) => (
                  <option key={e.idx} value={e.idx}>
                    {e.name}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        {mapMode === 'convention' && (
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
            <span className="text-xs shrink-0 mr-1" style={{ color: 'var(--text-muted)' }}>
              Featured:
            </span>
            {QUICK_MAP_CONVENTIONS.map((q) => {
              const active = mapConvIdx === q.idx;
              return (
                <button
                  key={q.idx}
                  onClick={() => setMapConvIdx(q.idx)}
                  className="px-2.5 py-1 text-xs rounded-md whitespace-nowrap transition-colors cursor-pointer"
                  style={
                    active
                      ? { backgroundColor: 'var(--primary)', color: 'var(--primary-fg)', fontWeight: 500 }
                      : { backgroundColor: 'var(--surface-muted)', color: 'var(--text-muted)' }
                  }
                >
                  {q.label}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Map + Inspector */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        <div
          className="lg:col-span-8 rounded-xs border overflow-hidden flex flex-col"
          style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}
        >
          {/* Map Toolbar */}
          <div
            className="px-3 py-2 border-b flex flex-wrap items-center justify-between gap-2 text-xs"
            style={{ borderColor: 'var(--border)' }}
          >
            <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
              {REGIONS.map((r) => {
                const active = activeRegion === r.id;
                return (
                  <button
                    key={r.id}
                    onClick={() => {
                      setActiveRegion(r.id);
                      setTransform(clamp(r.k, r.tx, r.ty));
                    }}
                    className="px-2 py-1 rounded-md whitespace-nowrap transition-colors cursor-pointer"
                    style={
                      active
                        ? {
                            backgroundColor: 'color-mix(in srgb, var(--primary) 15%, transparent)',
                            color: 'var(--primary)',
                            fontWeight: 500,
                          }
                        : { color: 'var(--text-muted)' }
                    }
                  >
                    {r.label}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <label
                className="inline-flex items-center gap-1.5 text-xs cursor-pointer select-none"
                style={{ color: 'var(--text-muted)' }}
              >
                <input
                  type="checkbox"
                  checked={showPins}
                  onChange={(e) => setShowPins(e.target.checked)}
                  className="cursor-pointer"
                  style={{ accentColor: 'var(--primary)' }}
                />
                <span>Flag &amp; Island Pins (34)</span>
              </label>

              <div
                className="inline-flex items-center rounded-md border overflow-hidden"
                style={{ borderColor: 'var(--border)', backgroundColor: 'var(--bg)' }}
              >
                <button
                  onClick={() => zoomBy(1 / 1.4)}
                  className="px-2 py-1 cursor-pointer font-mono hover:opacity-80"
                  title="Zoom out"
                >
                  −
                </button>
                <button
                  onClick={() => {
                    setActiveRegion('world');
                    setTransform({ k: 1, tx: 0, ty: 0 });
                  }}
                  className="px-2 py-1 cursor-pointer border-x tabular-nums"
                  style={{ borderColor: 'var(--border)' }}
                  title="Reset zoom"
                >
                  {Math.round(transform.k * 100)}%
                </button>
                <button
                  onClick={() => zoomBy(1.4)}
                  className="px-2 py-1 cursor-pointer font-mono hover:opacity-80"
                  title="Zoom in"
                >
                  +
                </button>
              </div>
            </div>
          </div>

          {/* SVG Canvas */}
          <div
            ref={stageRef}
            onWheel={handleWheel}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerLeave={() => {
              handlePointerUp();
              setTooltip(null);
            }}
            className="relative w-full map-canvas overflow-hidden"
            style={{ aspectRatio: '960 / 500', backgroundColor: 'var(--bg)' }}
          >
            <svg ref={svgRef} viewBox="0 0 960 500" className="w-full h-full block">
              <defs>
                <pattern id="admiralty-grid" width="40" height="40" patternUnits="userSpaceOnUse">
                  <path
                    d="M 40 0 L 0 0 0 40"
                    fill="none"
                    stroke="var(--ocean-stroke)"
                    strokeWidth="0.6"
                    strokeOpacity="0.6"
                    strokeDasharray="2,3"
                  />
                </pattern>
              </defs>
              <rect width="960" height="500" fill="url(#admiralty-grid)" />
              <g transform={`translate(${transform.tx},${transform.ty}) scale(${transform.k})`}>
                <path
                  d={mapData.sphere}
                  fill="var(--ocean-fill)"
                  fillOpacity="0.72"
                  stroke="var(--ocean-stroke)"
                  strokeWidth={1 / transform.k}
                />
                <path
                  d={mapData.graticule}
                  fill="none"
                  stroke="var(--ocean-stroke)"
                  strokeOpacity="0.7"
                  strokeWidth={0.55 / transform.k}
                  strokeDasharray="2,2"
                />
                <g>
                  {mapData.polygons.map((p, idx) => {
                    const { fill, opacity } = getFill(p.i);
                    const isSel = p.i >= 0 && p.i === mapEntityIdx;
                    return (
                      <path
                        key={idx}
                        d={p.d}
                        className={p.i >= 0 ? 'country-path' : 'country-path unmatched'}
                        fill={fill}
                        fillOpacity={opacity}
                        stroke={isSel ? 'var(--text)' : 'var(--bg)'}
                        strokeWidth={isSel ? selStrokeW : strokeW}
                        onMouseEnter={p.i >= 0 ? (e) => showTip(e, p.i, false) : undefined}
                        onMouseMove={p.i >= 0 ? (e) => showTip(e, p.i, false) : undefined}
                        onMouseLeave={p.i >= 0 ? () => setTooltip(null) : undefined}
                        onClick={p.i >= 0 ? () => setMapEntityIdx(p.i) : undefined}
                      />
                    );
                  })}
                </g>

                {showPins && (
                  <g>
                    {mapData.pins.map((pin) => {
                      const { fill, opacity } = getFill(pin.i);
                      const isSel = pin.i === mapEntityIdx;
                      return (
                        <g
                          key={pin.i}
                          onMouseEnter={(e) => showTip(e, pin.i, true)}
                          onMouseMove={(e) => showTip(e, pin.i, true)}
                          onMouseLeave={() => setTooltip(null)}
                          onClick={() => setMapEntityIdx(pin.i)}
                        >
                          <circle
                            cx={pin.x}
                            cy={pin.y}
                            r={isSel ? ringR * 1.35 : ringR}
                            fill="var(--bg)"
                            fillOpacity="0.8"
                          />
                          <circle
                            cx={pin.x}
                            cy={pin.y}
                            r={isSel ? pinR * 1.35 : pinR}
                            className="pin-dot"
                            fill={fill}
                            fillOpacity={Math.max(0.88, opacity)}
                            stroke={isSel ? 'var(--text)' : 'var(--bg)'}
                            strokeWidth={
                              isSel
                                ? Math.max(0.8, 1.4 / Math.sqrt(transform.k))
                                : Math.max(0.4, 0.8 / Math.sqrt(transform.k))
                            }
                          />
                        </g>
                      );
                    })}
                  </g>
                )}
              </g>
            </svg>

            {/* Hover Tooltip */}
            {tooltip && (() => {
              const ent = ENTITIES[tooltip.idx];
              const ch = ent.s[mapConvIdx];
              const domSt = getEntityDomainStats(ent, mapHeatmapCat);
              return (
                <div
                  className="pointer-events-none absolute z-30 max-w-[240px] px-3 py-2 rounded-xs border shadow-lg text-xs"
                  style={{
                    left: tooltip.x,
                    top: tooltip.y,
                    backgroundColor: 'var(--surface)',
                    borderColor: 'var(--border)',
                  }}
                >
                  <div className="font-semibold flex items-center gap-1.5">
                    <span>{ent.name}</span>
                    {tooltip.isPin && (
                      <span
                        className="px-1 rounded text-[10px] font-normal"
                        style={{ backgroundColor: 'var(--surface-muted)', color: 'var(--text-muted)' }}
                      >
                        Pin
                      </span>
                    )}
                  </div>
                  {mapMode === 'convention' ? (
                    <>
                      <div className="mt-1">
                        {ch === 'x' ? (
                          <span className="font-semibold" style={{ color: 'var(--success)' }}>
                            ✓ Ratified / Acceded
                          </span>
                        ) : ch === 'd' ? (
                          <span className="font-semibold" style={{ color: 'var(--warning)' }}>
                            ✕ Denounced
                          </span>
                        ) : (
                          <span style={{ color: 'var(--text-muted)' }}>Not Party</span>
                        )}
                      </div>
                      <div className="mt-0.5" style={{ color: 'var(--text-muted)' }}>
                        {ent.ratified}/{TOTAL_CONVS} total (UN: {ent.unRat}/4 · IMO: {ent.imoRat}/60)
                      </div>
                    </>
                  ) : (
                    <>
                      <div className="mt-1 font-semibold tabular-nums" style={{ color: 'var(--primary)' }}>
                        {domSt.rat} / {domSt.total} ratified ({domSt.pct.toFixed(0)}%)
                      </div>
                      <div className="mt-0.5" style={{ color: 'var(--text-muted)' }}>
                        {mapHeatmapCat === 'ALL' ? `Global Rank #${ent.rank}` : mapHeatmapCat}
                      </div>
                    </>
                  )}
                </div>
              );
            })()}

            {/* Legend */}
            <div
              className="absolute bottom-2.5 left-2.5 z-20 px-2.5 py-1.5 rounded-xs border text-xs flex flex-wrap items-center gap-x-3 gap-y-1 backdrop-blur"
              style={{
                backgroundColor: 'color-mix(in srgb, var(--surface) 90%, transparent)',
                borderColor: 'var(--border)',
              }}
            >
              {mapMode === 'convention' ? (
                <>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-3 h-3 rounded-sm inline-block" style={{ backgroundColor: 'var(--success)' }} />
                    Ratified
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-3 h-3 rounded-sm inline-block" style={{ backgroundColor: 'var(--warning)' }} />
                    Denounced
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span
                      className="w-3 h-3 rounded-sm border inline-block"
                      style={{ backgroundColor: 'var(--surface-muted)', borderColor: 'var(--border)' }}
                    />
                    Not Party
                  </span>
                </>
              ) : (
                <>
                  <span style={{ color: 'var(--text-muted)' }}>Coverage:</span>
                  {[
                    ['0%', 'var(--surface-muted)', 1],
                    ['1–24%', 'var(--primary)', 0.25],
                    ['25–49%', 'var(--primary)', 0.48],
                    ['50–74%', 'var(--primary)', 0.72],
                    ['75%+', 'var(--primary)', 0.96],
                  ].map(([lbl, col, op]) => (
                    <span key={lbl} className="inline-flex items-center gap-1">
                      <span
                        className="w-3 h-3 rounded-sm inline-block"
                        style={{ backgroundColor: col, opacity: op }}
                      />
                      {lbl}
                    </span>
                  ))}
                </>
              )}
            </div>
          </div>

          {/* Bottom Summary Bar */}
          <div
            className="px-3.5 py-2.5 border-t flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
            style={{ borderColor: 'var(--border)' }}
          >
            {mapMode === 'convention' ? (
              <>
                <div className="flex items-center gap-2 min-w-0">
                  <AgencyBadge org={currentConv.o} />
                  <span className="font-medium truncate">{currentConv.n}</span>
                  <span className="font-semibold shrink-0 tabular-nums" style={{ color: 'var(--success)' }}>
                    {currentConv.ratified} ({currentConv.pct.toFixed(0)}%)
                  </span>
                  {currentConv.denounced > 0 && (
                    <span className="font-semibold shrink-0 tabular-nums" style={{ color: 'var(--warning)' }}>
                      · {currentConv.denounced} den.
                    </span>
                  )}
                </div>
                <div
                  className="w-full sm:w-44 h-2 rounded-full overflow-hidden flex shrink-0"
                  style={{ backgroundColor: 'var(--surface-muted)' }}
                >
                  <div
                    className="h-full"
                    style={{
                      width: `${(currentConv.ratified / ENTITIES.length) * 100}%`,
                      backgroundColor: 'var(--success)',
                    }}
                  />
                  <div
                    className="h-full"
                    style={{
                      width: `${(currentConv.denounced / ENTITIES.length) * 100}%`,
                      backgroundColor: 'var(--warning)',
                    }}
                  />
                </div>
              </>
            ) : (
              <>
                <div style={{ color: 'var(--text-muted)' }}>
                  Showing ratification intensity across{' '}
                  <strong style={{ color: 'var(--text)' }}>
                    {mapHeatmapCat === 'ALL' ? `All ${TOTAL_CONVS} Instruments` : mapHeatmapCat}
                  </strong>
                </div>
                <div style={{ color: 'var(--text-muted)' }}>Scroll to zoom · Drag to pan · Click any country</div>
              </>
            )}
          </div>
        </div>

        {/* Right Country Inspector */}
        <aside
          className="lg:col-span-4 rounded-xs border overflow-hidden flex flex-col"
          style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}
        >
          <div className="p-4 border-b space-y-3" style={{ borderColor: 'var(--border)' }}>
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <h2 className="text-base font-semibold truncate">{selectedEntity.name}</h2>
                  <span
                    className="px-1.5 py-0.5 text-xs rounded font-medium"
                    style={{
                      backgroundColor: 'color-mix(in srgb, var(--primary) 12%, transparent)',
                      color: 'var(--primary)',
                    }}
                  >
                    #{selectedEntity.rank}
                  </span>
                </div>
                <div className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
                  <strong style={{ color: 'var(--text)' }}>
                    {selectedEntity.ratified}/{TOTAL_CONVS}
                  </strong>{' '}
                  ratified (UN: {selectedEntity.unRat}/4 · IMO: {selectedEntity.imoRat}/60)
                </div>
              </div>
              <button
                onClick={() => onOpenFullState(selectedEntity.idx)}
                className="px-2 py-1 text-xs font-medium rounded-md border shrink-0 cursor-pointer hover:opacity-80"
                style={{ backgroundColor: 'var(--bg)', borderColor: 'var(--border)' }}
              >
                Full Profile →
              </button>
            </div>

            {mapMode === 'convention' && (
              <div
                className="p-2.5 rounded-xs border flex items-center justify-between gap-2"
                style={{ backgroundColor: 'var(--bg)', borderColor: 'var(--border)' }}
              >
                <div className="min-w-0">
                  <div className="text-xs flex items-center gap-1.5" style={{ color: 'var(--text-muted)' }}>
                    <AgencyBadge org={currentConv.o} />
                    <span>Mapped Treaty</span>
                  </div>
                  <div className="text-xs font-medium truncate mt-0.5">{currentConv.n}</div>
                </div>
                <StatusBadge status={selectedEntity.s[mapConvIdx]} />
              </div>
            )}

            <div className="space-y-1.5">
              {catStats.map((cs) => (
                <div key={cs.cat} className="flex items-center gap-2 text-xs">
                  <span className="w-28 truncate" style={{ color: 'var(--text-muted)' }} title={cs.cat}>
                    {cs.cat}
                  </span>
                  <div
                    className="flex-1 h-1.5 rounded-full overflow-hidden"
                    style={{ backgroundColor: 'var(--surface-muted)' }}
                  >
                    <div
                      className="h-full rounded-full"
                      style={{ width: `${cs.pct}%`, backgroundColor: CAT_COLORS[cs.cat] }}
                    />
                  </div>
                  <span className="w-9 text-right font-mono tabular-nums" style={{ color: 'var(--text-muted)' }}>
                    {cs.rat}/{cs.total}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="p-3 border-b space-y-2" style={{ borderColor: 'var(--border)' }}>
            <div className="flex items-center gap-1">
              {[
                ['ALL', 'All'],
                ['x', `✓ ${selectedEntity.ratified}`],
                ['d', `d ${selectedEntity.denounced}`],
                ['.', `· ${selectedEntity.notParty}`],
              ].map(([val, lbl]) => (
                <button
                  key={val}
                  onClick={() => setInspFilter(val)}
                  className="flex-1 px-2 py-1 text-xs font-medium rounded-md cursor-pointer"
                  style={
                    inspFilter === val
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
              value={inspSearch}
              onChange={(e) => setInspSearch(e.target.value)}
              placeholder="Filter treaties (click to map)..."
              className="w-full px-2.5 py-1.5 text-xs rounded-xs border focus:outline-none"
              style={{ backgroundColor: 'var(--bg)', borderColor: 'var(--border)', color: 'var(--text)' }}
            />
          </div>

          <div className="max-h-[290px] overflow-y-auto divide-y" style={{ borderColor: 'var(--border)' }}>
            {inspConvs.map((c) => {
              const ch = selectedEntity.s[c.i];
              const isMapped = mapMode === 'convention' && mapConvIdx === c.i;
              return (
                <button
                  key={c.i}
                  onClick={() => {
                    setMapMode('convention');
                    setMapConvIdx(c.i);
                  }}
                  className="w-full text-left px-3 py-2 flex items-center justify-between gap-2 text-xs transition-colors cursor-pointer"
                  style={
                    isMapped
                      ? {
                          backgroundColor: 'color-mix(in srgb, var(--primary) 10%, transparent)',
                          color: 'var(--primary)',
                          fontWeight: 500,
                          borderColor: 'var(--border)',
                        }
                      : { borderColor: 'var(--border)' }
                  }
                >
                  <span className="flex items-center gap-1.5 min-w-0">
                    <AgencyBadge org={c.o} />
                    <span className="truncate">{c.n}</span>
                  </span>
                  <span className="shrink-0 w-5 text-center font-semibold">
                    {ch === 'x' ? (
                      <span style={{ color: 'var(--success)' }}>✓</span>
                    ) : ch === 'd' ? (
                      <span style={{ color: 'var(--warning)' }}>d</span>
                    ) : (
                      <span className="opacity-35">·</span>
                    )}
                  </span>
                </button>
              );
            })}
            {inspConvs.length === 0 && (
              <div className="p-5 text-center text-xs" style={{ color: 'var(--text-muted)' }}>
                No treaties match.
              </div>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
