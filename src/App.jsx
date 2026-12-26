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
  Compass,
  Menu,
  X,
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
import {
  HOME_TITLE,
  HUB_TITLES,
  INFO_TITLES,
  SITE_ORIGIN,
  getStateTitle,
  getTreatyTitle,
} from './utils/seoMeta';
import { AgencyBadge } from './components/Badges';
import HeroChartPreview from './components/HeroChartPreview';
import WorldMapView from './components/WorldMapView';
import StatesView from './components/StatesView';
import ConventionsView from './components/ConventionsView';
import CompareView from './components/CompareView';
import MatrixView from './components/MatrixView';
import AnalyticsView from './components/AnalyticsView';
import SiteFooter from './components/SiteFooter';
import EditorialInfoView from './components/EditorialInfoView';

const TABS = [
  { id: 'map', label: 'Atlas', icon: Globe, href: '/?view=map' },
  { id: 'states', label: 'States', icon: Flag, href: '/states/' },
  { id: 'conventions', label: 'Conventions', icon: BookOpen, href: '/treaties/' },
  { id: 'compare', label: 'Compare', icon: GitCompareArrows, href: '/?view=compare' },
  { id: 'matrix', label: 'Matrix', icon: Grid3X3, href: '/?view=matrix' },
  { id: 'analytics', label: 'Query & Stats', icon: BarChart3, href: '/?view=analytics' },
];

const INFO_VIEW_TITLES = {
  about: 'About',
  methodology: 'Methodology',
  legal: 'Legal Notice',
};

const QUICK_JUMPS = [
  { label: 'UNCLOS 1982', type: 'treaty', convIdx: 0 },
  { label: 'BBNJ Agreement 2023', type: 'treaty', convIdx: 3 },
  { label: 'SOLAS 1974', type: 'treaty', convIdx: 6 },
  { label: 'Norway', type: 'state', name: 'Norway' },
  { label: 'Panama', type: 'state', name: 'Panama' },
];

function isModifiedClick(e) {
  return e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0;
}

function readInitialURLState() {
  if (typeof window === 'undefined') return { tab: 'home' };
  const params = new URLSearchParams(window.location.search);
  const view = params.get('view');
  const rawPath = window.location.pathname.replace(/^\/+|\/+$/g, '');
  const segments = rawPath ? rawPath.split('/').map((s) => decodeURIComponent(s).toLowerCase()) : [];

  let pathTab = null;
  let pathTreaty = undefined;
  let pathEntity = undefined;

  if (segments[0] === 'state' && segments[1]) {
    pathEntity = findEntityByQuery(segments[1]);
    pathTab = 'states';
  } else if (segments[0] === 'treaty' && segments[1]) {
    pathTreaty = findConventionBySlug(segments[1]);
    pathTab = 'conventions';
  } else if (segments[0] === 'states' && segments.length === 1) {
    pathTab = 'states';
  } else if (segments[0] === 'treaties' && segments.length === 1) {
    pathTab = 'conventions';
  } else if (segments.length === 1 && INFO_VIEW_TITLES[segments[0]]) {
    pathTab = segments[0];
  }

  const queryTreaty = findConventionBySlug(params.get('treaty'));
  const queryEnt = findEntityByQuery(params.get('state'));
  const treaty = pathTreaty ?? queryTreaty;
  const ent = pathEntity ?? queryEnt;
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
  if (pathTab) {
    initialTab = pathTab;
  } else if (TABS.some((t) => t.id === normalizedView) || INFO_VIEW_TITLES[normalizedView]) {
    initialTab = normalizedView;
  } else if (compareIds) {
    initialTab = 'compare';
  } else if (treaty || ent || mode) {
    initialTab = 'map';
  }

  return {
    tab: initialTab,
    treatyIdx: treaty?.i ?? null,
    entityIdx: ent?.idx ?? null,
    mapMode: mode === 'heatmap' ? 'heatmap' : 'convention',
    compareIds,
  };
}

