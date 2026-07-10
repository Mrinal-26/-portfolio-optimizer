import { useState, useMemo, useEffect } from 'react';
import type { InvestorProfile, Scenario, OptimizationResult, RebalancingSuggestion } from './engine/types';
import { PortfolioOptimizerEngine } from './engine/PortfolioOptimizer';

// ─── New Stitch UI Components ───────────────────────────
import { AppShell } from './components/AppShell';
import { DashboardPage } from './components/DashboardPage';
import { BuilderPage } from './components/BuilderPage';
import { RiskPage } from './components/RiskPage';
import { AnalyticsPage } from './components/AnalyticsPage';
import { ESGPage } from './components/ESGPage';
import { AuthPage } from './components/AuthPage';
import type { AuthSession } from './lib/auth';
import { clearStoredSession, loadStoredSession, logout, saveSession } from './lib/auth';
import { useStockData } from './lib/useStockData';

type Page = 'dashboard' | 'builder' | 'risk' | 'analytics' | 'esg';

const PROFILE_CONSTRAINTS: Partial<Record<InvestorProfile, { budget: number; risk: number; liquidity: number }>> = {
  Conservative: { budget: 50, risk: 10, liquidity: 8 },
  Moderate: { budget: 65, risk: 15, liquidity: 6 },
  Aggressive: { budget: 80, risk: 25, liquidity: 4 },
};

function extractSymbol(name: string): string {
  const match = name.match(/\(([^)]+)\)/);
  return match ? match[1] : '';
}

