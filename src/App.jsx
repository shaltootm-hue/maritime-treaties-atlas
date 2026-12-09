import React, { useState, useEffect, useMemo, useRef } from 'react';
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
  Link2,
  Check,
  Search,
  ArrowRight,
} from 'lucide-react';
import {
  CONVENTIONS,
  ENTITIES,
  META,
  TOTAL_CONVS,
  TOTAL_DENUNCIATIONS,
  TOTAL_RATIFICATIONS,
  downloadCSV,
  findConventionBySlug,
  findEntityByQuery,
  toSlug,
} from './utils/maritimeStore';
import { AgencyBadge } from './components/Badges';
import WorldMapView from './components/WorldMapView';
import StatesView from './components/StatesView';
import ConventionsView from './components/ConventionsView';
import CompareView from './components/CompareView';
import MatrixView from './components/MatrixView';
import AnalyticsView from './components/AnalyticsView';
import PortolanCompassBackdrop from './components/PortolanCompassBackdrop';

const TABS = [
  { id: 'map', label: 'Atlas', icon: Globe },
  { id: 'states', label: 'States', icon: Flag },
  { id: 'conventions', label: 'Conventions', icon: BookOpen },
  { id: 'compare', label: 'Compare', icon: GitCompareArrows },
  { id: 'matrix', label: 'Matrix', icon: Grid3X3 },
  { id: 'analytics', label: 'Query & Stats', icon: BarChart3 },
];

const BROADSHEET_INSIGHTS = [
  {
    convIdx: 0,
    tag: 'UN · CH. XXI-6',
    note: 'The legal constitution of the oceans — ratified by 172 states & the European Union.',
  },
  {
    convIdx: 3,
    tag: 'UN · CH. XXI-10',
    note: 'Entered into force 17 Jan 2026 to govern marine biodiversity beyond national jurisdiction.',
  },
  {
    convIdx: 37,
    tag: 'IMO · LIABILITY',
    note: '80 states formally denounced CLC 1969 as they migrated to the upgraded 1992 Protocol.',
  },
];

function readInitialURLState() {
  if (typeof window === 'undefined') return { tab: 'home' };
  const params = new URLSearchParams(window.location.search);
  const view = params.get('view');
  const treaty = findConventionBySlug(params.get('treaty'));
  const ent = findEntityByQuery(params.get('state'));
  const mode = params.get('mode');
  const compareRaw = params.get('compare');
  let compareIds;
  if (compareRaw) {
    const parsed = compareRaw
      .split(',')
      .map((s) => findEntityByQuery(s.trim())?.idx)
      .filter((x) => x !== undefined);
    if (parsed.length > 0) compareIds = parsed.slice(0, 5);
  }

  const normalizedView = view === 'stats' ? 'analytics' : view;
  let initialTab = 'home';
  if (TABS.some((t) => t.id === normalizedView)) {
    initialTab = normalizedView;
  } else if (compareIds) {
    initialTab = 'compare';
  } else if (treaty || ent || mode) {
    initialTab = 'map';
  }

  return {
    tab: initialTab,
    treatyIdx: treaty?.i,
    entityIdx: ent?.idx,
    mapMode: mode === 'heatmap' ? 'heatmap' : 'convention',
    compareIds,
  };
}

