import React from 'react';
import { Settings, AlertTriangle, TrendingUp, Globe } from 'lucide-react';
import type { Asset, OptimizationResult, HealthReportResult, CrashSimulationResult, InvestorProfile, Scenario } from '../engine/types';

interface SidebarProps {
  budgetConstraint: number;
  onBudgetChange: (val: number) => void;
  riskCeilingLimit: number;
  onRiskChange: (val: number) => void;
  minLiquidityThreshold: number;
  onLiquidityChange: (val: number) => void;
  dataset: Asset[];
  optimizationResult: OptimizationResult;
  healthReportResult: HealthReportResult;
  crashSimulationResult: CrashSimulationResult;
  isShockApplied: boolean;
  onToggleShock: (val: boolean) => void;
  investorProfile: InvestorProfile;
  onProfileChange: (val: InvestorProfile) => void;
  scenario: Scenario;
  onScenarioChange: (val: Scenario) => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  budgetConstraint,
  onBudgetChange,
  riskCeilingLimit,
  onRiskChange,
  minLiquidityThreshold,
  onLiquidityChange,
  optimizationResult,
  healthReportResult,
  crashSimulationResult,
  isShockApplied,
  onToggleShock,
  investorProfile,
  onProfileChange,
  scenario,
  onScenarioChange,
}) => {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      {/* Header */}
      <div style={{ padding: '16px', borderBottom: '1px solid var(--border-color)', backgroundColor: 'var(--bg-slate-dark)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
          <div style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: 'var(--brand-emerald)' }}></div>
          <span style={{ fontSize: '11px', fontWeight: 700, color: 'var(--brand-cyan)', fontFamily: "'JetBrains Mono', monospace" }}>
            QUANT-ENGINE CORE v2.4
          </span>
        </div>
        <h2 style={{ fontSize: '18px', fontWeight: 900 }}>Portfolio Optimizer</h2>
      </div>

      <div style={{ flex: 1, overflowY: 'auto', padding: '16px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
        
        {/* Sliders */}
        <div className="card animate-fade">
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
            <Settings size={16} color="var(--brand-cyan)" />
            <h3 style={{ fontSize: '14px', fontWeight: 700 }}>Asset Optimizer Constraints</h3>
          </div>
          
          <div style={{ marginBottom: '16px' }}>
            <div className="slider-label-row">
              <span style={{ color: 'var(--text-secondary)' }}>Investor Profile:</span>
            </div>
            <div style={{ display: 'flex', gap: '4px', background: 'var(--bg-slate-dark)', padding: '4px', borderRadius: '4px' }}>
              {['Conservative', 'Moderate', 'Aggressive', 'Custom'].map((prof) => (
                <button
                  key={prof}
                  onClick={() => onProfileChange(prof as InvestorProfile)}
                  style={{
                    flex: 1,
                    padding: '4px 0',
                    fontSize: '10px',
                    fontWeight: 700,
                    cursor: 'pointer',
                    background: investorProfile === prof ? 'var(--brand-cyan)' : 'transparent',
                    color: investorProfile === prof ? '#000' : 'var(--text-secondary)',
                    border: 'none',
                    borderRadius: '2px',
                    transition: 'all 0.2s',
                  }}
                >
                  {prof}
                </button>
              ))}
            </div>
          </div>

          <div className="slider-container">
            <div className="slider-label-row">
              <span style={{ color: 'var(--text-secondary)' }}>Capital Budget ($):</span>
              <span style={{ color: 'var(--brand-cyan)', fontWeight: 700, fontFamily: "'JetBrains Mono', monospace" }}>
                {budgetConstraint} (spent: {optimizationResult.spentBudget})
              </span>
            </div>
            <input type="range" min="10" max="100" value={budgetConstraint} onChange={e => onBudgetChange(Number(e.target.value))} />
          </div>

          <div className="slider-container">
            <div className="slider-label-row">
              <span style={{ color: 'var(--text-secondary)' }}>Risk Ceiling (1-50):</span>
              <span style={{ color: 'var(--brand-cyan)', fontWeight: 700, fontFamily: "'JetBrains Mono', monospace" }}>
                {riskCeilingLimit} (spent: {optimizationResult.totalRisk})
              </span>
            </div>
            <input type="range" min="1" max="50" value={riskCeilingLimit} onChange={e => onRiskChange(Number(e.target.value))} />
          </div>

          <div className="slider-container">
            <div className="slider-label-row">
              <span style={{ color: 'var(--text-secondary)' }}>Min Liquidity (1-10):</span>
              <span style={{ color: 'var(--brand-cyan)', fontWeight: 700, fontFamily: "'JetBrains Mono', monospace" }}>
                {minLiquidityThreshold}/10
              </span>
            </div>
            <input type="range" min="1" max="10" value={minLiquidityThreshold} onChange={e => onLiquidityChange(Number(e.target.value))} />
          </div>
        </div>

        {/* Risk Warning */}
        {optimizationResult.isRiskCeilingExceeded && (
          <div className="animate-fade" style={{ backgroundColor: '#451a03', border: '1px solid #b45309', borderRadius: '8px', padding: '12px', display: 'flex', gap: '8px' }}>
            <AlertTriangle size={16} color="#fbbf24" style={{ flexShrink: 0, marginTop: '2px' }} />
            <span style={{ fontSize: '11px', color: '#ffe082', fontWeight: 600 }}>
              RISK WARNING: Portfolio risk rating ({optimizationResult.totalRisk}) exceeds configured cap ({riskCeilingLimit})!
            </span>
          </div>
        )}

        {/* Health / Yield Box */}
        <div style={{ display: 'flex', gap: '12px' }}>
          <div className="card animate-fade" style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
            <span style={{ fontSize: '12px', color: 'var(--text-secondary)', marginBottom: '8px' }}>Health Score</span>
            <div style={{ position: 'relative', width: '60px', height: '60px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              {/* Circular Progress SVG */}
              <svg width="60" height="60" viewBox="0 0 60 60" style={{ transform: 'rotate(-90deg)' }}>
                <circle cx="30" cy="30" r="26" fill="none" stroke="var(--bg-slate-dark)" strokeWidth="6" />
                <circle cx="30" cy="30" r="26" fill="none" 
                  stroke={healthReportResult.overallHealthScore >= 80 ? "var(--brand-emerald)" : healthReportResult.overallHealthScore >= 60 ? "var(--brand-amber)" : "var(--brand-red)"} 
                  strokeWidth="6" 
                  strokeDasharray="163.36" 
                  strokeDashoffset={163.36 - (163.36 * healthReportResult.overallHealthScore / 100)} 
                  strokeLinecap="round" 
                  style={{ transition: 'stroke-dashoffset 0.5s ease' }} 
                />
              </svg>
              <span style={{ position: 'absolute', fontWeight: 900, fontFamily: "'JetBrains Mono', monospace", fontSize: '14px' }}>
                {Math.round(healthReportResult.overallHealthScore)}
              </span>
            </div>
            <span style={{ marginTop: '8px', fontSize: '10px', fontWeight: 700, color: healthReportResult.overallHealthScore >= 80 ? "var(--brand-emerald)" : healthReportResult.overallHealthScore >= 60 ? "var(--brand-amber)" : "var(--brand-red)" }}>
              {healthReportResult.overallHealthScore >= 80 ? "EXCELLENT" : healthReportResult.overallHealthScore >= 60 ? "MODERATE" : "CRITICAL"}
            </span>
          </div>

          <div className="card animate-fade" style={{ flex: 1.2 }}>
            <span style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>Return Yield Summary</span>
            <div style={{ marginTop: '8px', display: 'flex', flexDirection: 'column', gap: '4px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px' }}>
                <span style={{ color: 'var(--text-secondary)' }}>Allocated Profit</span>
                <span style={{ color: 'var(--brand-emerald)', fontWeight: 700, fontFamily: "'JetBrains Mono', monospace" }}>
                  ${optimizationResult.totalExpectedReturnsSum.toFixed(2)}
                </span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px' }}>
                <span style={{ color: 'var(--text-secondary)' }}>Weighted Ret</span>
                <span style={{ color: 'white', fontWeight: 700, fontFamily: "'JetBrains Mono', monospace" }}>
                  {((isShockApplied ? optimizationResult.averageWeightedReturn * 0.85 : optimizationResult.averageWeightedReturn) * 100).toFixed(2)}%
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Shock Simulation Card */}
        <div className="card animate-fade" style={{ border: isShockApplied ? '1px solid var(--brand-red)' : undefined }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <AlertTriangle size={16} color={isShockApplied ? "var(--brand-red)" : "var(--brand-amber)"} />
              <div>
                <h3 style={{ fontSize: '13px', fontWeight: 700 }}>Market Stress Test</h3>
                <span style={{ fontSize: '9px', color: 'var(--text-secondary)' }}>Tech -20%, Bank -10%, Health -5%</span>
              </div>
            </div>
            <label className="switch">
              <input type="checkbox" checked={isShockApplied} onChange={e => onToggleShock(e.target.checked)} />
              <span className="slider-toggle"></span>
            </label>
          </div>

          {isShockApplied && (
            <div style={{ marginTop: '12px', borderTop: '1px solid rgba(239, 68, 68, 0.3)', paddingTop: '12px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <span style={{ fontSize: '9px', color: 'var(--text-secondary)', display: 'block' }}>PRE-SHOCK PROFIT</span>
                  <span style={{ fontSize: '14px', color: 'var(--brand-emerald)', fontWeight: 700, fontFamily: "'JetBrains Mono', monospace" }}>
                    ${crashSimulationResult.preCrashPortfolioProfit.toFixed(2)}
                  </span>
                </div>
                <TrendingUp size={16} color="var(--brand-red)" style={{ transform: 'scaleY(-1)' }} />
                <div style={{ textAlign: 'right' }}>
                  <span style={{ fontSize: '9px', color: 'var(--text-secondary)', display: 'block' }}>POST-SHOCK PROFIT</span>
                  <span style={{ fontSize: '14px', color: 'var(--brand-red)', fontWeight: 700, fontFamily: "'JetBrains Mono', monospace" }}>
                    ${crashSimulationResult.postCrashPortfolioProfit.toFixed(2)}
                  </span>
                </div>
              </div>
              <div style={{ marginTop: '12px', padding: '6px', backgroundColor: 'rgba(127, 29, 29, 0.4)', borderRadius: '4px', textAlign: 'center' }}>
                <span style={{ fontSize: '10px', color: '#fecdd3', fontWeight: 700, fontFamily: "'JetBrains Mono', monospace" }}>
                  NET LOSS: -${crashSimulationResult.netFiatLoss.toFixed(2)} (-{crashSimulationResult.netPercentageLoss.toFixed(1)}%)
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Macroeconomic Scenario Selector */}
        <div className="card animate-fade">
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
            <Globe size={16} color="var(--brand-cyan)" />
            <h3 style={{ fontSize: '14px', fontWeight: 700 }}>Macroeconomic Scenario</h3>
          </div>
          <select 
            value={scenario} 
            onChange={(e) => onScenarioChange(e.target.value as Scenario)}
            style={{ 
              width: '100%', 
              padding: '8px', 
              background: 'var(--bg-slate-dark)', 
              border: '1px solid var(--border-color)', 
              color: 'white', 
              borderRadius: '4px',
              fontFamily: "'JetBrains Mono', monospace",
              fontSize: '12px'
            }}
          >
            <option value="Normal">Normal Market Condition</option>
            <option value="Bull Market">Bull Market (+Tech, +Bank, +Energy)</option>
            <option value="Bear Market">Bear Market (-Tech, -Bank, -Health)</option>
            <option value="Recession">Recession (+Health, -Bank, -Tech, -Energy)</option>
            <option value="Recovery">Recovery (+Tech, +Bank, +Energy)</option>
          </select>
        </div>
      </div>
    </div>
  );
};
