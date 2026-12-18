import { useState, useMemo } from 'react';
import type { InvestorProfile, Scenario } from './engine/types';
import { PortfolioOptimizerEngine } from './engine/PortfolioOptimizer';

// ─── New Stitch UI Components ───────────────────────────
import { AppShell } from './components/AppShell';
import type { Page } from './components/AppShell';
import { DashboardPage } from './components/DashboardPage';
import { BuilderPage } from './components/BuilderPage';
import { RiskPage } from './components/RiskPage';
import { AnalyticsPage } from './components/AnalyticsPage';
import { ESGPage } from './components/ESGPage';
import { ArbitragePage } from './components/ArbitragePage';
import { PatternScannerPage } from './components/PatternScannerPage';
import { SecureOrdersPage } from './components/SecureOrdersPage';
import { AlgorithmMapPage } from './components/AlgorithmMapPage';
import { AuthPage } from './components/AuthPage';
import type { AuthSession } from './lib/auth';
import { clearStoredSession, loadStoredSession, logout, saveSession } from './lib/auth';
import { useStockData } from './lib/useStockData';

const PROFILE_CONSTRAINTS: Partial<Record<InvestorProfile, { budget: number; risk: number; liquidity: number }>> = {
  Conservative: { budget: 50, risk: 10, liquidity: 8 },
  Moderate: { budget: 65, risk: 15, liquidity: 6 },
  Aggressive: { budget: 80, risk: 25, liquidity: 4 },
};

function App() {
  const [session, setSession] = useState<AuthSession | null>(() => loadStoredSession());
  const [activePage, setActivePage] = useState<Page>('dashboard');

  const [budgetConstraint, setBudgetConstraint] = useState<number>(65);
  const [riskCeilingLimit, setRiskCeilingLimit] = useState<number>(15);
  const [minLiquidityThreshold, setMinLiquidityThreshold] = useState<number>(6);
  const [investorProfile, setInvestorProfile] = useState<InvestorProfile>('Moderate');
  const [excludedAssets, setExcludedAssets] = useState<Set<string>>(() => new Set());
  const [scenario] = useState<Scenario>('Normal');
  const { quotes, connectionState, lastUpdated } = useStockData(Boolean(session));

  // Sync investor profile → constraints
  const handleProfileChange = (profile: InvestorProfile) => {
    const constraints = PROFILE_CONSTRAINTS[profile];
    setInvestorProfile(profile);
    if (!constraints) return;
    setBudgetConstraint(constraints.budget);
    setRiskCeilingLimit(constraints.risk);
    setMinLiquidityThreshold(constraints.liquidity);
  };

  // Manual edits turn the profile into "Custom"
  const handleBudgetChange = (v: number) => { setBudgetConstraint(v); setInvestorProfile('Custom'); };
  const handleRiskChange = (v: number) => { setRiskCeilingLimit(v); setInvestorProfile('Custom'); };
  const handleLiquidityChange = (v: number) => { setMinLiquidityThreshold(v); setInvestorProfile('Custom'); };

  const toggleAsset = (name: string) => {
    setExcludedAssets(prev => {
      const next = new Set(prev);
      if (next.has(name)) next.delete(name);
      else next.add(name);
      return next;
    });
  };

  const baseDataset = useMemo(() => PortfolioOptimizerEngine.getInitialDataset(), []);

  const scenarioDataset = useMemo(
    () => PortfolioOptimizerEngine.applyScenario(baseDataset, scenario),
    [baseDataset, scenario]
  );

  // Only the instruments the user left "in" are candidates for the knapsack.
  const candidateDataset = useMemo(
    () => scenarioDataset.filter(a => !excludedAssets.has(a.name)),
    [scenarioDataset, excludedAssets]
  );

  const optimizationResult = useMemo(
    () => PortfolioOptimizerEngine.optimize(candidateDataset, budgetConstraint, riskCeilingLimit, minLiquidityThreshold),
    [candidateDataset, budgetConstraint, riskCeilingLimit, minLiquidityThreshold]
  );

  const healthReport = useMemo(
    () => PortfolioOptimizerEngine.calculateHealthScore(optimizationResult.selectedAssets, budgetConstraint),
    [optimizationResult, budgetConstraint]
  );

  const crashResult = useMemo(
    () => PortfolioOptimizerEngine.simulateCrash(optimizationResult.selectedAssets),
    [optimizationResult.selectedAssets]
  );

  const handleAuthenticated = (nextSession: AuthSession) => {
    saveSession(nextSession);
    setSession(nextSession);
  };

  const handleLogout = () => {
    if (session) {
      void logout(session.token).catch(() => undefined);
    }
    clearStoredSession();
    setSession(null);
  };

  function renderPage() {
    switch (activePage) {
      case 'dashboard':
        return (
          <DashboardPage
            optimizationResult={optimizationResult}
            healthReport={healthReport}
            budgetConstraint={budgetConstraint}
            onOpenBuilder={() => setActivePage('builder')}
            quotes={quotes}
            connectionState={connectionState}
            lastUpdated={lastUpdated}
          />
        );
      case 'builder':
        return (
          <BuilderPage
            dataset={scenarioDataset}
            excludedAssets={excludedAssets}
            onToggleAsset={toggleAsset}
            optimizationResult={optimizationResult}
            budgetConstraint={budgetConstraint}
            onBudgetChange={handleBudgetChange}
            riskCeilingLimit={riskCeilingLimit}
            onRiskChange={handleRiskChange}
            minLiquidity={minLiquidityThreshold}
            onLiquidityChange={handleLiquidityChange}
            investorProfile={investorProfile}
            onProfileChange={handleProfileChange}
            onReset={() => { handleProfileChange('Moderate'); setExcludedAssets(new Set()); }}
            onRunOptimization={() => setActivePage('dashboard')}
          />
        );
      case 'risk':
        return (
          <RiskPage
            optimizationResult={optimizationResult}
            crashResult={crashResult}
            onOpenBuilder={() => setActivePage('builder')}
          />
        );
      case 'analytics':
        return (
          <AnalyticsPage
            dataset={scenarioDataset}
            optimizationResult={optimizationResult}
            healthReport={healthReport}
          />
        );
      case 'esg':
        return (
          <ESGPage
            dataset={scenarioDataset}
            optimizationResult={optimizationResult}
            healthReport={healthReport}
          />
        );
      case 'arbitrage':
        return <ArbitragePage />;
      case 'patterns':
        return <PatternScannerPage assets={baseDataset} />;
      case 'orders':
        return <SecureOrdersPage assets={baseDataset} />;
      case 'algorithms':
        return <AlgorithmMapPage />;
      default:
        return null;
    }
  }

  if (!session) {
    return <AuthPage onAuthenticated={handleAuthenticated} />;
  }

  return (
    <AppShell
      activePage={activePage}
      onNavigate={setActivePage}
      optimizationResult={optimizationResult}
      budgetConstraint={budgetConstraint}
      user={session.user}
      onLogout={handleLogout}
      onApplyProfile={handleProfileChange}
    >
      {renderPage()}
    </AppShell>
  );
}

export default App;
