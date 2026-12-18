import type { Asset, OptimizationResult, HealthReportResult, CrashSimulationResult, BoomSimulationResult, GrowthForecast, PortfolioEfficiency, StabilityIndex, RankedAsset, Scenario, RebalancingSuggestion } from './types';

export class PortfolioOptimizerEngine {
  public static getInitialDataset(): Asset[] {
    const assets: Asset[] = [
      { name: "Apple Inc. (AAPL)", sector: "Technology", cost: 30, historicalReturns: [0.14, 0.18, 0.12, 0.22, 0.19], expectedReturn: 0.0, risk: 4, liquidity: 10, esgScore: 82 },
      { name: "NVIDIA Corp (NVDA)", sector: "Technology", cost: 40, historicalReturns: [0.45, 0.60, 0.35, 0.55, 0.80], expectedReturn: 0.0, risk: 8, liquidity: 9, esgScore: 71 },
      { name: "JPMorgan Chase (JPM)", sector: "Banking", cost: 25, historicalReturns: [0.08, 0.12, 0.05, -0.02, 0.07], expectedReturn: 0.0, risk: 5, liquidity: 8, esgScore: 65 },
      { name: "Bank of America (BAC)", sector: "Banking", cost: 18, historicalReturns: [0.04, 0.08, 0.02, 0.01, 0.05], expectedReturn: 0.0, risk: 4, liquidity: 8, esgScore: 60 },
      { name: "Johnson & Johnson (JNJ)", sector: "Healthcare", cost: 20, historicalReturns: [0.05, 0.04, 0.06, 0.03, 0.05], expectedReturn: 0.0, risk: 2, liquidity: 7, esgScore: 88 },
      { name: "Pfizer Inc (PFE)", sector: "Healthcare", cost: 12, historicalReturns: [0.02, -0.05, 0.03, 0.01, -0.01], expectedReturn: 0.0, risk: 3, liquidity: 7, esgScore: 75 },
      { name: "ExxonMobil (XOM)", sector: "Energy", cost: 22, historicalReturns: [0.12, -0.10, 0.15, 0.25, 0.08], expectedReturn: 0.0, risk: 6, liquidity: 6, esgScore: 35 },
      { name: "Chevron Corp (CVX)", sector: "Energy", cost: 15, historicalReturns: [0.08, -0.08, 0.10, 0.18, 0.05], expectedReturn: 0.0, risk: 5, liquidity: 6, esgScore: 40 }
    ];

    assets.forEach(asset => {
      const sum = asset.historicalReturns.reduce((acc, val) => acc + val, 0);
      asset.expectedReturn = sum / 5.0;
      asset.riskToReturnRatio = asset.risk > 0 ? (asset.expectedReturn * 100) / asset.risk : 0;
      asset.smartScore = this.calculateSmartScore(asset);
    });

    return assets;
  }

  // Smart Investment Score: composite of return, risk, liquidity, stability, ESG
  private static calculateSmartScore(asset: Asset): number {
    const returnComponent = Math.min(1, Math.max(0, asset.expectedReturn / 0.50)) * 30; // max 30
    const riskComponent = ((10 - asset.risk) / 10) * 20; // max 20
    const liquidityComponent = (asset.liquidity / 10) * 20; // max 20
    // Stability: inverse of variance in historical returns
    const mean = asset.historicalReturns.reduce((a, b) => a + b, 0) / 5;
    const variance = asset.historicalReturns.reduce((a, b) => a + Math.pow(b - mean, 2), 0) / 5;
    const stabilityComponent = Math.max(0, (1 - Math.sqrt(variance) * 5)) * 15; // max 15
    const esgComponent = ((asset.esgScore || 50) / 100) * 15; // max 15
    return Math.min(100, Math.max(0, returnComponent + riskComponent + liquidityComponent + stabilityComponent + esgComponent));
  }

