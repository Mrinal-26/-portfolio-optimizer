import React from 'react';
import type { Asset, OptimizationResult } from '../engine/types';
import { Code, TrendingUp, Check, AlertTriangle, RefreshCw } from 'lucide-react';

interface DashboardPanelProps {
  optimizationResult: OptimizationResult;
  isShockApplied: boolean;
  minLiquidityThreshold: number;
  dataset: Asset[];
}

export const DashboardPanel: React.FC<DashboardPanelProps> = ({
  optimizationResult,
  isShockApplied,
  minLiquidityThreshold,
  dataset
}) => {

  const getSectorColor = (sector: string) => {
    switch(sector) {
      case 'Technology': return '#1e3a8a';
      case 'Banking': return '#065f46';
      case 'Healthcare': return '#701a75';
      default: return '#78350f';
    }
  };

  const getSectorIcon = (sector: string) => {
    switch(sector) {
      case 'Technology': return <Code size={18} color="white" />;
      case 'Banking': return <TrendingUp size={18} color="white" />;
      case 'Healthcare': return <Check size={18} color="white" />;
      default: return <AlertTriangle size={18} color="white" />;
    }
  };

  return (
    <div className="animate-fade" style={{ height: '100%', overflowY: 'auto', padding: '24px', display: 'flex', flexDirection: 'column', gap: '24px' }}>
      
      {/* Allocation List */}
      <div>
        <h3 style={{ fontSize: '15px', fontWeight: 700, marginBottom: '12px' }}>
          DP Optimization Output Portfolio ({optimizationResult.selectedAssets.length} selected)
        </h3>

        {optimizationResult.selectedAssets.length === 0 ? (
          <div className="surface-dark" style={{ padding: '32px', textAlign: 'center', color: 'var(--text-secondary)' }}>
            <span className="font-mono">EMPTY PORTFOLIO<br/>No assets matched liquidity and budget parameters. Adjust sliders.</span>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {optimizationResult.selectedAssets.map((asset, i) => {
              let rawExpRet = asset.expectedReturn;
              if (isShockApplied) {
                if (asset.sector === 'Technology') rawExpRet *= 0.80;
                else if (asset.sector === 'Banking') rawExpRet *= 0.90;
                else if (asset.sector === 'Healthcare') rawExpRet *= 0.95;
              }

              return (
                <div key={i} className="surface-dark" style={{ display: 'flex', alignItems: 'center', padding: '12px' }}>
                  <div style={{ width: '36px', height: '36px', borderRadius: '6px', backgroundColor: getSectorColor(asset.sector), display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                    {getSectorIcon(asset.sector)}
                  </div>
                  
                  <div style={{ marginLeft: '12px', flex: 1 }}>
                    <div style={{ fontSize: '14px', fontWeight: 700, color: 'white' }}>{asset.name}</div>
                    <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>{asset.sector} Sector • Cost spent: ${asset.cost}</div>
                  </div>

                  <div style={{ textAlign: 'right' }}>
                    <div className="font-mono" style={{ fontSize: '14px', fontWeight: 800, color: (isShockApplied && asset.sector !== 'Energy') ? 'var(--brand-red)' : 'var(--brand-emerald)' }}>
                      {(rawExpRet * 100).toFixed(2)}% Return
                    </div>
                    <div className="font-mono" style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>
                      Risk: {asset.risk}/10 • R/R Ratio: {asset.riskToReturnRatio?.toFixed(2)}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Rebalancing Suggestions */}
      {optimizationResult.rebalancingSuggestions && optimizationResult.rebalancingSuggestions.length > 0 && (
        <div className="card" style={{ border: '1px solid var(--brand-cyan)', background: 'rgba(6, 182, 212, 0.05)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '16px' }}>
            <RefreshCw size={18} color="var(--brand-cyan)" />
            <h3 style={{ fontSize: '14px', fontWeight: 700, color: 'white' }}>Smart Rebalancing Suggestions</h3>
          </div>
          
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {optimizationResult.rebalancingSuggestions.map((sug, i) => (
              <div key={i} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 12px', background: 'var(--bg-slate-dark)', borderRadius: '4px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <span style={{ 
                    padding: '2px 8px', 
                    borderRadius: '4px', 
                    fontSize: '10px', 
                    fontWeight: 800,
                    backgroundColor: sug.action === 'Sell' ? 'rgba(239, 68, 68, 0.2)' : 'rgba(16, 185, 129, 0.2)',
                    color: sug.action === 'Sell' ? 'var(--brand-red)' : 'var(--brand-emerald)'
                  }}>
                    {sug.action.toUpperCase()}
                  </span>
                  <span style={{ fontSize: '13px', fontWeight: 600, color: 'white' }}>{sug.assetName}</span>
                </div>
                <span style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>{sug.reason}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Sector Diversification Audit */}
      <div className="card">
        <h3 style={{ fontSize: '14px', fontWeight: 700, marginBottom: '16px' }}>Sector Diversification Audit (M4 Map Check)</h3>
        
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {['Technology', 'Banking', 'Healthcare', 'Energy'].map(sector => {
            const stats = optimizationResult.sectorContributions[sector] || { costSum: 0, percentageOfSelected: 0, isConcentrationRisk: false };
            const { costSum, percentageOfSelected, isConcentrationRisk } = stats;

            return (
              <div key={sector}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
                  <span style={{ fontSize: '13px', fontWeight: 700, color: 'white' }}>{sector}</span>
                  <span className="font-mono" style={{ fontSize: '12px', color: isConcentrationRisk ? 'var(--brand-amber)' : 'var(--text-secondary)' }}>
                    ${costSum} ({percentageOfSelected.toFixed(1)}%)
                  </span>
                </div>
                <div style={{ height: '6px', backgroundColor: 'var(--bg-slate-dark)', borderRadius: '3px', overflow: 'hidden' }}>
                  <div style={{ 
                    height: '100%', 
                    width: `${percentageOfSelected}%`, 
                    backgroundColor: isConcentrationRisk ? '#d97706' : (percentageOfSelected > 0 ? 'var(--brand-emerald)' : 'transparent'),
                    transition: 'width 0.3s ease'
                  }}></div>
                </div>
                {isConcentrationRisk && (
                  <div style={{ fontSize: '10px', fontWeight: 600, color: 'var(--brand-amber)', marginTop: '4px' }}>
                    ⚠️ Concentration warning: Exceeds 40.0% limits! Risk concentration detected.
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Asset Liquidity Filter */}
      <div className="card">
        <h3 style={{ fontSize: '14px', fontWeight: 700, marginBottom: '16px' }}>Asset Liquidity Filter Audit (M3 Pre-Filter)</h3>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          {dataset.map((asset, i) => {
            const isFilteredOut = asset.liquidity < minLiquidityThreshold;
            const isChosen = optimizationResult.selectedAssets.some(a => a.name === asset.name);

            return (
              <div key={i} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ 
                  fontSize: '12px', 
                  fontWeight: 500, 
                  color: isFilteredOut ? '#64748b' : 'white',
                  textDecoration: isFilteredOut ? 'line-through' : 'none'
                }}>
                  {asset.name}
                </span>

                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span className="font-mono" style={{ fontSize: '11px', color: isFilteredOut ? 'var(--brand-red)' : 'var(--brand-cyan)' }}>
                    Liq: {asset.liquidity}/10
                  </span>
                  
                  <div style={{ 
                    padding: '2px 6px', 
                    borderRadius: '4px', 
                    fontSize: '9px', 
                    fontWeight: 700,
                    backgroundColor: isFilteredOut ? '#7f1d1d' : (isChosen ? '#065f46' : '#334155'),
                    color: isFilteredOut ? '#fecdd3' : (isChosen ? '#34d399' : '#94a3b8')
                  }}>
                    {isFilteredOut ? 'FILTERED' : (isChosen ? 'SELECTED' : 'SOLVED OUT')}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

    </div>
  );
};
