import React from 'react';
import mapData from '../data/worldMap.json';
import { ENTITIES } from '../utils/maritimeStore';

export default function HeroChartPreview({ onLaunchAtlas }) {
  return (
    <button
      type="button"
      onClick={onLaunchAtlas}
      aria-label="Open Interactive World Chart Atlas"
      className="group relative block w-full overflow-hidden rounded-xl border text-left cursor-pointer transition-colors"
      style={{
        backgroundColor: 'var(--bg)',
        borderColor: 'color-mix(in oklab, var(--border) 65%, transparent)',
      }}
    >
      <div className="relative w-full h-56 sm:h-72 lg:h-80 admiralty-grid-bg overflow-hidden">
        <svg
          viewBox="0 0 960 500"
          preserveAspectRatio="xMidYMid slice"
          className="w-full h-full block transition-transform duration-300 group-hover:scale-[1.015]"
          aria-hidden="true"
        >
          <path
            d={mapData.sphere}
            fill="var(--ocean-fill)"
            fillOpacity="0.85"
            stroke="var(--ocean-stroke)"
            strokeWidth="1"
          />
          <path
            d={mapData.graticule}
            fill="none"
            stroke="var(--ocean-stroke)"
            strokeOpacity="0.65"
            strokeWidth="0.6"
            strokeDasharray="2.5,2.5"
          />
          <g>
            {mapData.polygons.map((p, idx) => {
              const ent = p.i >= 0 ? ENTITIES[p.i] : null;
              const isParty = ent && ent.s[0] === 'x';
              return (
                <path
                  key={idx}
                  d={p.d}
                  fill={isParty ? 'var(--primary-container)' : 'var(--surface-high)'}
                  fillOpacity={isParty ? 0.88 : 0.9}
                  stroke="var(--bg)"
                  strokeWidth="0.65"
                />
              );
            })}
          </g>
        </svg>

        {/* Subtle hydrographic corner label */}
        <div
          className="absolute top-3 left-3 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-mono border"
          style={{
            backgroundColor: 'color-mix(in oklab, var(--surface) 92%, transparent)',
            borderColor: 'var(--border)',
            color: 'var(--text)',
          }}
        >
          <span
            className="w-2 h-2 rounded-full shrink-0"
            style={{ backgroundColor: 'var(--accent)' }}
            aria-hidden="true"
          />
          <span>UNCLOS 1982 · LIVE CHART</span>
        </div>

        <div
          className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-mono border transition-colors"
          style={{
            backgroundColor: 'color-mix(in oklab, var(--surface) 92%, transparent)',
            borderColor: 'var(--border)',
            color: 'var(--primary)',
          }}
        >
          <span>Open Full Atlas →</span>
        </div>
      </div>
    </button>
  );
}