  public static applyScenario(assets: Asset[], scenario: Scenario): Asset[] {
    if (scenario === 'Normal') return assets;
    return assets.map(a => {
      const newAsset = { ...a };
      let multiplier = 1.0;
      if (scenario === 'Bull Market') {
        if (a.sector === 'Technology') multiplier = 1.30;
        else if (a.sector === 'Banking') multiplier = 1.20;
        else if (a.sector === 'Energy') multiplier = 1.10;
      } else if (scenario === 'Bear Market') {
        if (a.sector === 'Technology') multiplier = 0.70;
        else if (a.sector === 'Banking') multiplier = 0.85;
        else if (a.sector === 'Healthcare') multiplier = 0.95;
      } else if (scenario === 'Recession') {
        if (a.sector === 'Healthcare') multiplier = 1.05;
        else if (a.sector === 'Banking') multiplier = 0.70;
        else if (a.sector === 'Technology') multiplier = 0.80;
        else if (a.sector === 'Energy') multiplier = 0.85;
      } else if (scenario === 'Recovery') {
        if (a.sector === 'Technology') multiplier = 1.15;
        else if (a.sector === 'Banking') multiplier = 1.25;
        else if (a.sector === 'Energy') multiplier = 1.15;
      }
      newAsset.expectedReturn = a.expectedReturn * multiplier;
      newAsset.riskToReturnRatio = newAsset.risk > 0 ? (newAsset.expectedReturn * 100) / newAsset.risk : 0;
      return newAsset;
    });
  }

