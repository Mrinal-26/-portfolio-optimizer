import type { Asset, OptimizationResult, InvestorProfile } from '../engine/types';
import { sectorColor } from '../lib/sectors';
import { AllocatedList } from './builder/AllocatedList';
import { DpView } from './builder/DpView';

interface BuilderPageProps {
  dataset: Asset[];
  excludedAssets: Set<string>;
  onToggleAsset: (name: string) => void;
  optimizationResult: OptimizationResult;
  budgetConstraint: number;
  onBudgetChange: (v: number) => void;
  riskCeilingLimit: number;
  onRiskChange: (v: number) => void;
  minLiquidity: number;
  onLiquidityChange: (v: number) => void;
  investorProfile: InvestorProfile;
  onProfileChange: (p: InvestorProfile) => void;
  onReset: () => void;
  onRunOptimization: () => void;
}

function riskBadge(risk: number) {
  if (risk >= 8) return { label: 'Critical', cls: 'badge-red' };
  if (risk >= 6) return { label: 'High', cls: 'badge-gold' };
  if (risk >= 4) return { label: 'Medium', cls: 'badge-blue' };
  return { label: 'Low', cls: 'badge-green' };
}



export function BuilderPage({
  dataset, excludedAssets, onToggleAsset, optimizationResult,
  budgetConstraint, onBudgetChange,
  riskCeilingLimit, onRiskChange,
  minLiquidity, onLiquidityChange,
  investorProfile, onProfileChange,
  onReset, onRunOptimization,
}: BuilderPageProps) {
  const chosen = new Set(optimizationResult.selectedAssets.map(a => a.name));

  const utilized = budgetConstraint > 0
    ? Math.min(100, (optimizationResult.spentBudget / budgetConstraint) * 100)
    : 0;

  const totalCost = optimizationResult.spentBudget;
  const expectedProfit = optimizationResult.totalExpectedReturnsSum;
  const universe = dataset.filter(a => !excludedAssets.has(a.name) && a.liquidity >= minLiquidity).length;
  const dpCells = (universe + 1) * (Math.max(0, Math.floor(budgetConstraint)) + 1) * (Math.max(0, Math.floor(riskCeilingLimit)) + 1);

  const PROFILES: InvestorProfile[] = ['Conservative', 'Moderate', 'Aggressive'];

  return (
    <div className="rsp-stack" style={{ display: 'flex', height: '100%', overflow: 'hidden' }}>

      {/* ── Left: Input Constraints ─── */}
      <aside style={{
        width: 248, flexShrink: 0, height: 'calc(100vh - 64px)',
        borderRight: '1px solid var(--outline-variant)',
        background: 'var(--surface)',
        padding: 24, display: 'flex', flexDirection: 'column', gap: 24,
        overflowY: 'auto'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <span className="section-label">Input Constraints</span>
          <span className="material-symbols-outlined" style={{ color: 'var(--primary)', fontSize: 18 }}>tune</span>
        </div>

        {/* Budget */}
        <div>
          <label className="form-label" htmlFor="builder-budget">Total Budget (M)</label>
          <div style={{ position: 'relative' }}>
            <span style={{
              position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)',
              color: 'var(--on-surface-variant)', fontFamily: 'JetBrains Mono', fontSize: 14
            }}>$</span>
            <input
              id="builder-budget"
              type="number"
              className="form-input"
              style={{ paddingLeft: 24 }}
              value={budgetConstraint}
              min={1} max={500} step={1}
              onChange={e => onBudgetChange(Math.min(500, Math.max(0, Math.floor(Number(e.target.value) || 0))))}
            />
          </div>
        </div>

        {/* Risk */}
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
            <label className="form-label" style={{ marginBottom: 0 }} htmlFor="builder-risk">Max Risk Tolerance</label>
            <span style={{ fontFamily: 'JetBrains Mono', fontSize: 12, color: 'var(--tertiary)' }}>
              {riskCeilingLimit} / 30
            </span>
          </div>
          <input
            id="builder-risk"
            type="range" min={1} max={30} value={riskCeilingLimit}
            onChange={e => onRiskChange(Number(e.target.value))}
            style={{ accentColor: 'var(--warning)' }}
          />
        </div>

        {/* Liquidity */}
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
            <label className="form-label" style={{ marginBottom: 0 }} htmlFor="builder-liq">Min Liquidity</label>
            <span style={{ fontFamily: 'JetBrains Mono', fontSize: 12, color: 'var(--primary)' }}>
              {minLiquidity} / 10
            </span>
          </div>
          <input
            id="builder-liq"
            type="range" min={1} max={10} value={minLiquidity}
            onChange={e => onLiquidityChange(Number(e.target.value))}
          />
        </div>

        {/* Investor Profile */}
        <div>
          <label className="form-label" style={{ marginBottom: 8 }}>Investor Profile</label>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            {PROFILES.map(p => (
              <button
                key={p}
                onClick={() => onProfileChange(p)}
                style={{
                  display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                  padding: '8px 12px',
                  border: `1px solid ${investorProfile === p ? 'var(--primary)' : 'var(--outline-variant)'}`,
                  borderRadius: 4,
                  background: investorProfile === p ? 'var(--primary-container)' : 'transparent',
                  cursor: 'pointer', transition: 'border-color 150ms ease, background-color 150ms ease'
                }}
              >
                <span style={{ fontSize: 14, color: investorProfile === p ? 'var(--primary)' : 'var(--on-surface)' }}>{p}</span>
                <span className="material-symbols-outlined" style={{
                  fontSize: 16, color: 'var(--primary)',
                  opacity: investorProfile === p ? 1 : 0
                }}>check_circle</span>
              </button>
            ))}
            {investorProfile === 'Custom' && (
              <span style={{ fontSize: 11, color: 'var(--on-surface-variant)' }}>Custom constraints in use</span>
            )}
          </div>
        </div>

        {/* Footer */}
        <div style={{ marginTop: 'auto', borderTop: '1px solid var(--outline-variant)', paddingTop: 16 }}>
          <div style={{ display: 'flex', gap: 8, marginBottom: 12, color: 'var(--on-surface-variant)', fontSize: 11, lineHeight: 1.5 }}>
            <span className="material-symbols-outlined" style={{ fontSize: 16, flexShrink: 0, marginTop: 1 }}>info</span>
            <p>The DP table dp[i][w][r] (assets × budget × risk) is rebuilt on every change, so the selection never exceeds the budget or the risk limit.</p>
          </div>
          <button className="btn btn-ghost" style={{ width: '100%', justifyContent: 'center' }} onClick={onReset}>
            RESET PARAMETERS
          </button>
        </div>
      </aside>

      {/* ── Center: Investments Table ─── */}
      <section style={{
        flex: 1, height: 'calc(100vh - 64px)', display: 'flex',
        flexDirection: 'column', padding: 24, background: 'var(--background)',
        overflowY: 'auto', gap: 20
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <div>
            <h1 className="section-headline" style={{ marginBottom: 4 }}>Portfolio Workspace</h1>
            <p style={{ fontSize: 14, color: 'var(--on-surface-variant)' }}>
              Choose which instruments the knapsack may pick from. Highlighted rows are the DP's optimal selection.
            </p>
          </div>
        </div>

        {/* Budget Utilization Bar */}
        <div style={{
          background: 'var(--surface-container)',
          border: '1px solid var(--outline-variant)',
          borderRadius: 12, padding: 16
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
            <span className="section-label">Current Budget Utilization</span>
            <span style={{ fontFamily: 'JetBrains Mono', fontSize: 14, color: 'var(--primary)' }}>
              {utilized.toFixed(1)}% — ${optimizationResult.spentBudget.toFixed(1)}M / ${budgetConstraint}M
            </span>
          </div>
          <div className="progress-track" style={{ height: 12, background: 'var(--surface-highest)', border: '1px solid var(--outline-variant)' }}>
            <div className="progress-fill" style={{ transform: `scaleX(${utilized / 100})` }} />
          </div>
        </div>

        {/* Assets Table */}
        <div style={{
          flex: 1, border: '1px solid var(--outline-variant)',
          borderRadius: 12, overflow: 'auto',
          background: 'var(--surface)'
        }}>
          <table className="data-table compact">
            <thead>
              <tr>
                <th>Asset</th>
                <th style={{ textAlign: "right" }}>Cost</th>
                <th style={{ textAlign: "right" }}>Return</th>
                <th style={{ textAlign: "right" }}>Profit</th>
                <th style={{ textAlign: 'right' }}>Risk</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {dataset.map(asset => {
                const rb = riskBadge(asset.risk);
                const isIncluded = !excludedAssets.has(asset.name);
                const isChosen = chosen.has(asset.name);
                const liquidityOk = asset.liquidity >= minLiquidity;
                const dotColor = sectorColor(asset.sector);
                const status = !isIncluded ? { label: 'Excluded', cls: 'badge-red' }
                  : !liquidityOk ? { label: 'Illiquid', cls: 'badge-gold' }
                  : isChosen ? { label: 'Selected', cls: 'badge-green' }
                  : { label: 'Candidate', cls: 'badge-blue' };
                // Treat float noise (e.g. PFE's 5-period average of exactly 0) as zero, not "-0.0%"
                const ret = Math.abs(asset.expectedReturn) < 1e-9 ? 0 : asset.expectedReturn;
                const profit = ret * asset.cost;
                return (
                  <tr key={asset.name} style={{
                    opacity: isIncluded && liquidityOk ? 1 : 0.55,
                    background: isChosen ? 'var(--success-soft)' : undefined,
                  }}>
                    <td style={{ padding: '10px 12px', whiteSpace: 'normal', minWidth: 140 }}>
                      <div style={{ fontSize: 13, fontWeight: 600 }}>{asset.name}</div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 2 }}>
                        <span style={{ width: 7, height: 7, borderRadius: '50%', background: dotColor, display: 'inline-block', flexShrink: 0 }} />
                        <span style={{ fontSize: 11, color: liquidityOk ? 'var(--on-surface-variant)' : 'var(--tertiary)' }}>
                          {asset.sector} · liquidity {asset.liquidity}
                        </span>
                      </div>
                    </td>
                    <td className="td-mono" style={{ textAlign: 'right' }}>${asset.cost}</td>
                    <td className="td-mono" style={{ textAlign: 'right', color: ret >= 0 ? 'var(--success-text)' : 'var(--danger-text)' }}>
                      {ret > 0 ? '+' : ''}{(ret * 100).toFixed(1)}%
                    </td>
                    <td className="td-mono" style={{ textAlign: 'right' }}>{profit.toFixed(2)}</td>
                    <td style={{ textAlign: 'right' }}>
                      <span className={`badge ${rb.cls}`} title={`${rb.label} risk`} style={{ whiteSpace: "nowrap" }}>{asset.risk}</span>
                    </td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
                      <span className={`badge ${status.cls}`} style={{ whiteSpace: "nowrap" }}>{status.label}</span>
                      <button
                        onClick={() => onToggleAsset(asset.name)}
                        aria-label={isIncluded ? `Exclude ${asset.name}` : `Include ${asset.name}`}
                        title={isIncluded ? 'Remove from the optimisation universe' : 'Add back to the optimisation universe'}
                        style={{ background: 'none', border: 'none', cursor: 'pointer' }}
                      >
                        <span className="material-symbols-outlined" style={{
                          color: isIncluded ? 'var(--error)' : 'var(--primary)',
                          fontSize: 24
                        }}>
                          {isIncluded ? 'remove_circle' : 'add_circle'}
                        </span>
                      </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* How the optimizer decided (collapsed by default) */}
        <DpView
          assets={dataset.filter(a => !excludedAssets.has(a.name))}
          budget={budgetConstraint}
          riskLimit={riskCeilingLimit}
          minLiquidity={minLiquidity}
        />

        {/* Run Optimization CTA */}
        <div style={{ display: 'flex', justifyContent: 'center', paddingBottom: 8 }}>
          <button className="btn btn-gold" style={{ fontSize: 16, padding: '14px 36px' }} onClick={onRunOptimization}>
            <span className="material-symbols-outlined">memory</span>
            View Optimized Portfolio
          </button>
        </div>
      </section>

      {/* ── Right: Optimal Selection ─── */}
      <aside style={{
        width: 288, flexShrink: 0, height: 'calc(100vh - 64px)',
        borderLeft: '1px solid var(--outline-variant)',
        background: 'var(--surface-lowest)',
        padding: 24, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 20
      }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <span className="section-label">Optimal Selection</span>
          <span style={{
            padding: '2px 8px', background: 'var(--brand-soft)',
            color: 'var(--primary)', fontSize: 9, borderRadius: 4, fontWeight: 700
          }}>0/1 KNAPSACK · O(n·B·R)</span>
        </div>

        {/* Summary Card */}
        <div className="glass-card" style={{ padding: 16 }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
              <span style={{ fontSize: 14, color: 'var(--on-surface-variant)' }}>Best Combination Cost</span>
              <span style={{ fontFamily: 'JetBrains Mono', fontSize: 18, fontWeight: 700, color: 'var(--on-surface)' }}>
                ${totalCost.toFixed(2)}M
              </span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
              <span style={{ fontSize: 14, color: 'var(--on-surface-variant)' }}>Expected Profit (Annual)</span>
              <span style={{ fontFamily: 'JetBrains Mono', fontSize: 18, fontWeight: 700, color: 'var(--success-text)' }}>
                +${expectedProfit.toFixed(2)}M
              </span>
            </div>
            <div style={{ height: 1, background: 'var(--outline-variant)', margin: '4px 0' }} />
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: 14, color: 'var(--on-surface-variant)' }}>Risk Used</span>
              <span style={{ fontFamily: 'JetBrains Mono', fontSize: 14, color: 'var(--tertiary)' }}>
                {optimizationResult.totalRisk} / {riskCeilingLimit}
              </span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: 14, color: 'var(--on-surface-variant)' }}>DP Table Size</span>
              <span style={{ fontFamily: 'JetBrains Mono', fontSize: 12, color: 'var(--on-surface-variant)' }}>
                {dpCells.toLocaleString('en-US')} cells
              </span>
            </div>
          </div>
        </div>

        {/* Allocated Assets */}
        <div>
          <p className="section-label" style={{ marginBottom: 10 }}>Allocated Assets</p>
          <AllocatedList assets={optimizationResult.selectedAssets} />
        </div>

        <div style={{
          border: '1px solid var(--outline-variant)', borderRadius: 12,
          background: 'var(--surface-container)', padding: 16,
          display: 'flex', flexDirection: 'column', gap: 6, fontSize: 11, color: 'var(--on-surface-variant)', lineHeight: 1.6
        }}>
          <p style={{ fontSize: 12, fontWeight: 700, color: 'var(--on-surface)', textTransform: 'uppercase' }}>Recurrence</p>
          <p className="td-mono" style={{ fontSize: 11 }}>dp[i][w][r] = max(dp[i−1][w][r], dp[i−1][w−cᵢ][r−kᵢ] + cᵢ·retᵢ)</p>
          <p>Value = expected return × cost (profit in $M). Backtracking from dp[n][B][R] recovers the chosen set.</p>
        </div>
      </aside>
    </div>
  );
}
