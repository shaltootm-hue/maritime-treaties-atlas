import React from 'react';

const CX = 530;
const CY = 185;
const R_OUTER = 148;
const R_INNER = 138;

function polar(cx, cy, r, deg) {
  const rad = ((deg - 90) * Math.PI) / 180;
  return {
    x: Number((cx + r * Math.cos(rad)).toFixed(2)),
    y: Number((cy + r * Math.sin(rad)).toFixed(2)),
  };
}

function buildStarPoints(angles, tipR, waistR, halfSpreadDeg) {
  return angles.map((deg) => {
    const tip = polar(CX, CY, tipR, deg);
    const left = polar(CX, CY, waistR, deg - halfSpreadDeg);
    const right = polar(CX, CY, waistR, deg + halfSpreadDeg);
    return {
      deg,
      leftPath: `M ${CX} ${CY} L ${tip.x} ${tip.y} L ${left.x} ${left.y} Z`,
      rightPath: `M ${CX} ${CY} L ${tip.x} ${tip.y} L ${right.x} ${right.y} Z`,
    };
  });
}

// 16-point Portolan rose geometry:
// 8 tertiary half-winds (drawn first), 4 secondary intercardinals, 4 primary cardinals (drawn on top)
const TERTIARY_POINTS = buildStarPoints(
  [22.5, 67.5, 112.5, 157.5, 202.5, 247.5, 292.5, 337.5],
  82,
  18,
  8.5
);
const SECONDARY_POINTS = buildStarPoints([45, 135, 225, 315], 112, 22, 10);
const PRIMARY_POINTS = buildStarPoints([0, 90, 180, 270], 136, 25, 11.25);

// 72 degree ticks around the outer graduated ring (every 5 degrees)
const DEGREE_TICKS = Array.from({ length: 72 }, (_, idx) => {
  const deg = idx * 5;
  const isCardinal = deg % 90 === 0;
  const isIntercardinal = deg % 45 === 0;
  const isFifteen = deg % 15 === 0;
  const innerR = isCardinal ? R_INNER - 4 : isIntercardinal ? R_INNER : isFifteen ? R_INNER + 3 : R_INNER + 6;
  const p1 = polar(CX, CY, innerR, deg);
  const p2 = polar(CX, CY, R_OUTER, deg);
  return { deg, x1: p1.x, y1: p1.y, x2: p2.x, y2: p2.y, strong: isIntercardinal };
});

// 16 radiating Portolan rhumb lines
const RHUMB_RAYS = Array.from({ length: 16 }, (_, idx) => {
  const deg = idx * 22.5;
  const start = polar(CX, CY, R_OUTER, deg);
  // Keep leftward rays shorter/softer so they stay clear of the headline
  const isLeftward = deg > 200 && deg < 340;
  const len = isLeftward ? 320 : 520;
  const end = polar(CX, CY, R_OUTER + len, deg);
  return {
    deg,
    x1: start.x,
    y1: start.y,
    x2: end.x,
    y2: end.y,
    isLeftward,
    isMajor: deg % 45 === 0,
  };
});

// Secondary Portolan wind-rose intersection nodes along the rhumb network
const SECONDARY_NODES = [
  { deg: 247.5, dist: 235, rays: [0, 45, 90, 135, 180, 225, 270, 315], rayLen: 115 },
  { deg: 202.5, dist: 205, rays: [0, 67.5, 135, 202.5, 270, 315], rayLen: 105 },
  { deg: 135, dist: 195, rays: [0, 45, 90, 180, 225, 270], rayLen: 120 },
  { deg: 315, dist: 185, rays: [0, 45, 90, 135, 180, 270], rayLen: 95 },
].map((node) => {
  const center = polar(CX, CY, node.dist, node.deg);
  return {
    ...node,
    x: center.x,
    y: center.y,
    lines: node.rays.map((rDeg) => {
      const p1 = polar(center.x, center.y, 12, rDeg);
      const p2 = polar(center.x, center.y, node.rayLen, rDeg);
      return { deg: rDeg, x1: p1.x, y1: p1.y, x2: p2.x, y2: p2.y };
    }),
  };
});