  /**
   * 0/1 Knapsack with TWO capacity constraints (budget and risk) — Unit II, Dynamic Programming.
   *
   *   value(i)   = expectedReturn_i * cost_i         (profit in $M, not the raw rate)
   *   dp[i][w][r] = max profit using the first i assets with total cost <= w and total risk <= r
   *
   *   dp[0][*][*] = 0
   *   dp[i][w][r] = max( dp[i-1][w][r],                                   // skip asset i
   *                      dp[i-1][w - cost_i][r - risk_i] + value(i) )     // take asset i (if it fits)
   *
   * Answer: dp[n][B][R]; the chosen set is recovered by backtracking from (n, B, R).
   * Because risk is a DP dimension, every returned portfolio satisfies totalRisk <= R by construction.
   *
   * Complexity: O(n · B · R) time and O(n · B · R) space
   *   (n = assets after the liquidity filter, B = budget, R = risk limit).
   */
  public static optimize(allAssets: Asset[], budget: number, riskLimit: number, minLiquidity: number): OptimizationResult {
    const filtered = allAssets.filter(a => a.liquidity >= minLiquidity);
    const n = filtered.length;
    // The DP indexes by integer capacity, so sanitise UI input (fractions, NaN, negatives).
    const B = Number.isFinite(budget) ? Math.floor(budget) : 0;
    const R = Number.isFinite(riskLimit) ? Math.floor(riskLimit) : 0;

    if (n === 0 || B <= 0 || R < 0) {
      return this.emptyResult();
    }

    const W = B + 1;
    const RR = R + 1;
    const layer = W * RR;
    // Flat (n+1) x (B+1) x (R+1) table: index = i*layer + w*RR + r
    const dp = new Float64Array((n + 1) * layer);

    for (let i = 1; i <= n; i++) {
      const item = filtered[i - 1];
      const c = Math.round(item.cost);
      const k = Math.round(item.risk);
      const value = item.expectedReturn * item.cost;
      const cur = i * layer;
      const prev = (i - 1) * layer;

      for (let w = 0; w <= B; w++) {
        for (let r = 0; r <= R; r++) {
          let best = dp[prev + w * RR + r];
          if (c <= w && k <= r) {
            const take = dp[prev + (w - c) * RR + (r - k)] + value;
            if (take > best) best = take;
          }
          dp[cur + w * RR + r] = best;
        }
      }
    }

    // Backtrack from dp[n][B][R]
    const selectedAssets: Asset[] = [];
    let w = B;
    let r = R;
    for (let i = n; i > 0; i--) {
      if (dp[i * layer + w * RR + r] - dp[(i - 1) * layer + w * RR + r] > 1e-9) {
        const item = filtered[i - 1];
        selectedAssets.push(item);
        w -= Math.round(item.cost);
        r -= Math.round(item.risk);
      }
    }

    selectedAssets.reverse();

    let spentBudget = 0;
    let totalRisk = 0;
    let totalLiquidity = 0;
    let totalExpectedReturnsSum = 0;
    const sectorCosts: Record<string, number> = {};

    selectedAssets.forEach(a => {
      spentBudget += a.cost;
      totalRisk += a.risk;
      totalLiquidity += a.liquidity;
      totalExpectedReturnsSum += (a.expectedReturn * a.cost);
      sectorCosts[a.sector] = (sectorCosts[a.sector] || 0) + a.cost;
    });

    const averageLiquidity = selectedAssets.length > 0 ? totalLiquidity / selectedAssets.length : 0;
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

    const unselectedAssets = filtered.filter(a => !selectedAssets.includes(a));
    const rebalancingSuggestions: RebalancingSuggestion[] = [];

    const sortedSelected = [...selectedAssets].sort((a, b) => (a.riskToReturnRatio || 0) - (b.riskToReturnRatio || 0));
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
      selectedAssets,
      spentBudget,
      totalRisk,
      averageLiquidity,
      totalExpectedReturnsSum,
      averageWeightedReturn,
      isRiskCeilingExceeded: totalRisk > riskLimit,
      sectorContributions,
      rebalancingSuggestions,
      portfolioRiskToReturnRatio
    };
  }

  public static calculateHealthScore(selected: Asset[], budgetConstraint: number): HealthReportResult {
    if (selected.length === 0 || budgetConstraint <= 0) {
      return {
        overallHealthScore: 0,
        returnScore: 0,
        diversificationScore: 0,
        liquidityScore: 0,
        stabilityScore: 0,
        maxSectorConcentration: 0,
        sectorCoverageCount: 0,
        avgRiskRating: 0,
        avgLiquidityRating: 0
      };
    }

    let totalReturn = 0;
    let totalSpent = 0;
    let totalLiquidity = 0;
    let totalRisk = 0;
    const sectorCosts: Record<string, number> = {};

    selected.forEach(a => {
      totalReturn += a.expectedReturn * a.cost;
      totalSpent += a.cost;
      totalLiquidity += a.liquidity;
      totalRisk += a.risk;
      sectorCosts[a.sector] = (sectorCosts[a.sector] || 0) + a.cost;
    });

    const avgWeightedReturn = totalSpent > 0 ? totalReturn / totalSpent : 0;
    const returnScore = Math.min(100.0, Math.max(0, (avgWeightedReturn / 0.25) * 100.0));

    let maxSectorConcentration = 0;
    for (const costSum of Object.values(sectorCosts)) {
      const concentration = totalSpent > 0 ? costSum / totalSpent : 0;
      if (concentration > maxSectorConcentration) {
        maxSectorConcentration = concentration;
      }
    }

    let diversificationScore = 100.0;
    if (maxSectorConcentration > 0.40) {
      diversificationScore = Math.max(0.0, 100.0 - ((maxSectorConcentration - 0.40) / 0.60) * 100.0);
    }
    const sectorCountRatio = Object.keys(sectorCosts).length / 4.0;
    diversificationScore = (diversificationScore * 0.7) + (sectorCountRatio * 30.0);

    const avgLiquidity = totalLiquidity / selected.length;
    const liquidityScore = avgLiquidity * 10.0;

    const avgRisk = totalRisk / selected.length;
    const stabilityScore = Math.max(0, (10.0 - avgRisk) * 10.0);

    const healthScore = (0.4 * returnScore) + (0.3 * diversificationScore) + (0.2 * liquidityScore) + (0.1 * stabilityScore);

    return {
      overallHealthScore: Math.min(100.0, Math.max(0.0, healthScore)),
      returnScore,
      diversificationScore,
      liquidityScore,
      stabilityScore,
      maxSectorConcentration,
      sectorCoverageCount: Object.keys(sectorCosts).length,
      avgRiskRating: avgRisk,
      avgLiquidityRating: avgLiquidity
    };
  }

  public static simulateCrash(selected: Asset[]): CrashSimulationResult {
    if (selected.length === 0) {
      return {
        preCrashPortfolioProfit: 0,
        postCrashPortfolioProfit: 0,
        netFiatLoss: 0,
        netPercentageLoss: 0,
        assetDetails: []
      };
    }

    let preCrashValue = 0;
    let postCrashValue = 0;
    const assetDetails = [];

    for (const asset of selected) {
      const currentReturnVal = asset.expectedReturn * asset.cost;
      let crashMultiplier = 1.0;

      if (asset.sector === "Technology") crashMultiplier = 0.80;
      else if (asset.sector === "Banking") crashMultiplier = 0.90;
      else if (asset.sector === "Healthcare") crashMultiplier = 0.95;

      const postCrashReturnVal = currentReturnVal * crashMultiplier;
      preCrashValue += currentReturnVal;
      postCrashValue += postCrashReturnVal;

      const percentChange = (crashMultiplier - 1.0) * 100.0;

      assetDetails.push({
        name: asset.name,
        sector: asset.sector,
        cost: asset.cost,
        preCrashExpectedReturn: currentReturnVal,
        postCrashExpectedReturn: postCrashReturnVal,
        changePct: percentChange
      });
    }

    const netLossVal = preCrashValue - postCrashValue;
    const netLossPercent = preCrashValue > 0 ? (netLossVal / preCrashValue) * 100.0 : 0.0;

    return {
      preCrashPortfolioProfit: preCrashValue,
      postCrashPortfolioProfit: postCrashValue,
      netFiatLoss: netLossVal,
      netPercentageLoss: netLossPercent,
      assetDetails
    };
  }

  // Market Boom Simulator
  public static simulateBoom(selected: Asset[]): BoomSimulationResult {
    if (selected.length === 0) {
      return { preBoomPortfolioProfit: 0, postBoomPortfolioProfit: 0, netGain: 0, netPercentageGain: 0, assetDetails: [] };
    }

    let preBoomValue = 0;
    let postBoomValue = 0;
    const assetDetails: BoomSimulationResult['assetDetails'] = [];

    for (const asset of selected) {
      const currentReturnVal = asset.expectedReturn * asset.cost;
      let boomMultiplier = 1.0;
      if (asset.sector === 'Technology') boomMultiplier = 1.40;
      else if (asset.sector === 'Banking') boomMultiplier = 1.25;
      else if (asset.sector === 'Healthcare') boomMultiplier = 1.10;
      else if (asset.sector === 'Energy') boomMultiplier = 1.20;

      const postBoomReturnVal = currentReturnVal * boomMultiplier;
      preBoomValue += currentReturnVal;
      postBoomValue += postBoomReturnVal;

      assetDetails.push({
        name: asset.name, sector: asset.sector, cost: asset.cost,
        preBoomExpectedReturn: currentReturnVal,
        postBoomExpectedReturn: postBoomReturnVal,
        changePct: (boomMultiplier - 1.0) * 100.0
      });
    }

    const netGainVal = postBoomValue - preBoomValue;
    const netGainPercent = preBoomValue > 0 ? (netGainVal / preBoomValue) * 100.0 : 0.0;
    return { preBoomPortfolioProfit: preBoomValue, postBoomPortfolioProfit: postBoomValue, netGain: netGainVal, netPercentageGain: netGainPercent, assetDetails };
  }

  // Portfolio Growth Forecast – 1 year projection
  public static forecastGrowth(selected: Asset[]): GrowthForecast {
    if (selected.length === 0) {
      return { currentPortfolioValue: 0, expectedOneYearValue: 0, expectedProfit: 0, growthPercentage: 0 };
    }
    const totalCost = selected.reduce((s, a) => s + a.cost, 0);
    const weightedReturn = selected.reduce((s, a) => s + (a.expectedReturn * a.cost), 0) / totalCost;
    const expectedOneYearValue = totalCost * (1 + weightedReturn);
    return {
      currentPortfolioValue: totalCost,
      expectedOneYearValue,
      expectedProfit: expectedOneYearValue - totalCost,
      growthPercentage: weightedReturn * 100
    };
  }

  // Portfolio Efficiency Rating
  public static calculateEfficiency(selected: Asset[], budget: number): PortfolioEfficiency {
    if (selected.length === 0) {
      return { grade: 'Poor', score: 0, riskAdjustedReturn: 0, budgetUtilization: 0, returnPerDollar: 0 };
    }
    const spentBudget = selected.reduce((s, a) => s + a.cost, 0);
    const totalRisk = selected.reduce((s, a) => s + a.risk, 0);
    const totalReturnVal = selected.reduce((s, a) => s + (a.expectedReturn * a.cost), 0);
    const avgWeightedReturn = totalReturnVal / spentBudget;
    const riskAdjustedReturn = totalRisk > 0 ? (avgWeightedReturn * 100) / totalRisk : 0;
    const budgetUtilization = budget > 0 ? (spentBudget / budget) * 100 : 0;
    const returnPerDollar = totalReturnVal / spentBudget;

    // Score: blend of risk-adjusted return, budget utilization, and absolute return
    const score = Math.min(100, (riskAdjustedReturn * 15) + (budgetUtilization * 0.3) + (avgWeightedReturn * 100));
    let grade: PortfolioEfficiency['grade'] = 'Poor';
    if (score >= 80) grade = 'Excellent';
    else if (score >= 60) grade = 'Good';
    else if (score >= 40) grade = 'Average';

    return { grade, score, riskAdjustedReturn, budgetUtilization, returnPerDollar };
  }

  // Portfolio Stability Index – measures resistance to fluctuations
  public static calculateStabilityIndex(selected: Asset[]): StabilityIndex {
    if (selected.length === 0) {
      return { index: 0, volatility: 0, maxDrawdown: 0, consistencyScore: 0 };
    }

    // Weighted volatility across selected assets
    const totalCost = selected.reduce((s, a) => s + a.cost, 0);
    let weightedVariance = 0;
    let worstReturn = Infinity;
    let positiveReturnPeriods = 0;
    let totalPeriods = 0;

    for (const asset of selected) {
      const weight = asset.cost / totalCost;
      const mean = asset.historicalReturns.reduce((a, b) => a + b, 0) / 5;
      const variance = asset.historicalReturns.reduce((a, b) => a + Math.pow(b - mean, 2), 0) / 5;
      weightedVariance += variance * weight;
      for (const r of asset.historicalReturns) {
        if (r < worstReturn) worstReturn = r;
        if (r > 0) positiveReturnPeriods++;
        totalPeriods++;
      }
    }

    const volatility = Math.sqrt(weightedVariance);
    const maxDrawdown = worstReturn < 0 ? worstReturn * 100 : 0;
    const consistencyScore = totalPeriods > 0 ? (positiveReturnPeriods / totalPeriods) * 100 : 0;
    // Stability = inverse of volatility scaled + consistency
    const index = Math.min(100, Math.max(0, (1 - volatility * 5) * 60 + consistencyScore * 0.4));

    return { index, volatility, maxDrawdown, consistencyScore };
  }

  // Investment Ranking using Merge Sort on composite score
  public static rankInvestments(assets: Asset[]): RankedAsset[] {
    const scored: RankedAsset[] = assets.map(a => ({
      ...a,
      rank: 0,
      compositeScore: a.smartScore || 0
    }));

    // Merge sort implementation
    const mergeSort = (arr: RankedAsset[]): RankedAsset[] => {
      if (arr.length <= 1) return arr;
      const mid = Math.floor(arr.length / 2);
      const left = mergeSort(arr.slice(0, mid));
      const right = mergeSort(arr.slice(mid));
      return merge(left, right);
    };

    const merge = (left: RankedAsset[], right: RankedAsset[]): RankedAsset[] => {
      const result: RankedAsset[] = [];
      let i = 0, j = 0;
      while (i < left.length && j < right.length) {
        if (left[i].compositeScore >= right[j].compositeScore) {
          result.push(left[i++]);
        } else {
          result.push(right[j++]);
        }
      }
      return result.concat(left.slice(i)).concat(right.slice(j));
    };

    const sorted = mergeSort(scored);
    sorted.forEach((a, i) => { a.rank = i + 1; });
    return sorted;
  }

  // Alternative Investment Suggestions – find better options for high-risk or low-liquidity assets
  public static getAlternativeSuggestions(selected: Asset[], all: Asset[]): { original: string; alternative: string; reason: string }[] {
    const suggestions: { original: string; alternative: string; reason: string }[] = [];
    const unselected = all.filter(a => !selected.some(s => s.name === a.name));

    for (const sel of selected) {
      // If risk is high, find lower risk alternative in same sector
      if (sel.risk >= 6) {
        const alt = unselected.find(u => u.sector === sel.sector && u.risk < sel.risk);
        if (alt) {
          suggestions.push({ original: sel.name, alternative: alt.name, reason: `Lower risk (${alt.risk} vs ${sel.risk}) in same sector` });
        }
      }
      // If liquidity is low, find higher liquidity alternative
      if (sel.liquidity <= 6) {
        const alt = unselected.find(u => u.liquidity > sel.liquidity && u.cost <= sel.cost * 1.3);
        if (alt && !suggestions.some(s => s.original === sel.name)) {
          suggestions.push({ original: sel.name, alternative: alt.name, reason: `Higher liquidity (${alt.liquidity} vs ${sel.liquidity})` });
        }
      }
    }
    return suggestions;
  }

  // Diversification Recommendations – suggest underweight sectors
  public static getDiversificationRecommendations(selected: Asset[], all: Asset[]): string[] {
    const allSectors = ['Technology', 'Banking', 'Healthcare', 'Energy'];
    const coveredSectors = new Set(selected.map(a => a.sector));
    const recommendations: string[] = [];

    for (const sector of allSectors) {
      if (!coveredSectors.has(sector)) {
        const options = all.filter(a => a.sector === sector);
        if (options.length > 0) {
          const best = options.sort((a, b) => (b.smartScore || 0) - (a.smartScore || 0))[0];
          recommendations.push(`Add ${sector} exposure: Consider ${best.name} (Smart Score: ${(best.smartScore || 0).toFixed(1)})`);
        }
      }
    }

    // Check over-concentrated sectors
    const sectorCosts: Record<string, number> = {};
    const totalCost = selected.reduce((s, a) => { sectorCosts[a.sector] = (sectorCosts[a.sector] || 0) + a.cost; return s + a.cost; }, 0);
    for (const [sector, cost] of Object.entries(sectorCosts)) {
      const pct = totalCost > 0 ? (cost / totalCost) * 100 : 0;
      if (pct > 50) {
        recommendations.push(`Reduce ${sector} allocation (currently ${pct.toFixed(0)}%) – consider moving funds to underweight sectors`);
      }
    }

    if (recommendations.length === 0) {
      recommendations.push('Portfolio diversification is well-balanced across all sectors.');
    }
    return recommendations;
  }

  private static emptyResult(): OptimizationResult {
    return {
      selectedAssets: [],
      spentBudget: 0,
      totalRisk: 0,
      averageLiquidity: 0,
      totalExpectedReturnsSum: 0,
      averageWeightedReturn: 0,
      isRiskCeilingExceeded: false,
      sectorContributions: {},
      rebalancingSuggestions: [],
      portfolioRiskToReturnRatio: 0
    };
  }
}
