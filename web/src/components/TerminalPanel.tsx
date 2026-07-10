import React, { useState, useEffect, useRef } from 'react';
import { List, Settings, AlertTriangle, Activity, RefreshCw } from 'lucide-react';
import type { Asset, OptimizationResult, HealthReportResult, CrashSimulationResult } from '../engine/types';
import { PortfolioOptimizerEngine } from '../engine/PortfolioOptimizer';

interface TerminalPanelProps {
  dataset: Asset[];
  budget: number;
  riskLimit: number;
  minLiquidity: number;
  optimizedResult: OptimizationResult;
  healthReport: HealthReportResult;
  crashResult: CrashSimulationResult;
  onUpdateConstraints: (b: number, r: number, l: number) => void;
}

type LogType = 'CMD' | 'OUT' | 'SUCC' | 'WARN' | 'ERR';
interface LogLine { type: LogType; text: string; }

export const TerminalPanel: React.FC<TerminalPanelProps> = ({
  dataset, budget, riskLimit, minLiquidity, optimizedResult, healthReport, crashResult, onUpdateConstraints
}) => {
  const [logs, setLogs] = useState<LogLine[]>(() => [
    { type: 'OUT', text: '==================================================================' },
    { type: 'SUCC', text: '    ADAPTIVE RISK-AWARE PORTFOLIO ENGINE INITIALIZED [C++17 CORE]' },
    { type: 'OUT', text: '==================================================================' },
    { type: 'OUT', text: '[*] Executable compiled successfully of standard STL headers only.' },
    { type: 'OUT', text: '[*] Simple Moving Average (SMA) return models updated across 5 historical cycles.' },
    { type: 'OUT', text: '[*] 0/1 knapsack multi-constraint dynamic matrices verified.' },
    { type: 'SUCC', text: 'Ready. Type or select menu commands inside this sandbox.' },
    { type: 'CMD', text: 'guest@quant-engine:~$ ./portfolio_optimizer --auto-run' },
    { type: 'OUT', text: `Auto-running initial optimization. spent: $${optimizedResult.spentBudget} / limit: $${budget}. Portfolio ready.` },
  ]);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [logs]);

  const addLog = (type: LogType, text: string) => {
    setLogs(prev => [...prev, { type, text }]);
  };

  const handleViewDataset = () => {
    addLog('CMD', 'guest@quant-engine:~$ 1. View Available Investment Dataset');
    addLog('OUT', 'Generating Investment Dataset report...');
    addLog('OUT', '\n=================== CURRENT INVESTMENT DATASET ===================');
    addLog('OUT', 'Name                     Sector        Cost Hist Returns   Exp Return  Risk Liquidity  R/R Ratio');
    addLog('OUT', '-------------------------------------------------------------------------------------------------');
    dataset.forEach(a => {
      const histStr = a.historicalReturns.map(r => (r >= 0 ? '+' : '') + Math.round(r * 100) + '%').join(',');
      addLog('OUT', `${a.name.padEnd(24)} ${a.sector.padEnd(13)} ${a.cost.toString().padStart(4)}  [${histStr.padEnd(10)}] ${(a.expectedReturn * 100).toFixed(2).padStart(6)}% ${a.risk.toString().padStart(5)} ${a.liquidity.toString().padStart(9)} ${(a.riskToReturnRatio || 0).toFixed(2).padStart(10)}`);
    });
    addLog('OUT', '-------------------------------------------------------------------------------------------------');
  };

  const handleOptimize = () => {
    const b = prompt('Enter Capital Allocation Budget ($):', budget.toString());
    if (!b) return;
    const r = prompt('Enter Maximum Portfolio Risk Limit (1-50):', riskLimit.toString());
    if (!r) return;
    const l = prompt('Enter Minimum Asset Liquidity (1-10):', minLiquidity.toString());
    if (!l) return;

    const bInt = parseInt(b);
    const rInt = parseInt(r);
    const lInt = parseInt(l);

    onUpdateConstraints(bInt, rInt, lInt);

    addLog('CMD', 'guest@quant-engine:~$ 2. Configure Constraints & Run Knapsack Solver');
    addLog('OUT', `INPUTS CONFIGURED:\n - Capital Budget constraint: ${bInt}\n - Portfolio Risk limit: ${rInt}\n - Liquidity threshold: ${lInt}`);
    addLog('OUT', 'Executing 0/1 dynamic programming knapsack engine...');
    
    const freshResult = PortfolioOptimizerEngine.optimize(dataset, bInt, rInt, lInt);
    
    if (freshResult.selectedAssets.length === 0) {
      addLog('WARN', '[!] Optimized Portfolio is Empty! Raise Budget or Lower Liquidity Constraints.');
      return;
    }

    addLog('OUT', '\n==================== OPTIMIZED PORTFOLIO REPORT ====================');
    addLog('OUT', 'Asset Name               Sector          Weight  Exp Return     Risk  Liquidity  R/R Ratio');
    addLog('OUT', '-------------------------------------------------------------------------------------------');
    freshResult.selectedAssets.forEach(a => {
      addLog('OUT', `${a.name.padEnd(24)} ${a.sector.padEnd(13)} ${a.cost.toString().padStart(6)} ${(a.expectedReturn * 100).toFixed(2).padStart(11)}% ${a.risk.toString().padStart(8)} ${a.liquidity.toString().padStart(10)} ${(a.riskToReturnRatio || 0).toFixed(2).padStart(10)}`);
    });
    addLog('OUT', '-------------------------------------------------------------------------------------------');
    addLog('OUT', `Total Allocated Budget spent:       ${freshResult.spentBudget} / ${bInt}`);
    addLog('OUT', `Average Weighted Return Yield:      ${(freshResult.averageWeightedReturn * 100).toFixed(2)}%`);
    addLog('OUT', `Cumulative Return Value (Profit):   ${freshResult.totalExpectedReturnsSum.toFixed(2)}`);
    addLog('OUT', `Total Portfolio Risk Rating:        ${freshResult.totalRisk} / ${rInt}`);
    addLog('OUT', `Average Portfolio Liquidity:        ${freshResult.averageLiquidity.toFixed(1)} / 10`);
    addLog('OUT', `Portfolio Risk-to-Return Ratio:     ${(freshResult.portfolioRiskToReturnRatio || 0).toFixed(2)}`);
    
    if (freshResult.isRiskCeilingExceeded) {
      addLog('ERR', `[!] RISK CONSTRAINT WARNING: Total Risk Rating (${freshResult.totalRisk}) exceeds your configured limit of ${rInt}!`);
    }

    addLog('OUT', '\nSector Diversification Summary:');
    Object.entries(freshResult.sectorContributions).forEach(([sector, stats]) => {
      addLog('OUT', ` - ${sector.padEnd(12)}: Spent: ${stats.costSum} (${stats.percentageOfSelected.toFixed(1)}% of allocated portfolio)`);
      if (stats.isConcentrationRisk) {
        addLog('WARN', `   [!] Concentration Warning: ${sector} exceeds diversified threshold of 40%!`);
      }
    });
    addLog('OUT', '---------------------------------------------------------------------------');
  };

  const handleSimulation = () => {
    addLog('CMD', 'guest@quant-engine:~$ 3. Execute Systemic Market Crash Simulation');
    if (optimizedResult.selectedAssets.length === 0) {
      addLog('WARN', '[!] Warning: No portfolio currently optimized. Allocate capital first.');
      return;
    }
    addLog('OUT', '\n================ SYSTEMIC MARKET CRASH SIMULATION ================');
    addLog('OUT', 'Triggering Systemic Shock Event Parameters:\n - Technology Sector Drops: -20.0%\n - Banking Sector Drops:    -10.0%\n - Healthcare Sector Drops: -5.0%\n - Energy Sector Drops:     No Change');
    addLog('OUT', '---------------------------------------------------------------------------');
    addLog('OUT', 'Selected Asset           Sector           Cost   Pre-Crash Ret  Post-Crash Ret   Net Change');
    addLog('OUT', '---------------------------------------------------------------------------');
    crashResult.assetDetails.forEach(a => {
      addLog('OUT', `${a.name.padEnd(24)} ${a.sector.padEnd(13)} ${a.cost.toString().padStart(4)} ${a.preCrashExpectedReturn.toFixed(2).padStart(15)} ${a.postCrashExpectedReturn.toFixed(2).padStart(15)} ${a.changePct.toFixed(1).padStart(11)}%`);
    });
    addLog('OUT', '---------------------------------------------------------------------------');
    addLog('OUT', `Total Portfolio Cost:               ${crashResult.assetDetails.reduce((sum, a) => sum + a.cost, 0).toFixed(2)}`);
    addLog('OUT', `Pre-Shock Portfolio Profit/Return:  ${crashResult.preCrashPortfolioProfit.toFixed(2)}`);
    addLog('OUT', `Post-Shock Portfolio Profit/Return: ${crashResult.postCrashPortfolioProfit.toFixed(2)}`);
    addLog('ERR', `Systemic Shock Net Loss: ${crashResult.netFiatLoss.toFixed(2)} (${crashResult.netPercentageLoss.toFixed(2)}% return drop)`);
    addLog('OUT', '---------------------------------------------------------------------------');
  };

  const handleAnalytics = () => {
    addLog('CMD', 'guest@quant-engine:~$ 4. View Detailed Portfolio Health Report & Analytics');
    if (optimizedResult.selectedAssets.length === 0) {
      addLog('WARN', '[!] Warn: No portfolio has been optimized yet. Complete optimization first.');
      return;
    }
    addLog('OUT', '\n================= DETAILED PORTFOLIO HEALTH REPORT =================');
    addLog('OUT', 'This quantitative report uses model analytics to evaluate performance:');
    addLog('OUT', '---------------------------------------------------------------------------');
    addLog('OUT', `  1. Yield & Profit Score (Weight: 40%):    ${healthReport.returnScore.toFixed(1)} / 100`);
    addLog('OUT', `     * Target Yield standard: 25.0%. Portfolio Yield: ${(optimizedResult.averageWeightedReturn * 100).toFixed(2)}%`);
    addLog('OUT', `  2. Diversification Score (Weight: 30%):    ${healthReport.diversificationScore.toFixed(1)} / 100`);
    addLog('OUT', `     * Sector coverage: ${healthReport.sectorCoverageCount} of 4 unique sectors. Max Sector Concentration: ${(healthReport.maxSectorConcentration * 100).toFixed(1)}%`);
    addLog('OUT', `  3. Liquidity Support Score (Weight: 20%):  ${healthReport.liquidityScore.toFixed(1)} / 100`);
    addLog('OUT', `     * Average Liquidity Ratio: ${healthReport.avgLiquidityRating.toFixed(1)} / 10`);
    addLog('OUT', `  4. Stress Stability Score (Weight: 10%):   ${healthReport.stabilityScore.toFixed(1)} / 100`);
    addLog('OUT', `     * Base volatility rating. Average Volatility/Risk: ${healthReport.avgRiskRating.toFixed(1)} / 10`);
    addLog('OUT', '---------------------------------------------------------------------------');
    
    const ratingText = healthReport.overallHealthScore >= 80 ? "EXCELLENT" : healthReport.overallHealthScore >= 60 ? "GOOD/MODERATE" : "CRITICAL POOR";
    const clr = healthReport.overallHealthScore >= 80 ? "SUCC" : healthReport.overallHealthScore >= 60 ? "WARN" : "ERR";
    addLog(clr as LogType, `  >> OVERALL PORTFOLIO HEALTH SCORE: ${healthReport.overallHealthScore.toFixed(1)} / 100 (${ratingText})`);
    addLog('OUT', '---------------------------------------------------------------------------');
  };

  const handleClear = () => {
    setLogs([]);
    addLog('OUT', '[*] Memory trace flushed. Console virtual parameters reset.');
    addLog('SUCC', '[*] Ready. Select any sandbox command code.');
  };

  const handleRebalance = () => {
    addLog('CMD', 'guest@quant-engine:~$ 5. Get Smart Portfolio Rebalancing Suggestions');
    if (!optimizedResult.rebalancingSuggestions || optimizedResult.rebalancingSuggestions.length === 0) {
      addLog('SUCC', '\n[+] Your portfolio is highly efficient. No smart rebalancing suggestions at this time.');
      return;
    }
    
    addLog('OUT', '\n================= SMART REBALANCING SUGGESTIONS =================');
    addLog('OUT', 'To improve your risk-adjusted returns, consider the following swaps:');
    optimizedResult.rebalancingSuggestions.forEach(sug => {
      if (sug.action === 'Sell') {
        addLog('ERR', `[-] SELL: ${sug.assetName.padEnd(24)} | ${sug.reason}`);
      } else {
        addLog('SUCC', `[+] BUY:  ${sug.assetName.padEnd(24)} | ${sug.reason}`);
      }
    });
    addLog('OUT', '---------------------------------------------------------------------------');
  };

  return (
    <div className="terminal-panel animate-fade">
      <div className="terminal-toolbar">
        <button className="terminal-btn" onClick={handleViewDataset}><List size={14} color="var(--brand-cyan)" /> 1. View Dataset</button>
        <button className="terminal-btn" onClick={handleOptimize}><Settings size={14} color="var(--brand-cyan)" /> 2. Optimize (DP)</button>
        <button className="terminal-btn" onClick={handleSimulation}><AlertTriangle size={14} color="var(--brand-amber)" /> 3. Run Crash</button>
        <button className="terminal-btn" onClick={handleAnalytics}><Activity size={14} color="var(--brand-emerald)" /> 4. Analytics</button>
        <button className="terminal-btn" onClick={handleRebalance}><RefreshCw size={14} color="var(--brand-cyan)" /> 5. Rebalance</button>
        <button className="terminal-btn terminal-btn-danger" onClick={handleClear}><RefreshCw size={14} color="white" /> 6. Clear</button>
      </div>

      <div className="terminal-output" ref={scrollRef}>
        {logs.map((log, i) => {
          let className = 'log-out';
          if (log.type === 'CMD') className = 'log-cmd';
          else if (log.type === 'SUCC') className = 'log-succ';
          else if (log.type === 'WARN') className = 'log-warn';
          else if (log.type === 'ERR') className = 'log-err';

          return (
            <div key={i} className={className} style={{ whiteSpace: 'pre-wrap', marginBottom: '2px' }}>
              {log.text}
            </div>
          );
        })}
      </div>
    </div>
  );
};