export default function App() {
  const initial = useMemo(() => readInitialURLState(), []);

  const [theme, setTheme] = useState(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('mta-theme');
      if (saved === 'dark' || saved === 'light') return saved;
    }
    return 'light'; // Admiralty Vellum is the signature default
  });

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('mta-theme', theme);
  }, [theme]);

  const [tab, setTab] = useState(initial.tab || 'home');
  const [mapMode, setMapMode] = useState(initial.mapMode || 'convention');
  const [mapConvIdx, setMapConvIdx] = useState(initial.treatyIdx ?? 0);
  const [mapHeatmapCat, setMapHeatmapCat] = useState('ALL');
  const [mapEntityIdx, setMapEntityIdx] = useState(
    initial.entityIdx ?? ENTITIES.find((e) => e.name === 'Norway')?.idx ?? 0
  );

  const [selectedEntityIdx, setSelectedEntityIdx] = useState(
    initial.entityIdx ?? ENTITIES.find((e) => e.name === 'Norway')?.idx ?? 0
  );
  const [selectedConvIdx, setSelectedConvIdx] = useState(initial.treatyIdx ?? 0);
  const [compareIds, setCompareIds] = useState(
    initial.compareIds ??
      ['Panama', 'Liberia', 'Marshall Islands', 'Singapore']
        .map((n) => ENTITIES.find((e) => e.name === n)?.idx)
        .filter((x) => x !== undefined)
  );

  // Universal Search & Transition state
  const [omniQuery, setOmniQuery] = useState('');
  const [omniOpen, setOmniOpen] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [isLaunchingAtlas, setIsLaunchingAtlas] = useState(false);
  const [justEnteredAtlas, setJustEnteredAtlas] = useState(false);
  const omniRef = useRef(null);

  useEffect(() => {
    function handleOutside(e) {
      if (omniRef.current && !omniRef.current.contains(e.target)) setOmniOpen(false);
    }
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  // Sync deep-link URL and document title whenever key navigation state changes
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const activeTabObj = TABS.find((t) => t.id === tab);
    document.title = activeTabObj
      ? `${activeTabObj.label} | Maritime Treaties Atlas`
      : 'Maritime Treaties Atlas — IMO & UN Law of the Sea';

    if (tab === 'home') {
      if (window.location.search) {
        window.history.replaceState(null, '', window.location.pathname);
      }
      return;
    }

    const params = new URLSearchParams();
    params.set('view', tab);
    if (tab === 'map') {
      params.set('mode', mapMode);
      if (mapMode === 'convention' && CONVENTIONS[mapConvIdx]) {
        params.set('treaty', CONVENTIONS[mapConvIdx].slug);
      }
      if (ENTITIES[mapEntityIdx]) {
        params.set('state', toSlug(ENTITIES[mapEntityIdx].name));
      }
    } else if (tab === 'states' && ENTITIES[selectedEntityIdx]) {
      params.set('state', toSlug(ENTITIES[selectedEntityIdx].name));
    } else if (tab === 'conventions' && CONVENTIONS[selectedConvIdx]) {
      params.set('treaty', CONVENTIONS[selectedConvIdx].slug);
    } else if (tab === 'compare' && compareIds.length > 0) {
      params.set(
        'compare',
        compareIds.map((id) => toSlug(ENTITIES[id]?.name || '')).filter(Boolean).join(',')
      );
    }
    const newUrl = `${window.location.pathname}?${params.toString()}`;
    window.history.replaceState(null, '', newUrl);
  }, [tab, mapMode, mapConvIdx, mapEntityIdx, selectedEntityIdx, selectedConvIdx, compareIds]);

  const omniResults = useMemo(() => {
    const q = omniQuery.trim().toLowerCase();
    if (!q) return { states: [], treaties: [] };
    const states = ENTITIES.filter((e) => e.name.toLowerCase().includes(q)).slice(0, 5);
    const treaties = CONVENTIONS.filter(
      (c) => c.n.toLowerCase().includes(q) || c.c.toLowerCase().includes(q) || c.o.toLowerCase() === q
    ).slice(0, 5);
    return { states, treaties };
  }, [omniQuery]);

  function launchAtlas(configureFn) {
    if (configureFn) configureFn();
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (tab !== 'home' || prefersReduced) {
      setTab('map');
      return;
    }
    if (isLaunchingAtlas) return;
    setIsLaunchingAtlas(true);
    window.setTimeout(() => {
      setTab('map');
      setIsLaunchingAtlas(false);
      setJustEnteredAtlas(true);
      window.setTimeout(() => setJustEnteredAtlas(false), 320);
    }, 180);
  }

  function handleOmniSubmit(e) {
    if (e) e.preventDefault();
    if (omniResults.treaties[0]) {
      const targetIdx = omniResults.treaties[0].i;
      setOmniOpen(false);
      setOmniQuery('');
      launchAtlas(() => {
        setMapMode('convention');
        setMapConvIdx(targetIdx);
      });
    } else if (omniResults.states[0]) {
      const targetEntityIdx = omniResults.states[0].idx;
      setOmniOpen(false);
      setOmniQuery('');
      launchAtlas(() => {
        setMapEntityIdx(targetEntityIdx);
      });
    } else if (!omniQuery.trim()) {
      launchAtlas();
    }
  }

  function handleCopyDeepLink() {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(window.location.href).catch(() => {});
    }
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 1800);
  }

  function handleCompareState(idx) {
    setCompareIds((prev) => {
      if (prev.includes(idx)) return [idx, ...prev.filter((id) => id !== idx)];
      if (prev.length < 5) return [idx, ...prev];
      return [idx, ...prev.slice(0, 4)];
    });
    setTab('compare');
  }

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

  const isMapWorkspace = tab === 'map';

  return (
    <div className="min-h-screen flex flex-col" style={{ backgroundColor: 'var(--bg)', color: 'var(--text)' }}>
      {/* Top Admiralty Masthead Bar */}
      <header
        className="sticky top-0 z-40"
        style={{
          backgroundColor: 'var(--masthead-bg)',
          color: 'var(--masthead-fg)',
          borderBottom: '3px solid var(--primary)',
        }}
      >
        <div className={`${isMapWorkspace ? 'max-w-[1400px]' : 'max-w-7xl'} mx-auto px-3 sm:px-6`}>
          {/* Edition Dateline */}
          <div
            className="py-1.5 flex items-center justify-between gap-2 text-[11px] font-mono uppercase tracking-wider border-b"
            style={{ borderColor: 'rgba(244, 241, 234, 0.14)' }}
          >
            <div className="flex items-center gap-2.5 truncate">
              <span className="font-semibold" style={{ color: 'var(--primary)' }} aria-hidden="true">
                ●
              </span>
              <span>IMO ({META.asOfIMO}) &amp; UN DOALOS ({META.asOfUN})</span>
            </div>
            <div className="hidden sm:flex items-center gap-3 opacity-75 shrink-0">
              <span>51°29&apos;N 0°07&apos;W · LONDON</span>
              <span>/</span>
              <span>40°45&apos;N 73°58&apos;W · NEW YORK</span>
            </div>
          </div>

          {/* Brand + Nav + Actions */}
          <div className="py-2 flex flex-wrap items-center justify-between gap-3">
            <button
              onClick={() => setTab('home')}
              className="flex items-center gap-2.5 text-left cursor-pointer shrink-0"
              title="Return to Editorial Overview"
            >
              <span
                className="w-7 h-7 inline-flex items-center justify-center font-mono text-xs font-bold border"
                style={{ borderColor: 'var(--primary)', color: 'var(--masthead-fg)' }}
              >
                MT
              </span>
              <div>
                <div className="serif-display text-lg sm:text-xl font-bold leading-none tracking-tight">
                  Maritime Treaties Atlas
                </div>
              </div>
            </button>

            <nav
              aria-label="Primary"
              className="flex items-center gap-1 overflow-x-auto no-scrollbar order-3 lg:order-2 w-full lg:w-auto pt-1 lg:pt-0"
            >
              {TABS.map((t) => {
                const Icon = t.icon;
                const active = tab === t.id;
                return (
                  <button
                    key={t.id}
                    onClick={() => setTab(t.id)}
                    aria-current={active ? 'page' : undefined}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs uppercase tracking-wider whitespace-nowrap transition-colors cursor-pointer"
                    style={{
                      color: active ? '#FFFFFF' : 'rgba(244, 241, 234, 0.72)',
                      fontWeight: active ? 600 : 500,
                      borderBottom: active ? '2px solid #FFFFFF' : '2px solid transparent',
                    }}
                  >
                    <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    {t.label}
                  </button>
                );
              })}
            </nav>

            <div className="flex items-center gap-1.5 order-2 lg:order-3 shrink-0">
              <button
                onClick={handleCopyDeepLink}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-mono uppercase tracking-wider border cursor-pointer hover:opacity-90"
                style={{
                  borderColor: copiedLink ? 'var(--success)' : 'rgba(244, 241, 234, 0.28)',
                  color: 'var(--masthead-fg)',
                }}
                title="Copy shareable link to this exact view"
              >
                {copiedLink ? <Check className="w-3.5 h-3.5" /> : <Link2 className="w-3.5 h-3.5" />}
                <span className="hidden sm:inline">{copiedLink ? 'Copied' : 'Share'}</span>
              </button>
              <button
                onClick={handleExportAll}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-mono uppercase tracking-wider border cursor-pointer hover:opacity-90"
                style={{ borderColor: 'rgba(244, 241, 234, 0.28)', color: 'var(--masthead-fg)' }}
                title="Download full CSV dataset"
              >
                <Download className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">CSV</span>
              </button>
              <button
                onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
                className="inline-flex items-center justify-center p-1.5 border cursor-pointer hover:opacity-90"
                style={{ borderColor: 'rgba(244, 241, 234, 0.28)', color: 'var(--masthead-fg)' }}
                aria-label={theme === 'dark' ? 'Switch to Vellum Day theme' : 'Switch to Night Bridge theme'}
                title={theme === 'dark' ? 'Switch to Vellum Day theme' : 'Switch to Night Bridge theme'}
              >
                {theme === 'dark' ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content Workspace */}
      <main
        className={`flex-1 w-full mx-auto px-3 sm:px-6 min-w-0 ${
          isMapWorkspace
            ? 'max-w-[1400px] py-2.5'
            : tab === 'home'
              ? 'max-w-7xl py-10 sm:py-16 lg:py-20'
              : 'max-w-7xl py-5'
        }`}
      >
        {/* Calm Editorial Landing View (default / when no view query param is set) */}
        {tab === 'home' && (
          <div className="space-y-12 sm:space-y-16">
            <section className="relative grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-end py-2 sm:py-4">
              {/* Clipped Portolan Compass Rose & Rhumb Lines Backdrop */}
              <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
                <PortolanCompassBackdrop exiting={isLaunchingAtlas} />
              </div>

              <div
                className={`relative z-10 lg:col-span-7 space-y-5 ${
                  isLaunchingAtlas ? 'atlas-landing-exit' : ''
                }`}
              >
                <div
                  className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-widest font-semibold"
                  style={{ color: 'var(--primary)' }}
                >
                  <span>Public Record of International Maritime Law</span>
                </div>
                <h1 className="serif-display text-4xl sm:text-5xl lg:text-[52px] font-bold leading-[1.06]">
                  Every nation&rsquo;s signature on the law of the sea — mapped, searchable, and verifiable.
                </h1>
                <p className="text-sm sm:text-base max-w-2xl leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                  Uniting all <strong>60 IMO Conventions</strong> with <strong>UNCLOS 1982</strong> and the{' '}
                  <strong>2026 BBNJ High Seas Treaty</strong> across <strong>{ENTITIES.length} states and entities</strong>{' '}
                  ({TOTAL_RATIFICATIONS.toLocaleString()} active ratifications · {TOTAL_DENUNCIATIONS} denunciations).
                </p>

                <div className="pt-2 flex flex-wrap items-center gap-3">
                  <button
                    onClick={() => launchAtlas()}
                    className="inline-flex items-center gap-2.5 px-5 py-3 text-xs sm:text-sm font-mono font-semibold uppercase tracking-wider cursor-pointer transition-opacity hover:opacity-90"
                    style={{
                      backgroundColor: 'var(--primary)',
                      color: 'var(--primary-fg)',
                    }}
                  >
                    <span>Launch Interactive Atlas</span>
                    <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                  </button>
                  <button
                    onClick={() => setTab('conventions')}
                    className="inline-flex items-center gap-2 px-4 py-3 text-xs sm:text-sm font-mono uppercase tracking-wider border cursor-pointer transition-colors hover:opacity-85"
                    style={{
                      backgroundColor: 'var(--surface)',
                      borderColor: 'var(--border-strong)',
                      color: 'var(--text)',
                    }}
                  >
                    <span>Browse {TOTAL_CONVS} Treaties</span>
                  </button>
                </div>
              </div>

              {/* Universal Instant Search */}
              <div
                className={`relative z-20 lg:col-span-5 p-5 sm:p-6 border space-y-3 ${
                  isLaunchingAtlas ? 'atlas-landing-exit' : ''
                }`}
                style={{ backgroundColor: 'var(--lookup-bg)', borderColor: 'var(--border)' }}
                ref={omniRef}
              >
                <label
                  htmlFor="universal-lookup-input"
                  className="block text-[11px] font-mono uppercase tracking-wider font-semibold"
                  style={{ color: 'var(--text-muted)' }}
                >
                  Universal Lookup ({ENTITIES.length} States · {TOTAL_CONVS} Treaties)
                </label>
                <form onSubmit={handleOmniSubmit} className="relative">
                  <div className="flex">
                    <div className="relative flex-1 min-w-0">
                      <Search
                        className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                        style={{ color: 'var(--text-muted)' }}
                        aria-hidden="true"
                      />
                      <input
                        id="universal-lookup-input"
                        type="search"
                        value={omniQuery}
                        onFocus={() => setOmniOpen(true)}
                        onChange={(e) => {
                          setOmniQuery(e.target.value);
                          setOmniOpen(true);
                        }}
                        placeholder="Norway, Panama, UNCLOS, SOLAS, BBNJ..."
                        className="w-full pl-8 pr-3 py-2.5 text-xs sm:text-sm border"
                        style={{
                          backgroundColor: 'var(--bg)',
                          borderColor: 'var(--border-strong)',
                          color: 'var(--text)',
                        }}
                      />
                    </div>
                    <button
                      type="submit"
                      className="px-4 py-2.5 text-xs font-mono font-semibold uppercase tracking-wider cursor-pointer shrink-0 transition-opacity hover:opacity-90"
                      style={{ backgroundColor: 'var(--primary)', color: 'var(--primary-fg)' }}
                    >
                      Go
                    </button>
                  </div>

                  {/* Instant Dropdown */}
                  {omniOpen && omniQuery.trim().length > 0 && (
                    <div
                      className="absolute left-0 right-0 top-full mt-1 z-50 border max-h-72 overflow-y-auto"
                      style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border-strong)' }}
                    >
                      {omniResults.treaties.length > 0 && (
                        <div>
                          <div
                            className="px-3 py-1.5 text-[10px] font-mono uppercase tracking-wider border-b"
                            style={{
                              backgroundColor: 'var(--surface-muted)',
                              color: 'var(--text-muted)',
                              borderColor: 'var(--border)',
                            }}
                          >
                            Treaties (Open on Atlas)
                          </div>
                          {omniResults.treaties.map((c) => (
                            <button
                              type="button"
                              key={c.i}
                              onClick={() => {
                                setOmniOpen(false);
                                setOmniQuery('');
                                launchAtlas(() => {
                                  setMapMode('convention');
                                  setMapConvIdx(c.i);
                                });
                              }}
                              className="w-full text-left px-3 py-2 text-xs flex items-center justify-between gap-2 border-b cursor-pointer hover:opacity-80"
                              style={{ borderColor: 'var(--border)' }}
                            >
                              <span className="flex items-center gap-1.5 min-w-0">
                                <AgencyBadge org={c.o} />
                                <span className="truncate font-medium">{c.n}</span>
                              </span>
                              <span className="font-mono tabular-nums shrink-0" style={{ color: 'var(--success)' }}>
                                {c.ratified}
                              </span>
                            </button>
                          ))}
                        </div>
                      )}
                      {omniResults.states.length > 0 && (
                        <div>
                          <div
                            className="px-3 py-1.5 text-[10px] font-mono uppercase tracking-wider border-b"
                            style={{
                              backgroundColor: 'var(--surface-muted)',
                              color: 'var(--text-muted)',
                              borderColor: 'var(--border)',
                            }}
                          >
                            States &amp; Entities (Inspect on Atlas)
                          </div>
                          {omniResults.states.map((e) => (
                            <button
                              type="button"
                              key={e.idx}
                              onClick={() => {
                                setOmniOpen(false);
                                setOmniQuery('');
                                launchAtlas(() => {
                                  setMapEntityIdx(e.idx);
                                });
                              }}
                              className="w-full text-left px-3 py-2 text-xs flex items-center justify-between gap-2 border-b cursor-pointer hover:opacity-80"
                              style={{ borderColor: 'var(--border)' }}
                            >
                              <span className="font-medium truncate">{e.name}</span>
                              <span className="font-mono tabular-nums shrink-0" style={{ color: 'var(--text-muted)' }}>
                                {e.ratified}/{TOTAL_CONVS}
                              </span>
                            </button>
                          ))}
                        </div>
                      )}
                      {omniResults.states.length === 0 && omniResults.treaties.length === 0 && (
                        <div className="p-3 text-xs text-center" style={{ color: 'var(--text-muted)' }}>
                          No matching states or treaties.
                        </div>
                      )}
                    </div>
                  )}
                </form>
                <p className="text-[11px] font-mono" style={{ color: 'var(--text-muted)' }}>
                  Jump straight to any flag state, coastal nation, IMO convention, or UN treaty on the world chart.
                </p>
              </div>
            </section>

            {/* Broadsheet 3-Column Headline Insights */}
            <section
              aria-label="Featured Treaty Highlights"
              className={isLaunchingAtlas ? 'atlas-landing-exit' : ''}
            >
              <div
                className="grid grid-cols-1 md:grid-cols-3"
                style={{
                  borderTop: '2px solid var(--border-strong)',
                  borderBottom: '1px solid var(--border)',
                }}
              >
                {BROADSHEET_INSIGHTS.map((ins, i) => {
                  const c = CONVENTIONS[ins.convIdx];
                  return (
                    <button
                      key={ins.convIdx}
                      onClick={() =>
                        launchAtlas(() => {
                          setMapMode('convention');
                          setMapConvIdx(ins.convIdx);
                        })
                      }
                      className="text-left p-5 sm:p-6 transition-colors cursor-pointer group hover:bg-[var(--surface)]"
                      style={{
                        borderLeft: i > 0 ? '1px solid var(--border)' : 'none',
                      }}
                    >
                      <div
                        className="flex items-center justify-between text-[11px] font-mono uppercase tracking-wider"
                        style={{ color: 'var(--text-muted)' }}
                      >
                        <span className="font-semibold">{ins.tag}</span>
                        <span className="tabular-nums">{c.pct.toFixed(1)}%</span>
                      </div>
                      <div className="serif-display text-3xl sm:text-4xl font-bold mt-2 tabular-nums">
                        {c.denounced > 0 ? (
                          <>
                            {c.denounced}{' '}
                            <span className="text-sm font-sans font-medium" style={{ color: 'var(--warning)' }}>
                              denounced
                            </span>
                          </>
                        ) : (
                          <>
                            {c.ratified}{' '}
                            <span className="text-sm font-sans font-medium" style={{ color: 'var(--success)' }}>
                              parties
                            </span>
                          </>
                        )}
                      </div>
                      <div className="text-sm font-semibold mt-1.5">{c.n}</div>
                      <p className="text-xs mt-1.5 leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                        {ins.note}
                      </p>
                      <div
                        className="mt-4 inline-flex items-center gap-1 text-[11px] font-mono uppercase tracking-wider font-semibold"
                        style={{ color: 'var(--primary)' }}
                      >
                        <span>Open on Atlas</span>
                        <ArrowRight className="w-3 h-3" aria-hidden="true" />
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>
          </div>
        )}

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
            animateEnter={justEnteredAtlas}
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
            onCompareState={handleCompareState}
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
            onOpenCompare={() => setTab('compare')}
            onJumpEntity={(idx) => {
              setSelectedEntityIdx(idx);
              setTab('states');
            }}
          />
        )}
        {tab === 'compare' && (
          <CompareView
            compareIds={compareIds}
            setCompareIds={setCompareIds}
            onJumpEntity={(idx) => {
              setSelectedEntityIdx(idx);
              setTab('states');
            }}
            onJumpConvention={(idx) => {
              setSelectedConvIdx(idx);
              setTab('conventions');
            }}
            onCopyDeepLink={handleCopyDeepLink}
            copiedLink={copiedLink}
          />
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
            onCopyDeepLink={handleCopyDeepLink}
            copiedLink={copiedLink}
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
            onCopyDeepLink={handleCopyDeepLink}
            copiedLink={copiedLink}
          />
        )}
      </main>

      {/* Editorial Footer */}
      <footer
        className={`${isMapWorkspace ? 'mt-4' : 'mt-8'} border-t`}
        style={{ borderColor: 'var(--border-strong)', backgroundColor: 'var(--surface)' }}
      >
        <div
          className={`${isMapWorkspace ? 'max-w-[1400px]' : 'max-w-7xl'} mx-auto px-3 sm:px-6 py-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-xs`}
          style={{ color: 'var(--text-muted)' }}
        >
          <div className="font-mono">
            SOURCES: IMO <span className="underline">x-Status.xlsx</span> ({META.asOfIMO}) · UN TREATY COLLECTION CH. XXI ({META.asOfUN})
          </div>
          <div className="flex items-center gap-3 shrink-0 font-mono">
            <span className="inline-flex items-center gap-1">
              <span className="w-2.5 h-2.5 inline-block" style={{ backgroundColor: 'var(--success)' }} />
              Ratified (x)
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="w-2.5 h-2.5 inline-block" style={{ backgroundColor: 'var(--warning)' }} />
              Denounced (d)
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="w-2.5 h-2.5 border inline-block" style={{ borderColor: 'var(--border)' }} />
              Not Party
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}