function App() {
  const [session, setSession] = useState<AuthSession | null>(() => loadStoredSession());
  const [activePage, setActivePage] = useState<Page>('dashboard');

  const [budgetConstraint, setBudgetConstraint] = useState<number>(65);
  const [riskCeilingLimit, setRiskCeilingLimit] = useState<number>(15);
  const [minLiquidityThreshold, setMinLiquidityThreshold] = useState<number>(6);
  const [investorProfile, setInvestorProfile] = useState<InvestorProfile>('Moderate');
  const [scenario] = useState<Scenario>('Normal');

  // Live quotes stream
  const { quotes, connectionState, lastUpdated } = useStockData();

  // Sync investor profile → constraints
  const handleProfileChange = (profile: InvestorProfile) => {
    const constraints = PROFILE_CONSTRAINTS[profile];
    setInvestorProfile(profile);
    if (!constraints) return;
    setBudgetConstraint(constraints.budget);
    setRiskCeilingLimit(constraints.risk);
    setMinLiquidityThreshold(constraints.liquidity);
  };

  const [customAssets, setCustomAssets] = useState<Asset[]>([]);

  const baseDataset = useMemo(() => {
    return [...PortfolioOptimizerEngine.getInitialDataset(), ...customAssets];
  }, [customAssets]);

  // Incorporate live quotes into dataset
  const liveDataset = useMemo(() => {
    return baseDataset.map(asset => {
      const sym = extractSymbol(asset.name);
      const quote = quotes[sym];
      if (quote) {
        const expectedReturn = quote.changePercent / 100;
        return {
          ...asset,
          expectedReturn,
          riskToReturnRatio: asset.risk > 0 ? (expectedReturn * 100) / asset.risk : 0
        };
      }
      return asset;
    });
  }, [baseDataset, quotes]);

  const handleAddAsset = (newAsset: Asset) => {
    setCustomAssets(prev => [...prev, newAsset]);
    setSelectedIds(prev => {
      const next = new Set(prev);
      next.add(newAsset.name);
      return next;
    });
  };

  const scenarioDataset = useMemo(
    () => PortfolioOptimizerEngine.applyScenario(liveDataset, scenario),
    [liveDataset, scenario]
  );

  // Lifted selection state
  const [selectedIds, setSelectedIds] = useState<Set<string>>(() => new Set());

  // Run initial or explicit knapsack solver
  const runKnapsackSolver = () => {
    const result = PortfolioOptimizerEngine.optimize(scenarioDataset, budgetConstraint, riskCeilingLimit, minLiquidityThreshold);
    setSelectedIds(new Set(result.selectedAssets.map(a => a.name)));
  };

  // Run solver on initial load or constraint changes
  useEffect(() => {
    const result = PortfolioOptimizerEngine.optimize(scenarioDataset, budgetConstraint, riskCeilingLimit, minLiquidityThreshold);
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSelectedIds(new Set(result.selectedAssets.map(a => a.name)));
  }, [scenarioDataset, budgetConstraint, riskCeilingLimit, minLiquidityThreshold]);

  // Compute portfolio selection based on manual checkboxes
  const currentSelectedAssets = useMemo(() => {
    return scenarioDataset.filter(a => selectedIds.has(a.name));
  }, [scenarioDataset, selectedIds]);

  const optimizationResult = useMemo((): OptimizationResult => {
    let spentBudget = 0;
    let totalRisk = 0;
    let totalLiquidity = 0;
    let totalExpectedReturnsSum = 0;
    const sectorCosts: Record<string, number> = {};

    currentSelectedAssets.forEach(a => {
      spentBudget += a.cost;
      totalRisk += a.risk;
      totalLiquidity += a.liquidity;
      totalExpectedReturnsSum += (a.expectedReturn * a.cost);
      sectorCosts[a.sector] = (sectorCosts[a.sector] || 0) + a.cost;
    });

    const averageLiquidity = currentSelectedAssets.length > 0 ? totalLiquidity / currentSelectedAssets.length : 0;
    const averageWeightedReturn = spentBudget > 0 ? totalExpectedReturnsSum / spentBudget : 0;
    const portfolioRiskToReturnRatio = totalRisk > 0 ? (averageWeightedReturn * 100) / totalRisk : 0;

    const sectorContributions: Record<string, { costSum: number; percentageOfSelected: number; isConcentrationRisk: boolean }> = {};
    for (const [sector, costSum] of Object.entries(sectorCosts)) {
      const percentageOfSelected = spentBudget > 0 ? (costSum / spentBudget) * 100 : 0;
      sectorContributions[sector] = {
        costSum,
        percentageOfSelected,
        isConcentrationRisk: percentageOfSelected > 40.0
      };
    }

    const unselectedAssets = scenarioDataset.filter(a => !selectedIds.has(a.name));
    const rebalancingSuggestions: RebalancingSuggestion[] = [];
    const sortedSelected = [...currentSelectedAssets].sort((a, b) => (a.riskToReturnRatio || 0) - (b.riskToReturnRatio || 0));
    const sortedUnselected = [...unselectedAssets].sort((a, b) => (b.riskToReturnRatio || 0) - (a.riskToReturnRatio || 0));

    if (sortedSelected.length > 0 && sortedUnselected.length > 0) {
      const worstSelected = sortedSelected[0];
      const bestUnselected = sortedUnselected[0];
      
      if ((bestUnselected.riskToReturnRatio || 0) > (worstSelected.riskToReturnRatio || 0) * 1.2) {
        rebalancingSuggestions.push({
          action: 'Sell',
          assetName: worstSelected.name,
          reason: `Low risk-adjusted return ratio (${(worstSelected.riskToReturnRatio || 0).toFixed(2)})`
        });
        rebalancingSuggestions.push({
          action: 'Buy',
          assetName: bestUnselected.name,
          reason: `High return potential for its risk (${(bestUnselected.riskToReturnRatio || 0).toFixed(2)})`
        });
      }
    }

    return {
      selectedAssets: currentSelectedAssets,
      spentBudget,
      totalRisk,
      averageLiquidity,
      totalExpectedReturnsSum,
      averageWeightedReturn,
      isRiskCeilingExceeded: totalRisk > riskCeilingLimit,
      sectorContributions,
      rebalancingSuggestions,
      portfolioRiskToReturnRatio
    };
  }, [currentSelectedAssets, scenarioDataset, selectedIds, riskCeilingLimit]);

  const healthReport = useMemo(
    () => PortfolioOptimizerEngine.calculateHealthScore(optimizationResult.selectedAssets, budgetConstraint),
    [optimizationResult, budgetConstraint]
  );

  const crashResult = useMemo(
    () => PortfolioOptimizerEngine.simulateCrash(optimizationResult.selectedAssets),
    [optimizationResult.selectedAssets]
  );

  // ESG Auto-rebalance: select the highest-ESG assets that fit within budget
  const handleAutoRebalance = () => {
    const esgBudget = 80;
    const esgRiskLimit = 20;
    const esgLiquidityMin = 5;

    setBudgetConstraint(esgBudget);
    setRiskCeilingLimit(esgRiskLimit);
    setMinLiquidityThreshold(esgLiquidityMin);
    setInvestorProfile('Custom');

    // Sort assets by ESG score (highest first), then pick greedily within budget
    const eligible = scenarioDataset
      .filter(a => a.liquidity >= esgLiquidityMin)
      .sort((a, b) => (b.esgScore ?? 0) - (a.esgScore ?? 0));

    const picked = new Set<string>();
    let remaining = esgBudget;
    let totalRisk = 0;

    for (const asset of eligible) {
      if (asset.cost <= remaining && totalRisk + asset.risk <= esgRiskLimit) {
        picked.add(asset.name);
        remaining -= asset.cost;
        totalRisk += asset.risk;
      }
    }

    setSelectedIds(picked);
  };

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
            connectionState={connectionState}
            lastUpdated={lastUpdated}
            quotes={quotes}
          />
        );
      case 'builder':
        return (
          <BuilderPage
            dataset={scenarioDataset}
            optimizationResult={optimizationResult}
            budgetConstraint={budgetConstraint}
            onBudgetChange={setBudgetConstraint}
            riskCeilingLimit={riskCeilingLimit}
            onRiskChange={setRiskCeilingLimit}
            investorProfile={investorProfile}
            onProfileChange={handleProfileChange}
            onRunOptimization={runKnapsackSolver}
            selectedIds={selectedIds}
            setSelectedIds={setSelectedIds}
            onAddAsset={handleAddAsset}
          />
        );
      case 'risk':
        return (
          <RiskPage
            optimizationResult={optimizationResult}
            crashResult={crashResult}
            onRebalance={handleAutoRebalance}
          />
        );
      case 'analytics':
        return (
          <AnalyticsPage
            optimizationResult={optimizationResult}
            healthReport={healthReport}
            budgetConstraint={budgetConstraint}
            dataset={scenarioDataset}
          />
        );
      case 'esg':
        return (
          <ESGPage
            optimizationResult={optimizationResult}
            healthReport={healthReport}
            onAutoRebalance={handleAutoRebalance}
          />
        );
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
    >
      {renderPage()}
    </AppShell>
  );
}

export default App;