export default function App() {
  const initial = useMemo(() => readInitialURLState(), []);
  const hasMountedRef = useRef(false);
  const isPopStateRef = useRef(false);

  const [theme, setTheme] = useState(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('mta-theme');
      if (saved === 'dark' || saved === 'light') return saved;
    }
    return 'light';
  });

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    document.documentElement.classList.toggle('dark', theme === 'dark');
    const meta = document.querySelector('meta[name="color-scheme"]');
    if (meta) meta.setAttribute('content', theme);
    try {
      localStorage.setItem('mta-theme', theme);
    } catch {}
  }, [theme]);

  const [tab, setTab] = useState(initial.tab || 'home');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [mapMode, setMapMode] = useState(initial.mapMode || 'convention');
  const [mapConvIdx, setMapConvIdx] = useState(initial.treatyIdx ?? 0);
  const [mapHeatmapCat, setMapHeatmapCat] = useState('ALL');
  const [mapEntityIdx, setMapEntityIdx] = useState(initial.entityIdx);

  const [selectedEntityIdx, setSelectedEntityIdx] = useState(initial.entityIdx ?? null);
  const [selectedConvIdx, setSelectedConvIdx] = useState(initial.treatyIdx ?? null);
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

  // Support browser back/forward navigation across clean URLs and query views
  useEffect(() => {
    function handlePopState() {
      const next = readInitialURLState();
      isPopStateRef.current = true;
      setTab(next.tab || 'home');
      if (next.mapMode) setMapMode(next.mapMode);
      if (next.treatyIdx !== null && next.treatyIdx !== undefined) {
        setMapConvIdx(next.treatyIdx);
        setSelectedConvIdx(next.treatyIdx);
      } else if (next.tab === 'conventions') {
        setSelectedConvIdx(null);
      }
      if (next.entityIdx !== null && next.entityIdx !== undefined) {
        setMapEntityIdx(next.entityIdx);
        setSelectedEntityIdx(next.entityIdx);
      } else if (next.tab === 'states') {
        setSelectedEntityIdx(null);
      } else if (next.tab === 'map') {
        setMapEntityIdx(null);
      }
      if (next.compareIds) setCompareIds(next.compareIds);
    }
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  // Sync deep-link URL, document title, and canonical link whenever navigation state changes
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const activeTabObj = TABS.find((t) => t.id === tab);

    let nextTitle = HOME_TITLE;
    let newUrl = '/';
    let canonicalPath = '/';

    if (tab === 'states') {
      if (selectedEntityIdx !== null && ENTITIES[selectedEntityIdx]) {
        const ent = ENTITIES[selectedEntityIdx];
        nextTitle = getStateTitle(ent.name);
        newUrl = `/state/${ent.slug}/`;
        canonicalPath = newUrl;
      } else {
        nextTitle = HUB_TITLES.states;
        newUrl = '/states/';
        canonicalPath = '/states/';
      }
    } else if (tab === 'conventions') {
      if (selectedConvIdx !== null && CONVENTIONS[selectedConvIdx]) {
        const conv = CONVENTIONS[selectedConvIdx];
        nextTitle = getTreatyTitle(conv.short);
        newUrl = `/treaty/${conv.slug}/`;
        canonicalPath = newUrl;
      } else {
        nextTitle = HUB_TITLES.treaties;
        newUrl = '/treaties/';
        canonicalPath = '/treaties/';
      }
    } else if (INFO_TITLES[tab]) {
      nextTitle = INFO_TITLES[tab];
      newUrl = `/${tab}/`;
      canonicalPath = newUrl;
    } else if (tab === 'home') {
      nextTitle = HOME_TITLE;
      newUrl = '/';
      canonicalPath = '/';
    } else {
      nextTitle = activeTabObj ? `${activeTabObj.label} | Maritime Treaties Atlas` : HOME_TITLE;
      canonicalPath = '/';
      const params = new URLSearchParams();
      params.set('view', tab);
      if (tab === 'map') {
        params.set('mode', mapMode);
        if (mapMode === 'convention' && CONVENTIONS[mapConvIdx]) {
          params.set('treaty', CONVENTIONS[mapConvIdx].slug);
        }
        if (mapEntityIdx !== null && ENTITIES[mapEntityIdx]) {
          params.set('state', ENTITIES[mapEntityIdx].slug);
        }
      } else if (tab === 'compare' && compareIds.length > 0) {
        params.set(
          'compare',
          compareIds.map((id) => ENTITIES[id]?.slug || toSlug(ENTITIES[id]?.name || '')).filter(Boolean).join(',')
        );
      }
      newUrl = `/?${params.toString()}`;
    }

    document.title = nextTitle;
    const canonicalEl = document.querySelector('link[rel="canonical"]');
    if (canonicalEl) {
      canonicalEl.setAttribute('href', `${SITE_ORIGIN}${canonicalPath}`);
    }

    const currentUrl = `${window.location.pathname}${window.location.search}`;
    if (currentUrl !== newUrl) {
      if (!hasMountedRef.current || isPopStateRef.current) {
        window.history.replaceState(null, '', newUrl);
      } else {
        const nextPathname = new URL(newUrl, window.location.origin).pathname;
        const pathChanged = nextPathname !== window.location.pathname;
        window.history.pushState(null, '', newUrl);
        if (pathChanged) {
          window.scrollTo(0, 0);
        }
      }
    }
    hasMountedRef.current = true;
    isPopStateRef.current = false;
  }, [tab, mapMode, mapConvIdx, mapEntityIdx, selectedEntityIdx, selectedConvIdx, compareIds]);

  function navigateToTab(nextTab) {
    if (nextTab === 'states') {
      setSelectedEntityIdx(null);
    } else if (nextTab === 'conventions') {
      setSelectedConvIdx(null);
    }
    setTab(nextTab);
  }

  const omniResults = useMemo(() => {
    const q = omniQuery.trim().toLowerCase();
    if (!q) return { states: [], treaties: [] };
    const states = ENTITIES.filter((e) => e.name.toLowerCase().includes(q)).slice(0, 5);
    const treaties = CONVENTIONS.filter(
      (c) =>
        c.n.toLowerCase().includes(q) ||
        c.title.toLowerCase().includes(q) ||
        c.rawName.toLowerCase().includes(q) ||
        c.c.toLowerCase().includes(q) ||
        c.o.toLowerCase() === q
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
    }, 160);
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
        setMapEntityIdx(null);
      });
    } else if (omniResults.states[0]) {
      const targetEntityIdx = omniResults.states[0].idx;
      setOmniOpen(false);
      setOmniQuery('');
      launchAtlas(() => {
        setMapEntityIdx(targetEntityIdx);
      });
    } else if (!omniQuery.trim()) {
      launchAtlas(() => {
        setMapEntityIdx(null);
      });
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
  const unclosConv = CONVENTIONS[0];
  const bbnjConv = CONVENTIONS[3];
  const imoCount = CONVENTIONS.filter((c) => c.o === 'IMO').length;

  return (
    <div className="min-h-screen flex flex-col" style={{ backgroundColor: 'var(--bg)', color: 'var(--text)' }}>
      {/* Top Archive Metadata Strip */}
      <div
        className="border-b overflow-x-clip"
        style={{
          backgroundColor: 'var(--strip-bg)',
          color: 'var(--strip-fg)',
          borderColor: 'var(--strip-border)',
        }}
      >
        <div
          className={`${
            isMapWorkspace ? 'max-w-[1400px]' : 'max-w-7xl'
          } mx-auto px-4 sm:px-6 py-2 flex flex-wrap items-center justify-between gap-x-4 gap-y-1`}
        >
          <div className="flex items-center gap-2 min-w-0">
            <span
              role="status"
              aria-label="Updated archive"
              className="inline-block w-2 h-2 rounded-full shrink-0"
              style={{ backgroundColor: '#C85A32' }}
            />
            <span className="font-mono text-[11px] sm:text-xs tracking-wide uppercase leading-snug">
              {META.dataDatesShort} · Independent{' '}
              <a
                href="https://github.com/shaltootm-hue/maritime-treaties-atlas"
                target="_blank"
                rel="noopener noreferrer"
                className="underline underline-offset-2 hover:opacity-80 transition-opacity"
              >
                Open-Source
              </a>{' '}
              Archive
            </span>
          </div>
          <div className="hidden xl:flex items-center gap-3 font-mono text-xs opacity-90 shrink-0">
            <span>51°29&apos;N 0°07&apos;W London</span>
            <span aria-hidden="true">/</span>
            <span>40°45&apos;N 73°58&apos;W New York</span>
          </div>
        </div>
      </div>

      {/* Primary Sticky Site Header */}
      <header
        className="sticky top-0 z-40 border-b"
        style={{
          backgroundColor: 'var(--surface)',
          borderColor: 'var(--border)',
        }}
      >
        <div
          className={`${
            isMapWorkspace ? 'max-w-[1400px]' : 'max-w-7xl'
          } mx-auto px-4 sm:px-6 h-14 lg:h-16 flex items-center justify-between gap-2 sm:gap-4`}
        >
          {/* Brand Mark */}
          <a
            href="/"
            onClick={(e) => {
              if (isModifiedClick(e)) return;
              e.preventDefault();
              setTab('home');
              setMobileMenuOpen(false);
            }}
            className="flex items-center gap-2 sm:gap-2.5 text-left cursor-pointer min-w-0 group no-underline"
            title="Return to Home Overview"
          >
            <span
              className="inline-flex items-center justify-center w-8 h-8 lg:w-9 lg:h-9 rounded-lg font-mono text-xs lg:text-sm font-bold tracking-tight shrink-0 transition-opacity group-hover:opacity-90"
              style={{ backgroundColor: 'var(--primary)', color: 'var(--primary-fg)' }}
            >
              MT
            </span>
            <span
              className="font-headline text-sm sm:text-base lg:text-xl font-semibold tracking-tight truncate transition-colors"
              style={{ color: 'var(--text)' }}
            >
              Maritime Treaties Atlas
            </span>
          </a>

          {/* Desktop Primary Navigation */}
          <nav aria-label="Primary" className="hidden lg:flex items-center gap-6 h-full">
            {TABS.map((t) => {
              const Icon = t.icon;
              const active = tab === t.id;
              return (
                <a
                  key={t.id}
                  href={t.href}
                  onClick={(e) => {
                    if (isModifiedClick(e)) return;
                    e.preventDefault();
                    navigateToTab(t.id);
                  }}
                  aria-current={active ? 'page' : undefined}
                  className="inline-flex items-center gap-1.5 h-full text-sm font-bold whitespace-nowrap transition-colors cursor-pointer border-b-2 no-underline"
                  style={{
                    color: active ? 'var(--primary)' : 'var(--text-muted)',
                    borderBottomColor: active ? 'var(--primary)' : 'transparent',
                  }}
                >
                  <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{t.label}</span>
                </a>
              );
            })}
          </nav>

          {/* Utility Actions */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleCopyDeepLink}
              className="hidden sm:inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-sm font-bold border cursor-pointer transition-colors hover:opacity-85"
              style={{
                backgroundColor: 'var(--surface)',
                borderColor: copiedLink ? 'var(--success)' : 'var(--border)',
                color: copiedLink ? 'var(--success)' : 'var(--primary)',
              }}
              title="Copy shareable link to this exact view"
            >
              {copiedLink ? <Check className="w-4 h-4" /> : <Link2 className="w-4 h-4" />}
              <span>{copiedLink ? 'Copied' : 'Share'}</span>
            </button>

            <button
              type="button"
              onClick={handleExportAll}
              className="hidden sm:inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-sm font-bold border cursor-pointer transition-colors hover:opacity-85"
              style={{
                backgroundColor: 'var(--surface)',
                borderColor: 'var(--border)',
                color: 'var(--primary)',
              }}
              title="Download full CSV dataset"
            >
              <Download className="w-4 h-4" />
              <span>CSV</span>
            </button>

            <button
              type="button"
              onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
              className="inline-flex items-center justify-center w-9 h-9 lg:w-10 lg:h-10 rounded-lg border cursor-pointer transition-colors hover:opacity-85"
              style={{
                backgroundColor: 'var(--surface)',
                borderColor: 'var(--border)',
                color: 'var(--text)',
              }}
              aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
              title={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            {/* Mobile Menu Button */}
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-expanded={mobileMenuOpen}
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              className="lg:hidden inline-flex items-center justify-center w-9 h-9 rounded-lg border cursor-pointer transition-colors"
              style={{
                backgroundColor: 'var(--surface)',
                borderColor: 'var(--border)',
                color: 'var(--text)',
              }}
            >
              {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Mobile Navigation Drawer */}
        {mobileMenuOpen && (
          <div
            className="lg:hidden border-t px-4 py-3 space-y-2"
            style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}
          >
            <nav aria-label="Mobile navigation" className="grid grid-cols-2 gap-2">
              {TABS.map((t) => {
                const Icon = t.icon;
                const active = tab === t.id;
                return (
                  <a
                    key={t.id}
                    href={t.href}
                    onClick={(e) => {
                      if (isModifiedClick(e)) return;
                      e.preventDefault();
                      navigateToTab(t.id);
                      setMobileMenuOpen(false);
                    }}
                    aria-current={active ? 'page' : undefined}
                    className="inline-flex items-center gap-2 px-3 py-2.5 rounded-lg text-sm font-bold border cursor-pointer transition-colors no-underline"
                    style={
                      active
                        ? {
                            backgroundColor: 'var(--primary)',
                            color: 'var(--primary-fg)',
                            borderColor: 'var(--primary)',
                          }
                        : {
                            backgroundColor: 'var(--surface-low)',
                            color: 'var(--text)',
                            borderColor: 'var(--border)',
                          }
                    }
                  >
                    <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>{t.label}</span>
                  </a>
                );
              })}
            </nav>
            <div className="flex sm:hidden items-center gap-2 pt-2 border-t" style={{ borderColor: 'var(--border)' }}>
              <button
                type="button"
                onClick={handleCopyDeepLink}
                className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-bold border cursor-pointer"
                style={{
                  backgroundColor: 'var(--surface)',
                  borderColor: 'var(--border)',
                  color: 'var(--primary)',
                }}
              >
                {copiedLink ? <Check className="w-3.5 h-3.5" /> : <Link2 className="w-3.5 h-3.5" />}
                <span>{copiedLink ? 'Copied Link' : 'Share Link'}</span>
              </button>
              <button
                type="button"
                onClick={handleExportAll}
                className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-bold border cursor-pointer"
                style={{
                  backgroundColor: 'var(--surface)',
                  borderColor: 'var(--border)',
                  color: 'var(--primary)',
                }}
              >
                <Download className="w-3.5 h-3.5" />
                <span>Export CSV</span>
              </button>
            </div>
          </div>
        )}
      </header>

      {/* Main Content Workspace */}
      {tab === 'home' ? (
        <main className={`flex-1 w-full min-w-0 ${isLaunchingAtlas ? 'atlas-landing-exit' : ''}`}>
          {/* Section 1: Split-Screen Living Archive Hero */}
          <section
            className="border-b"
            style={{ backgroundColor: 'var(--bg)', borderColor: 'var(--border)' }}
          >
            <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 sm:py-14 lg:py-16 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
              {/* Left Column: Editorial Statement, Universal Lookup & Actions */}
              <div className="lg:col-span-6 flex flex-col gap-6">
                <div>
                  <span
                    role="status"
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wide"
                    style={{
                      backgroundColor: 'var(--accent-soft)',
                      color: 'var(--on-secondary-container)',
                    }}
                  >
                    <span
                      className="w-2 h-2 rounded-full shrink-0"
                      style={{ backgroundColor: 'var(--accent)' }}
                      aria-hidden="true"
                    />
                    <span>Public Record · International Maritime Law</span>
                  </span>
                </div>

                <h1 className="font-display text-3xl sm:text-4xl lg:text-[48px] font-bold leading-[1.12] tracking-tight text-balance">
                  Every nation&rsquo;s signature on the law of the sea — mapped, searchable, and verifiable.
                </h1>

                <p className="text-base sm:text-lg leading-relaxed max-w-prose" style={{ color: 'var(--text-muted)' }}>
                  Uniting all <strong>{imoCount} IMO Conventions</strong> with <strong>UNCLOS 1982</strong> and the{' '}
                  <strong>BBNJ High Seas Agreement (2023, in force 2026)</strong> across{' '}
                  <strong>{ENTITIES.length} states and entities</strong>.
                </p>

                {/* Universal Lookup Module */}
                <div
                  ref={omniRef}
                  className="rounded-2xl border p-4 flex flex-col gap-3"
                  style={{ backgroundColor: 'var(--surface-low)', borderColor: 'var(--border)' }}
                >
                  <div className="flex items-center justify-between gap-2">
                    <label
                      htmlFor="universal-lookup-input"
                      className="font-mono text-[11px] sm:text-xs uppercase tracking-wide"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      Universal Lookup · {ENTITIES.length} States · {TOTAL_CONVS} Treaties
                    </label>
                    <span
                      className="font-mono text-[11px] sm:text-xs tabular-nums shrink-0"
                      style={{ color: 'var(--primary)' }}
                    >
                      {TOTAL_RATIFICATIONS.toLocaleString()} Ratifications
                    </span>
                  </div>

                  <form onSubmit={handleOmniSubmit} role="search" className="relative">
                    <div
                      className="flex w-full items-center gap-2 p-1.5 rounded-lg border transition-colors"
                      style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}
                    >
                      <Search
                        className="w-4 h-4 ml-2 shrink-0"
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
                        className="w-full border-0 bg-transparent text-sm sm:text-base py-1.5 focus:outline-none"
                        style={{ color: 'var(--text)' }}
                      />
                      <button
                        type="submit"
                        aria-label="Submit search"
                        className="inline-flex items-center justify-center px-4 py-2 rounded-lg text-sm font-bold cursor-pointer shrink-0 transition-opacity hover:opacity-90"
                        style={{ backgroundColor: 'var(--secondary)', color: 'var(--secondary-fg)' }}
                      >
                        Search
                      </button>
                    </div>

                    {/* Instant Dropdown */}
                    {omniOpen && omniQuery.trim().length > 0 && (
                      <div
                        className="absolute left-0 right-0 top-full mt-2 z-50 rounded-xl border max-h-72 overflow-y-auto"
                        style={{
                          backgroundColor: 'var(--surface)',
                          borderColor: 'var(--border)',
                          boxShadow: 'var(--card-shadow)',
                        }}
                      >
                        {omniResults.treaties.length > 0 && (
                          <div>
                            <div
                              className="px-3.5 py-2 text-[11px] font-mono uppercase tracking-wider border-b"
                              style={{
                                backgroundColor: 'var(--surface-low)',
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
                                    setMapEntityIdx(null);
                                  });
                                }}
                                className="w-full text-left px-3.5 py-2.5 text-sm flex items-center justify-between gap-2 border-b cursor-pointer transition-colors hover:opacity-80"
                                style={{ borderColor: 'var(--border)' }}
                              >
                                <span className="flex items-center gap-2 min-w-0">
                                  <AgencyBadge org={c.o} />
                                  <span className="truncate font-medium">{c.n}</span>
                                </span>
                                <span className="font-mono text-xs tabular-nums shrink-0" style={{ color: 'var(--primary)' }}>
                                  {c.ratified}
                                </span>
                              </button>
                            ))}
                          </div>
                        )}
                        {omniResults.states.length > 0 && (
                          <div>
                            <div
                              className="px-3.5 py-2 text-[11px] font-mono uppercase tracking-wider border-b"
                              style={{
                                backgroundColor: 'var(--surface-low)',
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
                                className="w-full text-left px-3.5 py-2.5 text-sm flex items-center justify-between gap-2 border-b cursor-pointer transition-colors hover:opacity-80"
                                style={{ borderColor: 'var(--border)' }}
                              >
                                <span className="font-medium truncate">{e.name}</span>
                                <span className="font-mono text-xs tabular-nums shrink-0" style={{ color: 'var(--text-muted)' }}>
                                  {e.ratified}/{TOTAL_CONVS}
                                </span>
                              </button>
                            ))}
                          </div>
                        )}
                        {omniResults.states.length === 0 && omniResults.treaties.length === 0 && (
                          <div className="p-4 text-sm text-center" style={{ color: 'var(--text-muted)' }}>
                            No matching states or treaties.
                          </div>
                        )}
                      </div>
                    )}
                  </form>

                  {/* Quick Jump Chips */}
                  <div className="flex flex-wrap items-center gap-2 pt-0.5">
                    <span className="text-xs sm:text-sm" style={{ color: 'var(--text-muted)' }}>
                      Quick jump:
                    </span>
                    {QUICK_JUMPS.map((item) => {
                      const isTreaty = item.type === 'treaty';
                      const conv = isTreaty ? CONVENTIONS[item.convIdx] : null;
                      const ent = !isTreaty ? ENTITIES.find((e) => e.name === item.name) : null;
                      const href = isTreaty ? `/treaty/${conv.slug}/` : ent ? `/state/${ent.slug}/` : '#';
                      return (
                        <a
                          key={item.label}
                          href={href}
                          onClick={(e) => {
                            if (isModifiedClick(e)) return;
                            e.preventDefault();
                            if (isTreaty && conv) {
                              setSelectedConvIdx(conv.i);
                              setTab('conventions');
                            } else if (ent) {
                              setSelectedEntityIdx(ent.idx);
                              setTab('states');
                            }
                          }}
                          className="px-2.5 py-0.5 rounded-full border font-mono text-xs cursor-pointer transition-colors hover:opacity-80 no-underline"
                          style={{
                            backgroundColor: 'var(--surface)',
                            borderColor: 'var(--border)',
                            color: 'var(--primary)',
                          }}
                        >
                          {item.label}
                        </a>
                      );
                    })}
                  </div>
                </div>

                {/* Primary Action Row */}
                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => launchAtlas(() => setMapEntityIdx(null))}
                    className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-lg text-sm font-bold cursor-pointer transition-opacity hover:opacity-90"
                    style={{
                      backgroundColor: 'var(--primary)',
                      color: 'var(--primary-fg)',
                    }}
                  >
                    <Compass className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>Launch Interactive Atlas</span>
                  </button>
                  <a
                    href="/treaties/"
                    onClick={(e) => {
                      if (isModifiedClick(e)) return;
                      e.preventDefault();
                      navigateToTab('conventions');
                    }}
                    className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-lg text-sm font-bold border cursor-pointer transition-colors hover:opacity-85 no-underline"
                    style={{
                      backgroundColor: 'var(--surface)',
                      borderColor: 'var(--border)',
                      color: 'var(--primary)',
                    }}
                  >
                    <span>Browse {TOTAL_CONVS} Treaties</span>
                  </a>
                </div>
              </div>

              {/* Right Column: Live Hydrographic Chart Preview & Corpus Snapshot */}
              <div className="lg:col-span-6">
                <div className="folio-card-elevated p-2.5 sm:p-3 space-y-2.5">
                  <HeroChartPreview onLaunchAtlas={() => launchAtlas(() => setMapEntityIdx(null))} />

                  {/* 4-Column Corpus Snapshot Strip */}
                  <div
                    className="rounded-xl border p-4 grid grid-cols-2 sm:grid-cols-4 gap-4"
                    style={{ backgroundColor: 'var(--surface-low)', borderColor: 'var(--border)' }}
                  >
                    <div className="flex flex-col gap-0.5">
                      <span
                        className="font-headline text-2xl font-semibold tabular-nums"
                        style={{ color: 'var(--primary)' }}
                      >
                        {TOTAL_CONVS}
                      </span>
                      <span className="text-xs font-bold" style={{ color: 'var(--text-muted)' }}>
                        Treaties Indexed
                      </span>
                    </div>
                    <div className="flex flex-col gap-0.5">
                      <span
                        className="font-headline text-2xl font-semibold tabular-nums"
                        style={{ color: 'var(--primary)' }}
                      >
                        {ENTITIES.length}
                      </span>
                      <span className="text-xs font-bold" style={{ color: 'var(--text-muted)' }}>
                        States &amp; Entities
                      </span>
                    </div>
                    <div className="flex flex-col gap-0.5">
                      <span
                        className="font-headline text-2xl font-semibold tabular-nums"
                        style={{ color: 'var(--primary)' }}
                      >
                        {TOTAL_RATIFICATIONS.toLocaleString()}
                      </span>
                      <span className="text-xs font-bold" style={{ color: 'var(--text-muted)' }}>
                        Active Ratifications
                      </span>
                    </div>
                    <div className="flex flex-col gap-0.5">
                      <span
                        className="font-headline text-2xl font-semibold tabular-nums"
                        style={{ color: 'var(--secondary)' }}
                      >
                        {TOTAL_DENUNCIATIONS}
                      </span>
                      <span className="text-xs font-bold" style={{ color: 'var(--text-muted)' }}>
                        Denunciations
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* Section 2: Core Legal Instruments */}
          <section
            aria-label="Featured Treaty Highlights"
            className="border-b"
            style={{ backgroundColor: 'var(--surface-low)', borderColor: 'var(--border)' }}
          >
            <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 sm:py-16 flex flex-col gap-8">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                <div className="flex flex-col gap-1 max-w-2xl">
                  <span
                    className="font-mono text-xs uppercase tracking-wide"
                    style={{ color: 'var(--secondary)' }}
                  >
                    Core Legal Instruments
                  </span>
                  <h2 className="font-headline text-2xl sm:text-4xl font-bold tracking-tight text-balance">
                    Foundational pillars of the maritime archive
                  </h2>
                </div>
                <a
                  href="/treaties/"
                  onClick={(e) => {
                    if (isModifiedClick(e)) return;
                    e.preventDefault();
                    navigateToTab('conventions');
                  }}
                  className="inline-flex items-center gap-1.5 text-sm font-bold cursor-pointer transition-opacity hover:opacity-80 shrink-0 no-underline"
                  style={{ color: 'var(--primary)' }}
                >
                  <span>View all {TOTAL_CONVS} conventions</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </a>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">
                {/* Card 1: UNCLOS 1982 */}
                <article className="folio-card p-6 flex flex-col justify-between gap-5">
                  <div className="flex flex-col gap-3">
                    <header className="flex items-start justify-between gap-2">
                      <div className="flex flex-col gap-1">
                        <h3 className="font-headline text-xl font-semibold">{unclosConv.short}</h3>
                        <p className="font-mono text-xs tabular-nums" style={{ color: 'var(--text-muted)' }}>
                          {unclosConv.ratified} PARTIES · IN FORCE 1994
                        </p>
                      </div>
                      <AgencyBadge org="UN" />
                    </header>
                    <p className="text-sm sm:text-base leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                      The constitutional framework for ocean governance, defining territorial seas, exclusive economic
                      zones, and deep seabed jurisdiction.
                    </p>
                  </div>
                  <footer
                    className="pt-3 border-t flex items-center justify-between"
                    style={{ borderColor: 'color-mix(in oklab, var(--border) 60%, transparent)' }}
                  >
                    <button
                      type="button"
                      onClick={() =>
                        launchAtlas(() => {
                          setMapMode('convention');
                          setMapConvIdx(0);
                          setMapEntityIdx(null);
                        })
                      }
                      className="inline-flex items-center justify-between w-full text-sm font-bold cursor-pointer transition-opacity hover:opacity-80"
                      style={{ color: 'var(--primary)' }}
                    >
                      <span>Inspect Ratifications</span>
                      <ArrowRight className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </footer>
                </article>

                {/* Card 2: BBNJ Agreement 2023 */}
                <article className="folio-card p-6 flex flex-col justify-between gap-5">
                  <div className="flex flex-col gap-3">
                    <header className="flex items-start justify-between gap-2">
                      <div className="flex flex-col gap-1">
                        <h3 className="font-headline text-xl font-semibold">{bbnjConv.short}</h3>
                        <p className="font-mono text-xs tabular-nums" style={{ color: 'var(--secondary)' }}>
                          {bbnjConv.ratified} PARTIES · 2026 ENTRY INTO FORCE
                        </p>
                      </div>
                      <span
                        className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold shrink-0"
                        style={{
                          backgroundColor: 'var(--accent-soft)',
                          color: 'var(--on-secondary-container)',
                        }}
                      >
                        <span
                          className="w-1.5 h-1.5 rounded-full"
                          style={{ backgroundColor: 'var(--accent)' }}
                          aria-hidden="true"
                        />
                        <span>New</span>
                      </span>
                    </header>
                    <p className="text-sm sm:text-base leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                      Binding agreement under UNCLOS for the conservation and sustainable use of marine biological
                      diversity beyond national jurisdiction.
                    </p>
                  </div>
                  <footer
                    className="pt-3 border-t flex items-center justify-between"
                    style={{ borderColor: 'color-mix(in oklab, var(--border) 60%, transparent)' }}
                  >
                    <button
                      type="button"
                      onClick={() =>
                        launchAtlas(() => {
                          setMapMode('convention');
                          setMapConvIdx(3);
                          setMapEntityIdx(null);
                        })
                      }
                      className="inline-flex items-center justify-between w-full text-sm font-bold cursor-pointer transition-opacity hover:opacity-80"
                      style={{ color: 'var(--primary)' }}
                    >
                      <span>Track Ratifications</span>
                      <ArrowRight className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </footer>
                </article>

                {/* Card 3: 60 IMO Conventions */}
                <article className="folio-card p-6 flex flex-col justify-between gap-5">
                  <div className="flex flex-col gap-3">
                    <header className="flex items-start justify-between gap-2">
                      <div className="flex flex-col gap-1">
                        <h3 className="font-headline text-xl font-semibold">{imoCount} IMO Conventions</h3>
                        <p className="font-mono text-xs tabular-nums" style={{ color: 'var(--text-muted)' }}>
                          SOLAS · MARPOL · STCW
                        </p>
                      </div>
                      <span
                        className="inline-flex items-center px-2.5 py-0.5 rounded-full font-mono text-xs font-bold tabular-nums shrink-0"
                        style={{ backgroundColor: 'var(--surface-variant)', color: 'var(--primary)' }}
                      >
                        {imoCount}
                      </span>
                    </header>
                    <p className="text-sm sm:text-base leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                      Technical and legal instruments covering maritime safety, marine pollution prevention, liability,
                      and seafarer certification.
                    </p>
                  </div>
                  <footer
                    className="pt-3 border-t flex items-center justify-between"
                    style={{ borderColor: 'color-mix(in oklab, var(--border) 60%, transparent)' }}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedConvIdx(6);
                        setTab('conventions');
                      }}
                      className="inline-flex items-center justify-between w-full text-sm font-bold cursor-pointer transition-opacity hover:opacity-80"
                      style={{ color: 'var(--primary)' }}
                    >
                      <span>Explore IMO Corpus</span>
                      <ArrowRight className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </footer>
                </article>
              </div>
            </div>
          </section>

          {/* Section 3: Research & Legal Workflows */}
          <section style={{ backgroundColor: 'var(--bg)' }}>
            <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 sm:py-16 flex flex-col gap-8">
              <div className="flex flex-col gap-1 max-w-2xl">
                <span className="font-mono text-xs uppercase tracking-wide" style={{ color: 'var(--secondary)' }}>
                  Research Workflows
                </span>
                <h2 className="font-headline text-2xl sm:text-4xl font-bold tracking-tight text-balance">
                  Built for legal citations, flag-state audits, and comparative study
                </h2>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 items-stretch">
                {[
                  {
                    id: 'map',
                    icon: Globe,
                    title: 'World Chart Atlas',
                    kicker: `${ENTITIES.length} JURISDICTIONS`,
                    desc: 'Visualize treaty ratification coverage geographically across coastal and flag states.',
                    action: () => launchAtlas(() => setMapEntityIdx(null)),
                  },
                  {
                    id: 'compare',
                    icon: GitCompareArrows,
                    title: 'State Comparison',
                    kicker: 'SIDE-BY-SIDE DIFF',
                    desc: 'Contrast treaty obligations, accessions, and denunciations between up to five nations.',
                    action: () => setTab('compare'),
                  },
                  {
                    id: 'matrix',
                    icon: Grid3X3,
                    title: 'Ratification Matrix',
                    kicker: `${TOTAL_CONVS} × ${ENTITIES.length} GRID`,
                    desc: 'Scan full-corpus compliance across regional blocs and open-registry shipping flags.',
                    action: () => setTab('matrix'),
                  },
                  {
                    id: 'analytics',
                    icon: BarChart3,
                    title: 'Query & Open CSV',
                    kicker: 'VERIFIABLE DATA',
                    desc: 'Run structured cross-treaty queries and export clean datasets for legal research.',
                    action: () => setTab('analytics'),
                  },
                ].map((wf) => {
                  const Icon = wf.icon;
                  return (
                    <button
                      type="button"
                      key={wf.id}
                      onClick={wf.action}
                      className="text-left h-full rounded-2xl border p-6 flex flex-col gap-3 cursor-pointer transition-colors hover:border-[var(--primary)]"
                      style={{
                        backgroundColor: 'var(--surface-low)',
                        borderColor: 'var(--border)',
                      }}
                    >
                      <Icon className="w-6 h-6" style={{ color: 'var(--primary)' }} aria-hidden="true" />
                      <div className="flex flex-col gap-0.5">
                        <h3 className="font-headline text-base font-semibold">{wf.title}</h3>
                        <p className="font-mono text-xs" style={{ color: 'var(--text-muted)' }}>
                          {wf.kicker}
                        </p>
                      </div>
                      <p className="text-sm leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                        {wf.desc}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>
          </section>
        </main>
      ) : (
        <main
          className={`flex-1 w-full mx-auto px-4 sm:px-6 min-w-0 ${
            isMapWorkspace ? 'max-w-[1400px] py-4' : 'max-w-7xl py-6 sm:py-8'
          }`}
        >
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
          {INFO_VIEW_TITLES[tab] && (
            <EditorialInfoView
              page={tab}
              onSelectPage={(nextPage) => setTab(nextPage)}
              onBackHome={() => setTab('home')}
              onOpenAtlas={() => setTab('map')}
            />
          )}
        </main>
      )}

      {/* Footer */}
      <SiteFooter activeView={tab} onNavigate={(nextView) => setTab(nextView)} isMapWorkspace={isMapWorkspace} />
    </div>
  );
}
