import { useState } from 'react';
import type { AssetRiskContribution } from '../../risk-engine/types';

interface RiskContributionTableProps {
  contributions: AssetRiskContribution[];
  portfolioVaR: number;
  portfolioVolatility: number;
}

type SortKey = 'name' | 'sector' | 'weight' | 'mcr' | 'pcr' | 'componentVaR' | 'riskWeightRatio';
type SortDir = 'asc' | 'desc';

function formatDollar(v: number): string {
  if (Math.abs(v) >= 1) return `$${v.toFixed(2)}M`;
  return `$${(v * 1000).toFixed(0)}K`;
}

function ratioColor(ratio: number): string {
  if (ratio <= 1.0) return '#34d399';
  if (ratio <= 1.5) return '#ffb95f';
  return '#ffb4ab';
}

function ratioBadge(ratio: number): string {
  if (ratio <= 1.0) return 'Proportional';
  if (ratio <= 1.5) return 'Elevated';
  return 'Concentrated';
}

export function RiskContributionTable({ contributions, portfolioVaR, portfolioVolatility }: RiskContributionTableProps) {
  const [sortKey, setSortKey] = useState<SortKey>('pcr');
  const [sortDir, setSortDir] = useState<SortDir>('desc');

  const handleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDir(d => d === 'asc' ? 'desc' : 'asc');
    } else {
      setSortKey(key);
      setSortDir('desc');
    }
  };

  const sorted = [...contributions].sort((a, b) => {
    const aVal = a[sortKey];
    const bVal = b[sortKey];
    if (typeof aVal === 'string' && typeof bVal === 'string') {
      return sortDir === 'asc' ? aVal.localeCompare(bVal) : bVal.localeCompare(aVal);
    }
    return sortDir === 'asc' ? (aVal as number) - (bVal as number) : (bVal as number) - (aVal as number);
  });

  const columns: { key: SortKey; label: string; align?: 'right' }[] = [
    { key: 'name', label: 'Asset' },
    { key: 'sector', label: 'Sector' },
    { key: 'weight', label: 'Weight %', align: 'right' },
    { key: 'mcr', label: 'MCR', align: 'right' },
    { key: 'pcr', label: 'Risk Contrib %', align: 'right' },
    { key: 'componentVaR', label: 'Component VaR', align: 'right' },
    { key: 'riskWeightRatio', label: 'Risk/Weight', align: 'right' },
  ];

  return (
    <div className="adv-risk-table-wrap">
      <div className="adv-risk-chart-header" style={{ marginBottom: 12 }}>
        <div>
          <span className="adv-risk-chart-label">Euler Decomposition Detail</span>
          <span className="adv-risk-chart-title">Per-Asset Risk Attribution</span>
        </div>
        <div style={{ display: 'flex', gap: 16, alignItems: 'center' }}>
          <div className="adv-risk-table-stat">
            <span className="adv-risk-table-stat-label">Portfolio σ</span>
            <span className="adv-risk-table-stat-value">{(portfolioVolatility * 100).toFixed(1)}%</span>
          </div>
          <div className="adv-risk-table-stat">
            <span className="adv-risk-table-stat-label">Portfolio VaR</span>
            <span className="adv-risk-table-stat-value" style={{ color: '#ffb4ab' }}>{formatDollar(portfolioVaR)}</span>
          </div>
        </div>
      </div>

      <div style={{ overflowX: 'auto' }}>
        <table className="data-table adv-risk-table">
          <thead>
            <tr>
              {columns.map(col => (
                <th
                  key={col.key}
                  onClick={() => handleSort(col.key)}
                  style={{
                    cursor: 'pointer',
                    textAlign: col.align ?? 'left',
                    userSelect: 'none',
                  }}
                >
                  {col.label}
                  {sortKey === col.key && (
                    <span style={{ marginLeft: 4, fontSize: 10, opacity: 0.7 }}>
                      {sortDir === 'asc' ? '▲' : '▼'}
                    </span>
                  )}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {sorted.map((c, i) => (
              <tr key={c.name} style={{ animationDelay: `${i * 30}ms` }} className="adv-risk-table-row">
                <td>
                  <span style={{ fontWeight: 600, color: 'var(--on-surface)' }}>{c.name}</span>
                </td>
                <td>
                  <span className="badge badge-blue" style={{ fontSize: 9 }}>{c.sector}</span>
                </td>
                <td style={{ textAlign: 'right' }}>
                  <span className="td-mono">{(c.weight * 100).toFixed(1)}%</span>
                </td>
                <td style={{ textAlign: 'right' }}>
                  <span className="td-mono">{(c.mcr * 100).toFixed(2)}%</span>
                </td>
                <td style={{ textAlign: 'right' }}>
                  <span className="td-mono" style={{ fontWeight: 700 }}>{(c.pcr * 100).toFixed(1)}%</span>
                  <div className="adv-risk-pcr-bar">
                    <div
                      className="adv-risk-pcr-fill"
                      style={{
                        width: `${Math.min(100, c.pcr * 100 * 2.5)}%`,
                        background: ratioColor(c.riskWeightRatio),
                      }}
                    />
                  </div>
                </td>
                <td style={{ textAlign: 'right' }}>
                  <span className="td-mono" style={{ color: '#ffb4ab' }}>{formatDollar(c.componentVaR)}</span>
                </td>
                <td style={{ textAlign: 'right' }}>
                  <span
                    className="badge"
                    style={{
                      background: `${ratioColor(c.riskWeightRatio)}15`,
                      color: ratioColor(c.riskWeightRatio),
                      borderColor: `${ratioColor(c.riskWeightRatio)}30`,
                    }}
                  >
                    {c.riskWeightRatio.toFixed(2)}× — {ratioBadge(c.riskWeightRatio)}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
