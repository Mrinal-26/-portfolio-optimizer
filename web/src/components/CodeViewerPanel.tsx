import React, { useState } from 'react';
import { Info, Copy, Check } from 'lucide-react';

export const CodeViewerPanel: React.FC = () => {
  const [copied, setCopied] = useState(false);

  const code = `// ===================================================================
//         ADAPTIVE RISK-AWARE PORTFOLIO OPTIMIZER (TypeScript Engine)
// ===================================================================

export function optimize(allAssets: Asset[], budget: number, riskLimit: number, minLiquidity: number) {
  const filtered = allAssets.filter(a => a.liquidity >= minLiquidity);
  const n = filtered.length;

  if (n === 0 || budget <= 0) return emptyResult();

  // 0/1 Knapsack DP
  const dp: number[][] = Array.from({ length: n + 1 }, () => Array(budget + 1).fill(0.0));

  for (let i = 1; i <= n; i++) {
    const itemCost = filtered[i - 1].cost;
    const itemReturnVal = filtered[i - 1].expectedReturn;

    for (let w = 0; w <= budget; w++) {
      if (itemCost <= w) {
        const includeVal = dp[i - 1][w - itemCost] + itemReturnVal;
        const excludeVal = dp[i - 1][w];
        dp[i][w] = Math.max(includeVal, excludeVal);
      } else {
        dp[i][w] = dp[i - 1][w];
      }
    }
  }

  // Backtracking
  const selectedAssets: Asset[] = [];
  let currBudget = budget;
  for (let i = n; i > 0; i--) {
    const itemCost = filtered[i - 1].cost;
    if (itemCost <= currBudget && (dp[i][currBudget] - dp[i - 1][currBudget] > 1e-9)) {
      selectedAssets.push(filtered[i - 1]);
      currBudget -= itemCost;
    }
  }

  selectedAssets.reverse();
  // ... metrics calculation
  return result;
}`;

  const handleCopy = () => {
    navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="animate-fade" style={{ height: '100%', display: 'flex', flexDirection: 'column', padding: '24px', gap: '24px' }}>
      
      <div className="card">
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
          <Info size={16} color="var(--brand-cyan)" />
          <h3 style={{ fontSize: '14px', fontWeight: 700 }}>Dynamic Programming transition details</h3>
        </div>
        
        <p style={{ fontSize: '12px', color: 'var(--text-secondary)', lineHeight: 1.6, marginBottom: '16px' }}>
          The application implements 0/1 Multi-Constraint Knapsack Solver using a 2D matrix. Let state dp[i][w] represent the optimal return utilizing a subset of items up to asset index i within a current budget allocation sub-limit w. Transition equation:<br/><br/>
          <span className="font-mono" style={{ color: 'white' }}>  dp[i][w] = max( dp[i-1][w], dp[i-1][w - cost] + return_val )</span><br/><br/>
          Reconstruction Backtracking traces index N backward to safely identify items forming the optimal configuration.
        </p>

        <button 
          onClick={handleCopy}
          style={{ width: '100%', padding: '10px', backgroundColor: '#0284c7', color: 'white', border: 'none', borderRadius: '6px', fontWeight: 700, fontSize: '13px', cursor: 'pointer', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '8px', transition: 'background-color 0.2s' }}
          onMouseOver={e => e.currentTarget.style.backgroundColor = '#0369a1'}
          onMouseOut={e => e.currentTarget.style.backgroundColor = '#0284c7'}
        >
          {copied ? <Check size={16} /> : <Copy size={16} />}
          {copied ? "Copied!" : "Copy TypeScript Engine Code to Clipboard"}
        </button>
      </div>

      <div style={{ flex: 1, backgroundColor: 'var(--bg-terminal)', border: '1px solid var(--border-color)', borderRadius: '8px', padding: '16px', overflowY: 'auto' }}>
        <pre className="font-mono" style={{ fontSize: '12px', color: '#a5f3fc', margin: 0 }}>
          {code}
        </pre>
      </div>

    </div>
  );
};
