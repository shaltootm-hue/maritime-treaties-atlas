import React, { useState, useEffect } from 'react';
import {
  Globe,
  Flag,
  BookOpen,
  GitCompareArrows,
  Grid3X3,
  BarChart3,
  Download,
  Sun,
  Moon,
} from 'lucide-react';
import {
  CONVENTIONS,
  ENTITIES,
  META,
  TOTAL_CONVS,
  TOTAL_DENUNCIATIONS,
  TOTAL_RATIFICATIONS,
  downloadCSV,
} from './utils/maritimeStore';
import WorldMapView from './components/WorldMapView';
import StatesView from './components/StatesView';
import ConventionsView from './components/ConventionsView';
import CompareView from './components/CompareView';
import MatrixView from './components/MatrixView';
import AnalyticsView from './components/AnalyticsView';

const TABS = [
  { id: 'map', label: 'World Map', icon: Globe },
  { id: 'states', label: 'States', icon: Flag },
  { id: 'conventions', label: 'Conventions', icon: BookOpen },
  { id: 'compare', label: 'Compare States', icon: GitCompareArrows },
  { id: 'matrix', label: 'Interactive Matrix', icon: Grid3X3 },
  { id: 'analytics', label: 'Analytics & Query', icon: BarChart3 },
];

export default function App() {
  const [theme, setTheme] = useState(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('mta-theme');
      if (saved === 'dark' || saved === 'light') return saved;
      return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    }
    return 'light';
  });

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('mta-theme', theme);
  }, [theme]);

  const [tab, setTab] = useState('map');

  // Shared cross-tab navigation state
  const [mapMode, setMapMode] = useState('convention');
  const [mapConvIdx, setMapConvIdx] = useState(0); // UNCLOS 1982
  const [mapHeatmapCat, setMapHeatmapCat] = useState('ALL');
  const [mapEntityIdx, setMapEntityIdx] = useState(
    () => ENTITIES.find((e) => e.name === 'Norway')?.idx ?? 0
  );

  const [selectedEntityIdx, setSelectedEntityIdx] = useState(
    () => ENTITIES.find((e) => e.name === 'France')?.idx ?? 0
  );
  const [selectedConvIdx, setSelectedConvIdx] = useState(0);
  const [compareIds, setCompareIds] = useState(() =>
    ['Panama', 'Liberia', 'Marshall Islands', 'Singapore']
      .map((n) => ENTITIES.find((e) => e.name === n)?.idx)
      .filter((x) => x !== undefined)
  );

  function handleToggleCompare(idx) {
    if (compareIds.includes(idx)) {
      setCompareIds(compareIds.filter((id) => id !== idx));
    } else if (compareIds.length < 5) {
      setCompareIds([...compareIds, idx]);
    } else {
      setCompareIds([...compareIds.slice(1), idx]);
    }
  }

  function handleExportAll() {
    const csvRows = [
      [
        'Entity',
        'Type',
        'Total Ratified',
        'UN Ratified',
        'IMO Ratified',
        'Denunciations',
        ...CONVENTIONS.map((c) => `[${c.o}] ${c.n}`),
      ],
    ];
    ENTITIES.forEach((e) =>
      csvRows.push([
        e.name,
        e.typeLabel,
        e.ratified,
        e.unRat,
        e.imoRat,
        e.denounced,
        ...CONVENTIONS.map((c) => (e.s[c.i] === '.' ? '' : e.s[c.i])),
      ])
    );
    downloadCSV('International_Maritime_Treaties_Full.csv', csvRows);
  }

  const kpis = [
    { label: 'States & Entities', value: ENTITIES.length, sub: '197 States · 3 Assoc. · EU' },
    { label: 'Maritime Instruments', value: TOTAL_CONVS, sub: '4 UN (UNCLOS/BBNJ) · 60 IMO' },
    {
      label: 'Active Ratifications',
      value: TOTAL_RATIFICATIONS.toLocaleString(),
      sub: `Avg ${(TOTAL_RATIFICATIONS / ENTITIES.length).toFixed(1)} treaties / entity`,
    },
    {
      label: 'Denunciations',
      value: TOTAL_DENUNCIATIONS.toLocaleString(),
      sub: 'Across 8 superseded IMO treaties',
    },
  ];

  return (
    <div className="min-h-screen" style={{ backgroundColor: 'var(--bg)', color: 'var(--text)' }}>
      <div className="max-w-7xl mx-auto px-3 sm:px-6 py-4 sm:py-6 space-y-4">
        {/* Header */}
        <header
          className="flex flex-col md:flex-row md:items-end justify-between gap-3 pb-3.5 border-b"
          style={{ borderColor: 'var(--border)' }}
        >
          <div className="min-w-0">
            <div
              className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-medium uppercase tracking-wider"
              style={{ color: 'var(--text-muted)' }}
            >
              <Globe className="w-4 h-4 shrink-0" style={{ color: 'var(--primary)' }} />
              <span>IMO &amp; UN DOALOS</span>
              <span>·</span>
              <span>IMO: {META.asOfIMO}</span>
              <span>·</span>
              <span>UN: {META.asOfUN}</span>
            </div>
            <h1 className="text-xl sm:text-2xl font-semibold tracking-tight mt-1">
              Maritime Treaties Atlas
            </h1>
            <p className="text-xs sm:text-sm mt-0.5" style={{ color: 'var(--text-muted)' }}>
              Interactive ratification explorer uniting UNCLOS &amp; UN Ocean Agreements with all 60 IMO Conventions.
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-lg border cursor-pointer hover:opacity-80"
              style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}
              title="Toggle color theme"
            >
              {theme === 'dark' ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
              <span className="hidden sm:inline">{theme === 'dark' ? 'Light' : 'Dark'}</span>
            </button>
            <button
              onClick={handleExportAll}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border cursor-pointer hover:opacity-80"
              style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}
            >
              <Download className="w-3.5 h-3.5" />
              Export Full CSV
            </button>
          </div>
        </header>

        {/* KPI Strip */}
        <section className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {kpis.map((k) => (
            <div
              key={k.label}
              className="rounded-xl border p-3.5"
              style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}
            >
              <div className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
                {k.label}
              </div>
              <div className="text-xl sm:text-2xl font-semibold tabular-nums mt-0.5">{k.value}</div>
              <div className="text-xs mt-0.5 truncate" style={{ color: 'var(--text-muted)' }}>
                {k.sub}
              </div>
            </div>
          ))}
        </section>

        {/* Navigation Tabs */}
        <nav
          className="flex items-center gap-1 overflow-x-auto no-scrollbar border-b pb-px"
          style={{ borderColor: 'var(--border)' }}
          role="tablist"
        >
          {TABS.map((t) => {
            const Icon = t.icon;
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                role="tab"
                aria-selected={active}
                onClick={() => setTab(t.id)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-medium whitespace-nowrap border-b-2 transition-colors cursor-pointer"
                style={
                  active
                    ? { borderColor: 'var(--primary)', color: 'var(--primary)' }
                    : { borderColor: 'transparent', color: 'var(--text-muted)' }
                }
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                {t.label}
              </button>
            );
          })}
        </nav>

        {/* Active View */}
        <main className="min-w-0">
          {tab === 'map' && (
            <WorldMapView
              mapMode={mapMode}
              setMapMode={setMapMode}
              mapConvIdx={mapConvIdx}
              setMapConvIdx={setMapConvIdx}
              mapHeatmapCat={mapHeatmapCat}
              setMapHeatmapCat={setMapHeatmapCat}
              mapEntityIdx={mapEntityIdx}
              setMapEntityIdx={setMapEntityIdx}
              onOpenFullState={(idx) => {
                setSelectedEntityIdx(idx);
                setTab('states');
              }}
            />
          )}
          {tab === 'states' && (
            <StatesView
              selectedEntityIdx={selectedEntityIdx}
              setSelectedEntityIdx={setSelectedEntityIdx}
              compareIds={compareIds}
              onToggleCompare={handleToggleCompare}
              onViewStateOnMap={(idx) => {
                setMapEntityIdx(idx);
                setTab('map');
              }}
              onJumpConvention={(idx) => {
                setSelectedConvIdx(idx);
                setTab('conventions');
              }}
            />
          )}
          {tab === 'conventions' && (
            <ConventionsView
              selectedConvIdx={selectedConvIdx}
              setSelectedConvIdx={setSelectedConvIdx}
              onViewConvOnMap={(idx) => {
                setMapMode('convention');
                setMapConvIdx(idx);
                setTab('map');
              }}
              onJumpEntity={(idx) => {
                setSelectedEntityIdx(idx);
                setTab('states');
              }}
            />
          )}
          {tab === 'compare' && (
            <CompareView compareIds={compareIds} setCompareIds={setCompareIds} />
          )}
          {tab === 'matrix' && (
            <MatrixView
              onJumpEntity={(idx) => {
                setSelectedEntityIdx(idx);
                setTab('states');
              }}
              onViewConvOnMap={(idx) => {
                setMapMode('convention');
                setMapConvIdx(idx);
                setTab('map');
              }}
            />
          )}
          {tab === 'analytics' && (
            <AnalyticsView
              onJumpEntity={(idx) => {
                setSelectedEntityIdx(idx);
                setTab('states');
              }}
              onViewConvOnMap={(idx) => {
                setMapMode('convention');
                setMapConvIdx(idx);
                setTab('map');
              }}
            />
          )}
        </main>

        {/* Footer */}
        <footer
          className="pt-4 border-t flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-xs"
          style={{ borderColor: 'var(--border)', color: 'var(--text-muted)' }}
        >
          <div>
            Sources: IMO <span className="font-mono">x-Status.xlsx</span> ({META.asOfIMO}) &amp; UN Treaty Collection Ch. XXI — UNCLOS, Part XI, Fish Stocks, BBNJ ({META.asOfUN})
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <span className="inline-flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-sm inline-block" style={{ backgroundColor: 'var(--success)' }} />
              Ratified (<code className="font-mono">x</code>)
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-sm inline-block" style={{ backgroundColor: 'var(--warning)' }} />
              Denounced (<code className="font-mono">d</code>)
            </span>
            <span className="inline-flex items-center gap-1">
              <span
                className="w-2.5 h-2.5 rounded-sm border inline-block"
                style={{ borderColor: 'var(--border)' }}
              />
              Not Party
            </span>
          </div>
        </footer>
      </div>
    </div>
  );
}
