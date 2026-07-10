export interface Asset {
  name: string;
  sector: string;
  cost: number;
  historicalReturns: number[];
  expectedReturn: number;
  risk: number;
  liquidity: number;
  riskToReturnRatio?: number;
  esgScore?: number; // 0-100 composite ESG rating
  smartScore?: number; // composite smart investment score
}

export type Scenario = 'Normal' | 'Bull Market' | 'Bear Market' | 'Recession' | 'Recovery';
export type InvestorProfile = 'Custom' | 'Conservative' | 'Moderate' | 'Aggressive';
export type EfficiencyGrade = 'Excellent' | 'Good' | 'Average' | 'Poor';

export interface RebalancingSuggestion {
  action: 'Sell' | 'Buy';
  assetName: string;
  reason: string;
}

export interface OptimizationResult {
  selectedAssets: Asset[];
  spentBudget: number;
  totalRisk: number;
  averageLiquidity: number;
  totalExpectedReturnsSum: number;
  averageWeightedReturn: number;
  isRiskCeilingExceeded: boolean;
  sectorContributions: Record<string, { costSum: number; percentageOfSelected: number; isConcentrationRisk: boolean }>;
  rebalancingSuggestions?: RebalancingSuggestion[];
  portfolioRiskToReturnRatio?: number;
}

export interface HealthReportResult {
  overallHealthScore: number;
  returnScore: number;
  diversificationScore: number;
  liquidityScore: number;
  stabilityScore: number;
  maxSectorConcentration: number;
  sectorCoverageCount: number;
  avgRiskRating: number;
  avgLiquidityRating: number;
}

export interface CrashSimulationResult {
  preCrashPortfolioProfit: number;
  postCrashPortfolioProfit: number;
  netFiatLoss: number;
  netPercentageLoss: number;
  assetDetails: {
    name: string;
    sector: string;
    cost: number;
    preCrashExpectedReturn: number;
    postCrashExpectedReturn: number;
    changePct: number;
  }[];
}

export interface BoomSimulationResult {
  preBoomPortfolioProfit: number;
  postBoomPortfolioProfit: number;
  netGain: number;
  netPercentageGain: number;
  assetDetails: {
    name: string;
    sector: string;
    cost: number;
    preBoomExpectedReturn: number;
    postBoomExpectedReturn: number;
    changePct: number;
  }[];
}

export interface GrowthForecast {
  currentPortfolioValue: number;
  expectedOneYearValue: number;
  expectedProfit: number;
  growthPercentage: number;
}

export interface PortfolioEfficiency {
  grade: EfficiencyGrade;
  score: number;        // 0-100
  riskAdjustedReturn: number;
  budgetUtilization: number; // percentage
  returnPerDollar: number;
}

export interface StabilityIndex {
  index: number;         // 0-100
  volatility: number;    // standard deviation of returns
  maxDrawdown: number;   // worst single-period return
  consistencyScore: number; // how consistent are the returns
}

export interface RankedAsset extends Asset {
  rank: number;
  compositeScore: number; // weighted ranking score
}
