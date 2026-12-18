import React, { useLayoutEffect, useRef, useState } from 'react';
import type { InvestorProfile, OptimizationResult } from '../engine/types';
import type { AuthUser } from '../lib/auth';
import { LogoMark, ThemeToggle } from './ui/ui';

export type Page =
  | 'dashboard' | 'builder' | 'risk' | 'analytics' | 'esg'
  | 'arbitrage' | 'patterns' | 'orders' | 'algorithms';

interface AppShellProps {
  activePage: Page;
  onNavigate: (page: Page) => void;
  optimizationResult: OptimizationResult;
  budgetConstraint: number;
  user: AuthUser;
  onLogout: () => void;
  onApplyProfile: (profile: InvestorProfile) => void;
  children: React.ReactNode;
}

/** `unit` = syllabus unit of the page's main algorithm; it colours the nav icon and the active pill. */
const NAV_ITEMS: { id: Page; label: string; icon: string; group: 'portfolio' | 'lab'; unit?: 1 | 2 | 3 | 4 | 5 }[] = [
  { id: 'dashboard',  label: 'Dashboard',            icon: 'dashboard',              group: 'portfolio' },
  { id: 'builder',    label: 'Portfolio Builder',    icon: 'account_balance_wallet', group: 'portfolio', unit: 2 },
  { id: 'risk',       label: 'Risk Simulator',       icon: 'query_stats',            group: 'portfolio' },
  { id: 'analytics',  label: 'Predictive Analytics', icon: 'auto_graph',             group: 'portfolio', unit: 2 },
  { id: 'esg',        label: 'ESG / Reporting',      icon: 'description',            group: 'portfolio' },
  { id: 'arbitrage',  label: 'Arbitrage Detector',   icon: 'currency_exchange',      group: 'lab', unit: 3 },
  { id: 'patterns',   label: 'Pattern Scanner',      icon: 'insights',               group: 'lab', unit: 4 },
  { id: 'orders',     label: 'Secure Orders',        icon: 'verified_user',          group: 'lab', unit: 4 },
  { id: 'algorithms', label: 'Algorithm Map',        icon: 'account_tree',           group: 'lab', unit: 1 },
];

const PAGE_TITLES: Record<Page, string> = {
  dashboard: 'Portfolio Dashboard',
  builder: 'Portfolio Builder · Knapsack DP',
  risk: 'Risk Simulator',
  analytics: 'Predictive Analytics',
  esg: 'ESG / Reporting',
  arbitrage: 'Arbitrage Detector',
  patterns: 'Pattern Scanner',
  orders: 'Secure Orders',
  algorithms: 'Algorithm Map',
};

