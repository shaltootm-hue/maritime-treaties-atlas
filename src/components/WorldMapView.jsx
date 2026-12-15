import React, { useState, useEffect, useRef, useMemo } from 'react';
import mapData from '../data/worldMap.json';
import {
  CATEGORIES,
  CAT_COLORS,
  CONVENTIONS,
  ENTITIES,
  PARTY_ELIGIBLE_COUNT,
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
  animateEnter = false,
}) {
  const [showPins, setShowPins] = useState(true);
  const [activeRegion, setActiveRegion] = useState('world');
  const [transform, setTransform] = useState({ k: 1, tx: 0, ty: 0 });
  const [tooltip, setTooltip] = useState(null);
  const [inspFilter, setInspFilter] = useState('ALL');
  const [inspSearch, setInspSearch] = useState('');

  const stageRef = useRef(null);
  const svgRef = useRef(null);
  const inspectorRef = useRef(null);
  const dragRef = useRef(null);
  const wasDraggingRef = useRef(false);

  const selectedEntity =
    mapEntityIdx !== null && ENTITIES[mapEntityIdx] ? ENTITIES[mapEntityIdx] : null;
  const currentConv = CONVENTIONS[mapConvIdx] || CONVENTIONS[0];

  useEffect(() => {
    if (mapEntityIdx === null) return;
    function handleKeyDown(e) {
      if (e.key === 'Escape') {
        setMapEntityIdx(null);
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [mapEntityIdx, setMapEntityIdx]);

  // On mobile/tablet (< 1024px), smoothly bring the stacked State Inspector into view when a country is tapped
  useEffect(() => {
    if (mapEntityIdx === null) return;
    if (typeof window === 'undefined' || window.innerWidth >= 1024) return;
    const prefersReduced =
      window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const frameId = window.requestAnimationFrame(() => {
      inspectorRef.current?.scrollIntoView({
        behavior: prefersReduced ? 'auto' : 'smooth',
        block: 'nearest',
      });
    });
    return () => window.cancelAnimationFrame(frameId);
  }, [mapEntityIdx]);

  const sortedEntitiesAlpha = useMemo(
    () => [...ENTITIES].sort((a, b) => a.name.localeCompare(b.name)),
    []
  );

  const featuredConvIndices = useMemo(
    () => new Set(QUICK_MAP_CONVENTIONS.map((q) => q.idx)),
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

  function clientToSvgPoint(clientX, clientY) {
    if (!svgRef.current) return { x: 480, y: 250 };
    const ctm = svgRef.current.getScreenCTM();
    if (ctm) {
      const pt = svgRef.current.createSVGPoint();
      pt.x = clientX;
      pt.y = clientY;
      const svgPt = pt.matrixTransform(ctm.inverse());
      return { x: svgPt.x, y: svgPt.y };
    }
    const rect = svgRef.current.getBoundingClientRect();
    return {
      x: ((clientX - rect.left) / rect.width) * 960,
      y: ((clientY - rect.top) / rect.height) * 500,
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

  // Restrict wheel zooming strictly to trackpad pinch-to-zoom (ctrlKey / metaKey)
  // so regular vertical scroll / mouse wheel scrolls the page normally.
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    function onWheel(e) {
      if (!(e.ctrlKey || e.metaKey)) return;
      e.preventDefault();
      const { x, y } = clientToSvgPoint(e.clientX, e.clientY);
      zoomBy(e.deltaY < 0 ? 1.25 : 0.8, x, y);
    }
    stage.addEventListener('wheel', onWheel, { passive: false });
    return () => stage.removeEventListener('wheel', onWheel);
  }, []);

  function handlePointerDown(e) {
    if (e.target.closest('button') || e.target.closest('input') || e.target.closest('select')) return;
    if (transform.k <= 1) return;
    if (dragRef.current) return;
    const startPt = clientToSvgPoint(e.clientX, e.clientY);
    dragRef.current = {
      pointerId: e.pointerId,
      clientX: e.clientX,
      clientY: e.clientY,
      sx: startPt.x,
      sy: startPt.y,
      otx: transform.tx,
      oty: transform.ty,
      moved: false,
    };
  }

  function handlePointerMove(e) {
    const drag = dragRef.current;
    if (!drag || !svgRef.current) return;
    if (drag.pointerId !== undefined && e.pointerId !== drag.pointerId) return;
    const clientDist = Math.hypot(e.clientX - drag.clientX, e.clientY - drag.clientY);
    if (clientDist > 6) {
      drag.moved = true;
    }
    if (!drag.moved) return;
    const curPt = clientToSvgPoint(e.clientX, e.clientY);
    const dx = curPt.x - drag.sx;
    const dy = curPt.y - drag.sy;
    const nextTx = drag.otx + dx;
    const nextTy = drag.oty + dy;
    setActiveRegion('');
    setTransform((prev) => clamp(prev.k, nextTx, nextTy));
  }

  function handlePointerUp(e) {
    const drag = dragRef.current;
    if (!drag) return;
    if (e && drag.pointerId !== undefined && e.pointerId !== drag.pointerId) return;
    if (drag.moved) {
      wasDraggingRef.current = true;
      window.setTimeout(() => {
        wasDraggingRef.current = false;
      }, 0);
    }
    dragRef.current = null;
  }

  function getFill(entityIdx) {
    if (entityIdx < 0 || !ENTITIES[entityIdx]) return { fill: 'var(--surface-high)', opacity: 0.7 };
    const ent = ENTITIES[entityIdx];
    if (mapMode === 'convention') {
      const ch = ent.s[mapConvIdx];
      if (ch === 'x') return { fill: 'var(--primary-container)', opacity: 0.88 };
      if (ch === 'd') return { fill: 'var(--accent)', opacity: 0.92 };
      return { fill: 'var(--surface-high)', opacity: 1 };
    }
    const st = getEntityDomainStats(ent, mapHeatmapCat);
    const p = st.pct;
    if (p === 0) return { fill: 'var(--surface-high)', opacity: 0.9 };
    if (p < 25) return { fill: 'var(--primary)', opacity: 0.25 };
    if (p < 50) return { fill: 'var(--primary)', opacity: 0.48 };
    if (p < 75) return { fill: 'var(--primary)', opacity: 0.72 };
    return { fill: 'var(--primary)', opacity: 0.96 };
  }

  function showTip(e, idx, isPin) {
    if (!stageRef.current || !ENTITIES[idx]) return;
    if (e.nativeEvent?.sourceCapabilities?.firesTouchEvents) return;
    const rect = stageRef.current.getBoundingClientRect();
    let x = e.clientX - rect.left + 12;
    let y = e.clientY - rect.top + 12;
    if (x + 230 > rect.width) x = Math.max(8, e.clientX - rect.left - 230);
    if (y + 95 > rect.height) y = Math.max(8, e.clientY - rect.top - 95);
    setTooltip({ idx, isPin, x, y });
  }

  const catStats = useMemo(
    () =>
      selectedEntity
        ? CATEGORIES.map((cat) => ({ cat, ...getEntityDomainStats(selectedEntity, cat) }))
        : [],
    [selectedEntity]
  );

  const inspConvs = useMemo(() => {
    if (!selectedEntity) return [];
    const q = inspSearch.trim().toLowerCase();
    return CONVENTIONS.filter((c) => {
      const ch = selectedEntity.s[c.i];
      if (inspFilter !== 'ALL' && ch !== inspFilter) return false;
      if (
        q &&
        !c.n.toLowerCase().includes(q) &&
        !c.title.toLowerCase().includes(q) &&
        !c.rawName.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [selectedEntity, inspFilter, inspSearch]);

  const strokeW = Math.max(0.25, 0.7 / transform.k);
  const selStrokeW = Math.max(0.9, 2.0 / transform.k);
  const pinR = Math.max(1.8, 3.6 / Math.sqrt(transform.k));
  const ringR = Math.max(2.8, 5.4 / Math.sqrt(transform.k));

  const treatySelectValue = featuredConvIndices.has(mapConvIdx)
    ? `featured:${mapConvIdx}`
    : String(mapConvIdx);

  return (
    <div className="space-y-3">
      {/* Consolidated Map Controls Toolbar */}
      <div
        role="toolbar"
        aria-label="Atlas map controls"
        className={`folio-card px-3 py-2.5 flex flex-wrap lg:flex-nowrap items-center gap-2.5 ${
          animateEnter ? 'atlas-toolbar-enter' : ''
        }`}
      >
        {/* Mode Segmented Toggle */}
        <div
          className="inline-flex rounded-lg p-1 border shrink-0 gap-1"
          style={{ backgroundColor: 'var(--surface-low)', borderColor: 'var(--border)' }}
        >
          <button
            type="button"
            onClick={() => setMapMode('convention')}
            aria-pressed={mapMode === 'convention'}
            className="px-3 py-1 rounded-md text-xs font-bold transition-colors cursor-pointer whitespace-nowrap"
            style={
              mapMode === 'convention'
                ? { backgroundColor: 'var(--primary)', color: 'var(--primary-fg)' }
                : { color: 'var(--text-muted)' }
            }
          >
            By Convention
          </button>
          <button
            type="button"
            onClick={() => setMapMode('heatmap')}
            aria-pressed={mapMode === 'heatmap'}
            className="px-3 py-1 rounded-md text-xs font-bold transition-colors cursor-pointer whitespace-nowrap"
            style={
              mapMode === 'heatmap'
                ? { backgroundColor: 'var(--primary)', color: 'var(--primary-fg)' }
                : { color: 'var(--text-muted)' }
            }
          >
            Coverage Heatmap
          </button>
        </div>

        {/* Treaty or Heatmap Domain Selector */}
        {mapMode === 'convention' ? (
          <select
            aria-label="Select convention"
            value={treatySelectValue}
            onChange={(e) => {
              const raw = e.target.value.replace(/^featured:/, '');
              setMapConvIdx(Number(raw));
            }}
            className="flex-1 min-w-[200px] px-3 py-1.5 rounded-lg text-xs sm:text-sm font-medium border"
            style={{
              backgroundColor: 'var(--bg)',
              borderColor: 'var(--border)',
              color: 'var(--text)',
            }}
          >
            <optgroup label="Featured Conventions">
              {QUICK_MAP_CONVENTIONS.map((q) => {
                const c = CONVENTIONS[q.idx];
                return (
                  <option key={`featured-${q.idx}`} value={`featured:${q.idx}`}>
                    ★ [{c.o}] {q.label} — {c.ratified} {c.ratified === 1 ? 'party' : 'parties'}
                    {c.denounced ? ` (${c.denounced} den.)` : ''}
                  </option>
                );
              })}
            </optgroup>
            {CATEGORIES.map((cat) => (
              <optgroup key={cat} label={cat}>
                {CONVENTIONS.filter((c) => c.c === cat).map((c) => (
                  <option key={c.i} value={String(c.i)}>
                    [{c.o}] {c.n} — {c.ratified} {c.ratified === 1 ? 'party' : 'parties'}
                    {c.denounced ? ` (${c.denounced} den.)` : ''}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        ) : (
          <select
            aria-label="Select coverage domain"
            value={mapHeatmapCat}
            onChange={(e) => setMapHeatmapCat(e.target.value)}
            className="flex-1 min-w-[200px] px-3 py-1.5 rounded-lg text-xs sm:text-sm font-medium border"
            style={{
              backgroundColor: 'var(--bg)',
              borderColor: 'var(--border)',
              color: 'var(--text)',
            }}
          >
            <option value="ALL">All {TOTAL_CONVS} Instruments (UN + IMO)</option>
            {CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        )}

        {/* Region Selector */}
        <select
          aria-label="Zoom to region"
          value={activeRegion}
          onChange={(e) => {
            const r = REGIONS.find((reg) => reg.id === e.target.value);
            if (r) {
              setActiveRegion(r.id);
              setTransform(clamp(r.k, r.tx, r.ty));
            }
          }}
          className="w-36 sm:w-40 px-2.5 py-1.5 rounded-lg text-xs border shrink-0"
          style={{
            backgroundColor: 'var(--bg)',
            borderColor: 'var(--border)',
            color: 'var(--text)',
          }}
        >
          {activeRegion === '' && (
            <option value="" disabled>
              Region: Custom
            </option>
          )}
          {REGIONS.map((r) => (
            <option key={r.id} value={r.id}>
              Region: {r.label}
            </option>
          ))}
        </select>

        {/* Inspect State Selector */}
        <select
          aria-label="Inspect a state"
          value={selectedEntity ? String(selectedEntity.idx) : ''}
          onChange={(e) => {
            if (e.target.value !== '') setMapEntityIdx(Number(e.target.value));
            else setMapEntityIdx(null);
          }}
          className="w-40 sm:w-44 px-2.5 py-1.5 rounded-lg text-xs border shrink-0"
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

        {/* Flag & Island Pins Toggle */}
        <label
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs border cursor-pointer select-none whitespace-nowrap shrink-0"
          style={{
            borderColor: 'var(--border)',
            backgroundColor: 'var(--bg)',
            color: 'var(--text-muted)',
          }}
        >
          <input
            type="checkbox"
            checked={showPins}
            onChange={(e) => setShowPins(e.target.checked)}
            className="cursor-pointer"
            style={{ accentColor: 'var(--primary)' }}
          />
          <span>Flag &amp; Island Pins</span>
        </label>
      </div>

      {/* Map + Inspector Grid — Sized to occupy >= 80% of desktop viewport height above the fold */}
      <div
        className={`grid grid-cols-1 lg:grid-cols-12 gap-4 lg:h-[calc(100dvh-160px)] lg:min-h-[620px] ${
          animateEnter ? 'atlas-canvas-enter' : ''
        }`}
      >
        <div
          className={`${
            selectedEntity ? 'lg:col-span-8' : 'lg:col-span-12'
          } folio-card overflow-hidden flex flex-col lg:h-full`}
        >
          {/* SVG Canvas */}
          <div
            ref={stageRef}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            onPointerLeave={(e) => {
              handlePointerUp(e);
              setTooltip(null);
            }}
            className="relative flex-1 w-full min-h-[360px] map-canvas admiralty-grid-bg overflow-hidden"
            style={{ touchAction: transform.k > 1 ? 'none' : 'pan-y' }}
          >
            <svg
              ref={svgRef}
              viewBox="0 0 960 500"
              preserveAspectRatio="xMidYMid meet"
              role="img"
              aria-label={
                mapMode === 'convention'
                  ? `World map showing ratification status for ${currentConv.n}`
                  : `World map showing ratification coverage heatmap for ${mapHeatmapCat}`
              }
              onClick={() => {
                if (wasDraggingRef.current) return;
                if (mapEntityIdx !== null) setMapEntityIdx(null);
              }}
              className="w-full h-full block"
            >
              <g transform={`translate(${transform.tx},${transform.ty}) scale(${transform.k})`}>
                <path
                  d={mapData.sphere}
                  fill="var(--ocean-fill)"
                  fillOpacity="0.8"
                  stroke="var(--ocean-stroke)"
                  strokeWidth={1 / transform.k}
                />
                <path
                  d={mapData.graticule}
                  fill="none"
                  stroke="var(--ocean-stroke)"
                  strokeOpacity="0.65"
                  strokeWidth={0.55 / transform.k}
                  strokeDasharray="2,2"
                />
                <g>
                  {mapData.polygons.map((p, idx) => {
                    const { fill, opacity } = getFill(p.i);
                    const isSel = mapEntityIdx !== null && p.i >= 0 && p.i === mapEntityIdx;
                    return (
                      <path
                        key={idx}
                        d={p.d}
                        className={p.i >= 0 ? 'country-path' : 'country-path unmatched'}
                        fill={fill}
                        fillOpacity={opacity}
                        stroke={isSel ? 'var(--accent)' : 'var(--bg)'}
                        strokeWidth={isSel ? selStrokeW : strokeW}
                        onMouseEnter={p.i >= 0 ? (e) => showTip(e, p.i, false) : undefined}
                        onMouseMove={p.i >= 0 ? (e) => showTip(e, p.i, false) : undefined}
                        onMouseLeave={p.i >= 0 ? () => setTooltip(null) : undefined}
                        onClick={
                          p.i >= 0
                            ? (e) => {
                                e.stopPropagation();
                                setTooltip(null);
                                if (!wasDraggingRef.current) setMapEntityIdx(p.i);
                              }
                            : undefined
                        }
                      />
                    );
                  })}
                </g>

                {showPins && (
                  <g>
                    {mapData.pins.map((pin) => {
                      const { fill, opacity } = getFill(pin.i);
                      const isSel = mapEntityIdx !== null && pin.i === mapEntityIdx;
                      return (
                        <g
                          key={pin.i}
                          onMouseEnter={(e) => showTip(e, pin.i, true)}
                          onMouseMove={(e) => showTip(e, pin.i, true)}
                          onMouseLeave={() => setTooltip(null)}
                          onClick={(e) => {
                            e.stopPropagation();
                            setTooltip(null);
                            if (!wasDraggingRef.current) setMapEntityIdx(pin.i);
                          }}
                        >
                          <circle
                            cx={pin.x}
                            cy={pin.y}
                            r={isSel ? ringR * 1.35 : ringR}
                            fill="var(--bg)"
                            fillOpacity="0.85"
                          />
                          <circle
                            cx={pin.x}
                            cy={pin.y}
                            r={isSel ? pinR * 1.35 : pinR}
                            className="pin-dot"
                            fill={fill}
                            fillOpacity={Math.max(0.88, opacity)}
                            stroke={isSel ? 'var(--accent)' : 'var(--bg)'}
                            strokeWidth={
                              isSel
                                ? Math.max(0.9, 1.6 / Math.sqrt(transform.k))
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
            {tooltip && ENTITIES[tooltip.idx] && (() => {
              const ent = ENTITIES[tooltip.idx];
              const ch = ent.s[mapConvIdx];
              const domSt = getEntityDomainStats(ent, mapHeatmapCat);
              return (
                <div
                  className="pointer-events-none absolute z-30 max-w-[240px] px-3 py-2.5 rounded-xl border text-xs"
                  style={{
                    left: tooltip.x,
                    top: tooltip.y,
                    backgroundColor: 'var(--surface)',
                    borderColor: 'var(--border)',
                    boxShadow: 'var(--card-shadow)',
                  }}
                >
                  <div className="font-headline font-semibold text-sm flex items-center gap-1.5">
                    <span>{ent.name}</span>
                    {tooltip.isPin && (
                      <span
                        className="px-1.5 py-0.5 rounded-full text-[10px] font-mono uppercase"
                        style={{
                          backgroundColor: 'var(--surface-low)',
                          color: 'var(--text-muted)',
                        }}
                      >
                        Pin
                      </span>
                    )}
                  </div>
                  {mapMode === 'convention' ? (
                    <>
                      <div className="mt-1">
                        {ch === 'x' ? (
                          <span className="font-bold" style={{ color: 'var(--primary)' }}>
                            ✓ Ratified / Acceded
                          </span>
                        ) : ch === 'd' ? (
                          <span className="font-bold" style={{ color: 'var(--secondary)' }}>
                            ✕ Denounced
                          </span>
                        ) : (
                          <span style={{ color: 'var(--text-muted)' }}>Not Party</span>
                        )}
                      </div>
                      <div className="mt-0.5 font-mono text-[11px] tabular-nums" style={{ color: 'var(--text-muted)' }}>
                        {ent.ratified}/{TOTAL_CONVS} total (UN: {ent.unRat}/4 · IMO: {ent.imoRat}/60)
                      </div>
                    </>
                  ) : (
                    <>
                      <div className="mt-1 font-bold tabular-nums" style={{ color: 'var(--primary)' }}>
                        {domSt.rat} / {domSt.total} ratified ({domSt.pct.toFixed(0)}%)
                      </div>
                      <div className="mt-0.5 text-[11px]" style={{ color: 'var(--text-muted)' }}>
                        {mapHeatmapCat === 'ALL' ? `Global Rank #${ent.rank}` : mapHeatmapCat}
                      </div>
                    </>
                  )}
                </div>
              );
            })()}

            {/* Legend (Bottom-Left) */}
            <div
              className="absolute bottom-3 left-3 z-20 px-3 py-1.5 rounded-lg border text-xs flex flex-wrap items-center gap-x-3.5 gap-y-1"
              style={{
                backgroundColor: 'color-mix(in oklab, var(--surface) 94%, transparent)',
                borderColor: 'var(--border)',
              }}
            >
              {mapMode === 'convention' ? (
                <>
                  <span className="inline-flex items-center gap-1.5">
                    <span
                      className="w-3 h-3 rounded-sm inline-block"
                      style={{ backgroundColor: 'var(--primary-container)' }}
                    />
                    Ratified
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span
                      className="w-3 h-3 rounded-sm inline-block"
                      style={{ backgroundColor: 'var(--accent)' }}
                    />
                    Denounced
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span
                      className="w-3 h-3 rounded-sm border inline-block"
                      style={{ backgroundColor: 'var(--surface-high)', borderColor: 'var(--border)' }}
                    />
                    Not Party
                  </span>
                  {selectedEntity && (
                    <span className="inline-flex items-center gap-1.5">
                      <span
                        className="w-3 h-3 rounded-sm border-2 inline-block"
                        style={{ borderColor: 'var(--accent)', backgroundColor: 'var(--primary-container)' }}
                      />
                      Selected: {selectedEntity.name}
                    </span>
                  )}
                </>
              ) : (
                <>
                  <span style={{ color: 'var(--text-muted)' }}>Coverage:</span>
                  {[
                    ['0%', 'var(--surface-high)', 1],
                    ['1–24%', 'var(--primary)', 0.25],
                    ['25–49%', 'var(--primary)', 0.48],
                    ['50–74%', 'var(--primary)', 0.72],
                    ['75%+', 'var(--primary)', 0.96],
                  ].map(([lbl, col, op]) => (
                    <span key={lbl} className="inline-flex items-center gap-1">
                      <span
                        className="w-2.5 h-2.5 rounded-sm inline-block"
                        style={{ backgroundColor: col, opacity: op }}
                      />
                      {lbl}
                    </span>
                  ))}
                </>
              )}
            </div>

            {/* Floating Zoom Controls (Bottom-Right) */}
            <div
              className="absolute bottom-3 right-3 z-20 inline-flex items-center rounded-lg border overflow-hidden text-xs font-mono"
              style={{
                borderColor: 'var(--border)',
                backgroundColor: 'color-mix(in oklab, var(--surface) 95%, transparent)',
              }}
            >
              <button
                type="button"
                onClick={() => zoomBy(1 / 1.4)}
                className="px-2.5 py-1.5 cursor-pointer hover:opacity-75"
                aria-label="Zoom out"
                title="Zoom out"
              >
                −
              </button>
              <button
                type="button"
                onClick={() => {
                  setActiveRegion('world');
                  setTransform({ k: 1, tx: 0, ty: 0 });
                }}
                className="px-2.5 py-1.5 cursor-pointer border-x tabular-nums hover:opacity-75"
                style={{ borderColor: 'var(--border)' }}
                aria-label="Reset zoom to 100%"
                title="Reset zoom"
              >
                {Math.round(transform.k * 100)}%
              </button>
              <button
                type="button"
                onClick={() => zoomBy(1.4)}
                className="px-2.5 py-1.5 cursor-pointer hover:opacity-75"
                aria-label="Zoom in"
                title="Zoom in"
              >
                +
              </button>
            </div>
          </div>

          {/* Bottom Summary Bar */}
          <div
            className="px-4 py-2.5 border-t flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs shrink-0"
            style={{ borderColor: 'var(--border)', backgroundColor: 'var(--surface)' }}
          >
            {mapMode === 'convention' ? (
              <>
                <div className="flex items-center gap-2 min-w-0">
                  <AgencyBadge org={currentConv.o} />
                  <span className="font-headline font-semibold text-sm truncate">{currentConv.n}</span>
                  <span className="font-mono font-bold shrink-0 tabular-nums" style={{ color: 'var(--primary)' }}>
                    {currentConv.ratified} ({currentConv.pct.toFixed(0)}%)
                  </span>
                  {currentConv.denounced > 0 && (
                    <span className="font-mono font-bold shrink-0 tabular-nums" style={{ color: 'var(--secondary)' }}>
                      · {currentConv.denounced} den.
                    </span>
                  )}
                </div>
                <div
                  className="w-full sm:w-44 h-2 rounded-full overflow-hidden flex shrink-0"
                  style={{ backgroundColor: 'var(--surface-high)' }}
                >
                  <div
                    className="h-full"
                    style={{
                      width: `${(currentConv.ratified / PARTY_ELIGIBLE_COUNT) * 100}%`,
                      backgroundColor: 'var(--primary-container)',
                    }}
                  />
                  <div
                    className="h-full"
                    style={{
                      width: `${(currentConv.denounced / PARTY_ELIGIBLE_COUNT) * 100}%`,
                      backgroundColor: 'var(--accent)',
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
                <div className="font-mono text-[11px]" style={{ color: 'var(--text-muted)' }}>
                  Pinch to zoom · Drag to pan · Click any country
                </div>
              </>
            )}
          </div>
        </div>

        {/* Right Country Inspector (On-Demand) */}
        {selectedEntity && (
          <aside
            ref={inspectorRef}
            aria-label="State inspection panel"
            className="lg:col-span-4 folio-card overflow-hidden flex flex-col lg:h-full atlas-inspector-enter"
          >
            <div className="p-4 border-b space-y-3 shrink-0" style={{ borderColor: 'var(--border)' }}>
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h1 className="font-headline text-xl font-semibold truncate">{selectedEntity.name}</h1>
                    <span
                      className="px-2 py-0.5 rounded-full text-xs font-mono font-bold tabular-nums"
                      style={{
                        backgroundColor: 'var(--accent-soft)',
                        color: 'var(--on-secondary-container)',
                      }}
                    >
                      #{selectedEntity.rank}
                    </span>
                  </div>
                  <div className="text-xs mt-0.5 tabular-nums" style={{ color: 'var(--text-muted)' }}>
                    <strong style={{ color: 'var(--text)' }}>
                      {selectedEntity.ratified}/{TOTAL_CONVS}
                    </strong>{' '}
                    ratified (UN: {selectedEntity.unRat}/4 · IMO: {selectedEntity.imoRat}/60)
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <a
                    href={`/state/${selectedEntity.slug}/`}
                    onClick={(ev) => {
                      if (ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.altKey || ev.button !== 0) return;
                      ev.preventDefault();
                      onOpenFullState(selectedEntity.idx);
                    }}
                    className="px-2.5 py-1.5 rounded-lg text-xs font-bold border shrink-0 cursor-pointer transition-colors hover:opacity-85 no-underline"
                    style={{
                      backgroundColor: 'var(--surface-low)',
                      borderColor: 'var(--border)',
                      color: 'var(--primary)',
                    }}
                  >
                    Full Profile →
                  </a>
                  <button
                    type="button"
                    onClick={() => setMapEntityIdx(null)}
                    aria-label="Close state inspector"
                    title="Close state inspector (Esc)"
                    className="w-8 h-8 inline-flex items-center justify-center rounded-lg text-sm font-mono border shrink-0 cursor-pointer transition-colors hover:opacity-80"
                    style={{
                      backgroundColor: 'var(--surface-low)',
                      borderColor: 'var(--border)',
                      color: 'var(--text)',
                    }}
                  >
                    ×
                  </button>
                </div>
              </div>

              {mapMode === 'convention' && (
                <div
                  className="p-3 rounded-xl border flex items-center justify-between gap-2"
                  style={{ backgroundColor: 'var(--surface-low)', borderColor: 'var(--border)' }}
                >
                  <div className="min-w-0">
                    <div className="text-[11px] font-mono flex items-center gap-1.5" style={{ color: 'var(--text-muted)' }}>
                      <AgencyBadge org={currentConv.o} />
                      <span>Mapped Treaty</span>
                    </div>
                    <div className="font-headline text-sm font-semibold truncate mt-0.5">{currentConv.short}</div>
                    <div className="text-[11px] leading-snug line-clamp-2 mt-0.5" style={{ color: 'var(--text-muted)' }}>
                      {currentConv.title}
                    </div>
                  </div>
                  <StatusBadge status={selectedEntity.s[mapConvIdx]} />
                </div>
              )}

              <div className="space-y-2 pt-1">
                {catStats.map((cs) => (
                  <div key={cs.cat} className="flex items-center gap-2 text-xs">
                    <span className="w-28 truncate" style={{ color: 'var(--text-muted)' }} title={cs.cat}>
                      {cs.cat}
                    </span>
                    <div
                      className="flex-1 h-2 rounded-full overflow-hidden"
                      style={{ backgroundColor: 'var(--surface-high)' }}
                    >
                      <div
                        className="h-full rounded-full"
                        style={{ width: `${cs.pct}%`, backgroundColor: CAT_COLORS[cs.cat] }}
                      />
                    </div>
                    <span className="w-10 text-right font-mono tabular-nums" style={{ color: 'var(--text)' }}>
                      {cs.rat}/{cs.total}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="p-3 border-b space-y-2 shrink-0" style={{ borderColor: 'var(--border)' }}>
              <div
                className="grid grid-cols-4 gap-1 p-1 rounded-lg border"
                style={{ backgroundColor: 'var(--surface-low)', borderColor: 'var(--border)' }}
              >
                {[
                  ['ALL', 'All'],
                  ['x', `✓ ${selectedEntity.ratified}`],
                  ['d', `d ${selectedEntity.denounced}`],
                  ['.', `· ${selectedEntity.notParty}`],
                ].map(([val, lbl]) => (
                  <button
                    type="button"
                    key={val}
                    onClick={() => setInspFilter(val)}
                    className="py-1.5 rounded-md text-xs font-mono font-bold cursor-pointer transition-colors tabular-nums"
                    style={
                      inspFilter === val
                        ? { backgroundColor: 'var(--primary)', color: 'var(--primary-fg)' }
                        : { color: 'var(--text-muted)' }
                    }
                  >
                    {lbl}
                  </button>
                ))}
              </div>
              <input
                type="search"
                aria-label="Filter treaties in inspector"
                value={inspSearch}
                onChange={(e) => setInspSearch(e.target.value)}
                placeholder="Filter treaties (click to map)..."
                className="w-full px-3 py-1.5 rounded-lg text-xs border"
                style={{ backgroundColor: 'var(--bg)', borderColor: 'var(--border)', color: 'var(--text)' }}
              />
            </div>

            <div className="flex-1 min-h-[240px] max-h-[420px] lg:min-h-0 lg:max-h-none overflow-y-auto p-2.5 space-y-1.5">
              {inspConvs.map((c) => {
                const ch = selectedEntity.s[c.i];
                const isMapped = mapMode === 'convention' && mapConvIdx === c.i;
                return (
                  <button
                    type="button"
                    key={c.i}
                    onClick={() => {
                      setMapMode('convention');
                      setMapConvIdx(c.i);
                    }}
                    className="w-full text-left px-3 py-2 rounded-lg border flex items-center justify-between gap-2 text-xs transition-colors cursor-pointer"
                    style={
                      isMapped
                        ? {
                            backgroundColor: 'var(--accent-soft)',
                            borderColor: 'color-mix(in oklab, var(--accent) 45%, transparent)',
                            color: 'var(--on-secondary-container)',
                            fontWeight: 700,
                          }
                        : {
                            backgroundColor: 'var(--surface-low)',
                            borderColor: 'color-mix(in oklab, var(--border) 60%, transparent)',
                            color: 'var(--text)',
                          }
                    }
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <AgencyBadge org={c.o} />
                      <span className="truncate">{c.n}</span>
                    </span>
                    <span className="shrink-0 w-5 text-center font-mono font-bold">
                      {ch === 'x' ? (
                        <span style={{ color: isMapped ? 'var(--on-secondary-container)' : 'var(--primary)' }}>✓</span>
                      ) : ch === 'd' ? (
                        <span style={{ color: 'var(--secondary)' }}>d</span>
                      ) : (
                        <span className="opacity-40">·</span>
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
        )}
      </div>
    </div>
  );
}