export default function PortolanCompassBackdrop({ exiting = false }) {
  const ink = 'var(--compass-ink, #0F1E2E)';
  const northTip = polar(CX, CY, R_OUTER + 9, 0);
  const northBaseL = polar(CX, CY, R_OUTER - 5, -3.4);
  const northBaseR = polar(CX, CY, R_OUTER - 5, 3.4);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none select-none absolute -top-6 -right-12 w-[260px] h-[210px] sm:-top-4 sm:-right-8 sm:w-[460px] sm:h-[320px] lg:top-0 lg:-right-6 lg:w-[760px] lg:h-[440px] opacity-65 sm:opacity-100"
    >
      <svg
        viewBox="0 0 760 440"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={`w-full h-full block ${exiting ? 'atlas-compass-exit' : ''}`}
        preserveAspectRatio="xMaxYMin meet"
      >
        <defs>
          {/* Crisp archival diagonal hatch for alternating compass rose facets */}
          <pattern
            id="portolan-hatch"
            width="4"
            height="4"
            patternUnits="userSpaceOnUse"
            patternTransform="rotate(45)"
          >
            <line x1="0" y1="0" x2="0" y2="4" stroke={ink} strokeWidth="0.9" strokeOpacity="0.65" />
          </pattern>
        </defs>

        {/* Radiating Portolan Rhumb Lines (subtle 0.14–0.18 opacity) */}
        <g>
          {RHUMB_RAYS.map((ray) => (
            <line
              key={ray.deg}
              x1={ray.x1}
              y1={ray.y1}
              x2={ray.x2}
              y2={ray.y2}
              stroke={ink}
              strokeWidth={ray.isMajor ? '1' : '0.75'}
              strokeOpacity={ray.isLeftward ? 0.11 : ray.isMajor ? 0.18 : 0.14}
            />
          ))}

          {/* Secondary Portolan Intersection Nodes & Cross-Rhumb Lines */}
          {SECONDARY_NODES.map((node, i) => (
            <g key={i} opacity={node.x < 340 ? 0.12 : 0.17}>
              {node.lines.map((l) => (
                <line
                  key={l.deg}
                  x1={l.x1}
                  y1={l.y1}
                  x2={l.x2}
                  y2={l.y2}
                  stroke={ink}
                  strokeWidth="0.75"
                />
              ))}
              <circle cx={node.x} cy={node.y} r="12" stroke={ink} strokeWidth="0.8" strokeDasharray="2 2.5" />
              <circle cx={node.x} cy={node.y} r="3.5" stroke={ink} strokeWidth="1" fill="var(--bg)" />
              <line x1={node.x - 8} y1={node.y} x2={node.x + 8} y2={node.y} stroke={ink} strokeWidth="0.8" />
              <line x1={node.x} y1={node.y - 8} x2={node.x} y2={node.y + 8} stroke={ink} strokeWidth="0.8" />
            </g>
          ))}
        </g>

        {/* Main 16-Point Portolan Compass Rose (0.25–0.28 legibility) */}
        <g opacity="0.26">
          {/* Concentric Degree Rings */}
          <circle cx={CX} cy={CY} r={R_OUTER + 5} stroke={ink} strokeWidth="0.75" strokeDasharray="3 4" />
          <circle cx={CX} cy={CY} r={R_OUTER} stroke={ink} strokeWidth="1" />
          <circle cx={CX} cy={CY} r={R_INNER} stroke={ink} strokeWidth="0.9" />
          <circle cx={CX} cy={CY} r="112" stroke={ink} strokeWidth="0.75" strokeDasharray="1.5 3.5" />
          <circle cx={CX} cy={CY} r="82" stroke={ink} strokeWidth="0.75" />

          {/* Graduated Degree Ticks */}
          {DEGREE_TICKS.map((t) => (
            <line
              key={t.deg}
              x1={t.x1}
              y1={t.y1}
              x2={t.x2}
              y2={t.y2}
              stroke={ink}
              strokeWidth={t.strong ? '1' : '0.75'}
            />
          ))}

          {/* Tertiary 8 Half-Wind Points */}
          {TERTIARY_POINTS.map((pt) => (
            <g key={`t-${pt.deg}`}>
              <path d={pt.leftPath} fill="var(--bg)" stroke={ink} strokeWidth="0.85" />
              <path d={pt.rightPath} fill="url(#portolan-hatch)" stroke={ink} strokeWidth="0.85" />
            </g>
          ))}

          {/* Secondary 4 Intercardinal Points */}
          {SECONDARY_POINTS.map((pt) => (
            <g key={`s-${pt.deg}`}>
              <path d={pt.leftPath} fill="var(--bg)" stroke={ink} strokeWidth="0.95" />
              <path d={pt.rightPath} fill="url(#portolan-hatch)" stroke={ink} strokeWidth="0.95" />
            </g>
          ))}

          {/* Primary 4 Cardinal Points (N/E/S/W) */}
          {PRIMARY_POINTS.map((pt) => {
            const isNorth = pt.deg === 0;
            return (
              <g key={`p-${pt.deg}`}>
                <path d={pt.leftPath} fill="var(--bg)" stroke={ink} strokeWidth="1" />
                <path
                  d={pt.rightPath}
                  fill={isNorth ? 'none' : 'url(#portolan-hatch)'}
                  stroke={ink}
                  strokeWidth="1"
                />
              </g>
            );
          })}

          {/* Central Hub Rings */}
          <circle cx={CX} cy={CY} r="10" fill="var(--bg)" stroke={ink} strokeWidth="1" />
          <circle cx={CX} cy={CY} r="3.5" fill={ink} />

          {/* Cardinal Typography (E, S, W) */}
          <text
            x={CX + R_OUTER + 16}
            y={CY + 3.5}
            textAnchor="middle"
            fill={ink}
            fontSize="10"
            fontFamily="JetBrains Mono, monospace"
            fontWeight="600"
          >
            E
          </text>
          <text
            x={CX}
            y={CY + R_OUTER + 19}
            textAnchor="middle"
            fill={ink}
            fontSize="10"
            fontFamily="JetBrains Mono, monospace"
            fontWeight="600"
          >
            S
          </text>
          <text
            x={CX - R_OUTER - 16}
            y={CY + 3.5}
            textAnchor="middle"
            fill={ink}
            fontSize="10"
            fontFamily="JetBrains Mono, monospace"
            fontWeight="600"
          >
            W
          </text>
        </g>

        {/* Single Signal-Red (#C83E2B) North Pointer */}
        <g opacity="0.82">
          <path d={PRIMARY_POINTS[0].rightPath} fill="#C83E2B" stroke="#C83E2B" strokeWidth="1" />
          <path
            d={`M ${northTip.x} ${northTip.y} L ${northBaseL.x} ${northBaseL.y} L ${northBaseR.x} ${northBaseR.y} Z`}
            fill="#C83E2B"
          />
          <text
            x={CX}
            y={CY - R_OUTER - 14}
            textAnchor="middle"
            fill="#C83E2B"
            fontSize="11"
            fontFamily="JetBrains Mono, monospace"
            fontWeight="700"
          >
            N
          </text>
        </g>
      </svg>
    </div>
  );
}