export function AppShell({ activePage, onNavigate, optimizationResult, budgetConstraint, user, onLogout, onApplyProfile, children }: AppShellProps) {
  const utilized = budgetConstraint > 0
    ? Math.round((optimizationResult.spentBudget / budgetConstraint) * 100)
    : 0;
  // averageWeightedReturn is a fraction (0.2 = 20 %)
  const avgReturn = (optimizationResult.averageWeightedReturn * 100).toFixed(1);
  const liquidity = Math.round(optimizationResult.averageLiquidity * 10);

  // Below 1024 px the sidebar is a drawer opened from the top bar.
  const [navOpen, setNavOpen] = useState(false);
  const go = (page: Page) => {
    onNavigate(page);
    setNavOpen(false);
  };

  // Active pill: one element that slides (transform) to the selected item.
  const itemRefs = useRef<Partial<Record<Page, HTMLButtonElement | null>>>({});
  const pillRef = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const el = itemRefs.current[activePage];
    const pill = pillRef.current;
    if (!el || !pill) return;
    pill.style.transform = `translateY(${el.offsetTop}px)`;
    pill.style.height = `${el.offsetHeight}px`;
  }, [activePage]);
  const activeUnit = NAV_ITEMS.find(i => i.id === activePage)?.unit;

  const renderItem = (item: (typeof NAV_ITEMS)[number]) => (
    <button
      key={item.id}
      ref={el => { itemRefs.current[item.id] = el; }}
      className={`nav-item ${activePage === item.id ? 'active' : ''}`}
      onClick={() => go(item.id)}
      aria-current={activePage === item.id ? 'page' : undefined}
      style={item.unit ? ({ '--icon-color': `var(--unit-${item.unit})` } as React.CSSProperties) : undefined}
    >
      <span className="material-symbols-outlined">{item.icon}</span>
      {item.label}
    </button>
  );

  return (
    <div className="app-shell">
      {/* ── Side Nav ──────────────────────────── */}
      <div className={`nav-backdrop ${navOpen ? 'open' : ''}`} onClick={() => setNavOpen(false)} aria-hidden="true" />
      <aside className={`sidenav ${navOpen ? 'open' : ''}`} id="app-sidenav" aria-label="Main navigation">
        <div className="sidenav-logo">
          <div className="logo-mark"><LogoMark /></div>
          <div>
            <h1>QuantAI Pro</h1>
            <p>Forex Arbitrage &amp; Portfolio Engine</p>
          </div>
        </div>

        <nav className="sidenav-nav">
          <span ref={pillRef} className="nav-pill" aria-hidden="true"
            style={{ '--pill-accent': activeUnit ? `var(--unit-${activeUnit})` : 'var(--brand)' } as React.CSSProperties} />
          <span className="nav-group-label">Portfolio</span>
          {NAV_ITEMS.filter(i => i.group === 'portfolio').map(renderItem)}
          <span className="nav-group-label">Algorithms</span>
          {NAV_ITEMS.filter(i => i.group === 'lab').map(renderItem)}
        </nav>

        <div className="sidenav-bottom">
          <button className="btn-new-portfolio" onClick={() => go('builder')}>
            <span className="material-symbols-outlined" style={{ fontSize: 18 }}>add</span>
            New Portfolio
          </button>
          <button className="nav-item" onClick={onLogout}>
            <span className="material-symbols-outlined">logout</span>
            Sign Out
          </button>
          <div className="sidenav-user">
            <div style={{
              width: 38, height: 38, borderRadius: '50%', background: 'var(--brand-soft)',
              display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0
            }}>
              <span className="material-symbols-outlined" style={{ color: 'var(--brand-text)' }}>person</span>
            </div>
            <div>
              <div className="sidenav-user-name">{user.name}</div>
              <div className="sidenav-user-role">{user.role}</div>
            </div>
          </div>
        </div>
      </aside>

      {/* ── Top Bar ───────────────────────────── */}
      <header className="topbar">
        <div className="topbar-left">
          <button type="button" className="topbar-icon-btn nav-toggle" onClick={() => setNavOpen(o => !o)}
            aria-label={navOpen ? 'Close navigation' : 'Open navigation'} aria-expanded={navOpen} aria-controls="app-sidenav">
            <span className="material-symbols-outlined">{navOpen ? 'close' : 'menu'}</span>
          </button>
          <span className="topbar-title">{PAGE_TITLES[activePage]}</span>
          <div className="topbar-meta">
            <div className="topbar-meta-item">
              <span className="topbar-meta-label">Budget</span>
              <span className="topbar-meta-value">${budgetConstraint}M</span>
            </div>
            <div className="topbar-meta-item">
              <span className="topbar-meta-label">Utilized</span>
              <span className="topbar-meta-value">{utilized}%</span>
            </div>
            <div className="topbar-meta-item">
              <span className="topbar-meta-label">Exp. Return</span>
              <span className="topbar-meta-value green">{avgReturn}%</span>
            </div>
            <div className="topbar-meta-item">
              <span className="topbar-meta-label">Liquidity</span>
              <span className="topbar-meta-value">{liquidity}/100</span>
            </div>
          </div>
        </div>

        <div className="topbar-right">
          <button className="btn-topbar btn-topbar-secondary" onClick={() => { onApplyProfile('Aggressive'); go('builder'); }}>
            Aggressive Profile
          </button>
          <button className="btn-topbar btn-topbar-primary" onClick={() => go('dashboard')}>
            View Portfolio
          </button>
          <ThemeToggle />
        </div>
      </header>

      {/* ── Page Content: keyed so each page change plays one entrance ── */}
      <main className="main-area">
        <div key={activePage} className="page-enter">
          {children}
        </div>
      </main>
    </div>
  );
}
