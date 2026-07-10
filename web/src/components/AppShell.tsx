import React from 'react';
import type { OptimizationResult } from '../engine/types';
import type { AuthUser } from '../lib/auth';

type Page = 'dashboard' | 'builder' | 'risk' | 'analytics' | 'esg';

interface AppShellProps {
  activePage: Page;
  onNavigate: (page: Page) => void;
  optimizationResult: OptimizationResult;
  budgetConstraint: number;
  user: AuthUser;
  onLogout: () => void;
  children: React.ReactNode;
}

const NAV_ITEMS: { id: Page; label: string; icon: string }[] = [
  { id: 'dashboard',  label: 'Dashboard',           icon: 'dashboard' },
  { id: 'builder',    label: 'Portfolio Builder',    icon: 'account_balance_wallet' },
  { id: 'risk',       label: 'Risk Simulator',       icon: 'query_stats' },
  { id: 'analytics',  label: 'Predictive Analytics', icon: 'auto_graph' },
  { id: 'esg',        label: 'ESG / Reporting',      icon: 'description' },
];

export function AppShell({ activePage, onNavigate, optimizationResult, budgetConstraint, user, onLogout, children }: AppShellProps) {
  const utilized = budgetConstraint > 0
    ? Math.round((optimizationResult.spentBudget / budgetConstraint) * 100)
    : 0;
  const avgReturn = (optimizationResult.averageWeightedReturn * 100).toFixed(1);
  const liquidity = Math.round(optimizationResult.averageLiquidity * 10);

  return (
    <div className="app-shell">
      {/* ── Side Nav ──────────────────────────── */}
      <aside className="sidenav">
        <div className="sidenav-logo">
          <h1>QuantAI Pro</h1>
          <p>Institutional Grade</p>
        </div>

        <nav className="sidenav-nav">
          {NAV_ITEMS.map(item => (
            <button
              key={item.id}
              className={`nav-item ${activePage === item.id ? 'active' : ''}`}
              onClick={() => onNavigate(item.id)}
            >
              <span className="material-symbols-outlined">{item.icon}</span>
              {item.label}
            </button>
          ))}
        </nav>

        <div className="sidenav-bottom">
          <button className="btn-new-portfolio" onClick={() => onNavigate('builder')}>
            <span className="material-symbols-outlined" style={{ fontSize: 18 }}>add</span>
            New Portfolio
          </button>
          <button className="nav-item">
            <span className="material-symbols-outlined">settings</span>
            Settings
          </button>
          <button className="nav-item">
            <span className="material-symbols-outlined">help</span>
            Support
          </button>
          <button className="nav-item" onClick={onLogout}>
            <span className="material-symbols-outlined">logout</span>
            Sign Out
          </button>
          <div className="sidenav-user">
            <div style={{
              width: 40, height: 40, borderRadius: '50%',
              background: 'var(--secondary-container)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              flexShrink: 0
            }}>
              <span className="material-symbols-outlined" style={{ color: 'var(--on-secondary-container)' }}>person</span>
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
          <span className="topbar-title">Portfolio Optimizer</span>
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
          <button className="btn-topbar btn-topbar-secondary" onClick={() => onNavigate('builder')}>
            Aggressive Profile
          </button>
          <button className="btn-topbar btn-topbar-primary" onClick={() => onNavigate('builder')}>
            Quick Optimize
          </button>
          <button className="topbar-icon-btn">
            <span className="material-symbols-outlined">notifications</span>
          </button>
          <button className="topbar-icon-btn">
            <span className="material-symbols-outlined">account_circle</span>
          </button>
        </div>
      </header>

      {/* ── Page Content ──────────────────────── */}
      <main className="main-area animate-fade">
        {children}
      </main>
    </div>
  );
}
