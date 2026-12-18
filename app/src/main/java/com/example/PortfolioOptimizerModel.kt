package com.example

import java.util.Locale

// Data structure representing a single financial Asset
data class Asset(
    val name: String,
    val sector: String,
    val cost: Int,
    val historicalReturns: DoubleArray,
    var expectedReturn: Double = 0.0,
    val risk: Int,
    val liquidity: Int
) {
    override fun equals(other: Any?): Boolean {
        if (this === other) return true
        if (javaClass != other?.javaClass) return false
        other as Asset
        if (name != other.name) return false
        return true
    }

    override fun hashCode(): Int {
        return name.hashCode()
    }
}

// Result structure representing the state of an optimization run
data class OptimizationResult(
    val selectedAssets: List<Asset>,
    val spentBudget: Int,
    val budgetConstraint: Int,
    val totalExpectedReturnsSum: Double,
    val averageWeightedReturn: Double,
    val totalRisk: Int,
    val averageLiquidity: Double,
    val isRiskCeilingExceeded: Boolean,
    val sectorContributions: Map<String, SectorStats>
)

data class SectorStats(
    val costSum: Int,
    val percentageOfSelected: Double,
    val isConcentrationRisk: Boolean
)

// Market crash simulation metrics
data class CrashSimulationResult(
    val preCrashPortfolioProfit: Double,
    val postCrashPortfolioProfit: Double,
    val netFiatLoss: Double,
    val netPercentageLoss: Double,
    val assetDetails: List<CrashAssetDetail>
)

data class CrashAssetDetail(
    val name: String,
    val sector: String,
    val cost: Int,
    val preCrashExpectedReturn: Double,
    val postCrashExpectedReturn: Double,
    val changePct: Double,
    val netChangeValue: Double
)

// Portfolio Holistic Health Analyzer results
data class HealthReportResult(
    val overallHealthScore: Double,
    val returnScore: Double,
    val diversificationScore: Double,
    val liquidityScore: Double,
    val stabilityScore: Double,
    val sectorCoverageCount: Int,
    val maxSectorConcentration: Double,
    val avgRiskRating: Double,
    val avgLiquidityRating: Double
)

object PortfolioOptimizerEngine {

    // Module 1: Investment Data Manager
    // Returns a fresh copy of the hardcoded dataset
    fun getInitialDataset(): List<Asset> {
        return listOf(
            Asset("Apple Inc. (AAPL)", "Technology", 30, doubleArrayOf(0.14, 0.18, 0.12, 0.22, 0.19), risk = 4, liquidity = 10),
            Asset("NVIDIA Corp (NVDA)", "Technology", 40, doubleArrayOf(0.45, 0.60, 0.35, 0.55, 0.80), risk = 8, liquidity = 9),
            Asset("JPMorgan Chase (JPM)", "Banking", 25, doubleArrayOf(0.08, 0.12, 0.05, -0.02, 0.07), risk = 5, liquidity = 8),
            Asset("Bank of America (BAC)", "Banking", 18, doubleArrayOf(0.04, 0.08, 0.02, 0.01, 0.05), risk = 4, liquidity = 8),
            Asset("Johnson & Johnson (JNJ)", "Healthcare", 20, doubleArrayOf(0.05, 0.04, 0.06, 0.03, 0.05), risk = 2, liquidity = 7),
            Asset("Pfizer Inc (PFE)", "Healthcare", 12, doubleArrayOf(0.02, -0.05, 0.03, 0.01, -0.01), risk = 3, liquidity = 7),
            Asset("ExxonMobil (XOM)", "Energy", 22, doubleArrayOf(0.12, -0.10, 0.15, 0.25, 0.08), risk = 6, liquidity = 6),
            Asset("Chevron Corp (CVX)", "Energy", 15, doubleArrayOf(0.08, -0.08, 0.10, 0.18, 0.05), risk = 5, liquidity = 6)
        ).onEach { calculateExpectedReturn(it) }
    }

    // Module 2: Simple Moving Average (SMA) of 5 historical periods
    private fun calculateExpectedReturn(asset: Asset) {
        val sum = asset.historicalReturns.sum()
        asset.expectedReturn = sum / 5.0
    }

    // Module 3 & 4: Filter and Optimize Core 0/1 Knapsack Engine
    fun optimize(
        allAssets: List<Asset>,
        budget: Int,
        riskLimit: Int,
        minLiquidity: Int
    ): OptimizationResult {
        // Step 1: Pre-Filtering by Liquidity
        val filtered = allAssets.filter { it.liquidity >= minLiquidity }
        val n = filtered.size

        if (n == 0 || budget <= 0) {
            return OptimizationResult(
                selectedAssets = emptyList(),
                spentBudget = 0,
                budgetConstraint = budget,
                totalExpectedReturnsSum = 0.0,
                averageWeightedReturn = 0.0,
                totalRisk = 0,
                averageLiquidity = 0.0,
                isRiskCeilingExceeded = false,
                sectorContributions = emptyMap()
            )
        }

        if (riskLimit < 0) {
            return OptimizationResult(emptyList(), 0, budget, 0.0, 0.0, 0, 0.0, false, emptyMap())
        }

        // Step 2: 0/1 Knapsack with two capacities (budget AND risk).
        //   value(i)    = expectedReturn_i * cost_i   (profit, not the raw return rate)
        //   dp[i][w][r] = max profit using the first i assets with total cost <= w and total risk <= r
        //   dp[i][w][r] = max(dp[i-1][w][r], dp[i-1][w-cost_i][r-risk_i] + value(i))
        // Complexity: O(n · B · R) time and O(n · B · R) space.
        val dp = Array(n + 1) { Array(budget + 1) { DoubleArray(riskLimit + 1) } }

        for (i in 1..n) {
            val asset = filtered[i - 1]
            val cost = asset.cost
            val risk = asset.risk
            val value = asset.expectedReturn * asset.cost

            for (w in 0..budget) {
                for (r in 0..riskLimit) {
                    var best = dp[i - 1][w][r]
                    if (cost <= w && risk <= r) {
                        val take = dp[i - 1][w - cost][r - risk] + value
                        if (take > best) best = take
                    }
                    dp[i][w][r] = best
                }
            }
        }

        // Step 3: Backtrack from dp[n][budget][riskLimit]
        val selected = mutableListOf<Asset>()
        var w = budget
        var r = riskLimit
        for (i in n downTo 1) {
            if (dp[i][w][r] - dp[i - 1][w][r] > 1e-9) {
                val asset = filtered[i - 1]
                selected.add(asset)
                w -= asset.cost
                r -= asset.risk
            }
        }
        selected.reverse() // Align to standard dataset order

        // Step 4: Constraints Analysis & Output Mapping
        val spentBudget = selected.sumOf { it.cost }
        val totalExpectedReturnsSum = selected.sumOf { it.expectedReturn * it.cost }
        val averageWeightedReturn = if (spentBudget > 0) totalExpectedReturnsSum / spentBudget else 0.0
        val totalRisk = selected.sumOf { it.risk }
        val averageLiquidity = if (selected.isNotEmpty()) selected.map { it.liquidity }.average() else 0.0
        val isRiskCeilingExceeded = totalRisk > riskLimit

        // Sector distribution mapping
        val sectorCosts = mutableMapOf<String, Int>()
        for (asset in selected) {
            sectorCosts[asset.sector] = (sectorCosts[asset.sector] ?: 0) + asset.cost
        }

        val sectorContributions = sectorCosts.mapValues { entry ->
            val pct = if (spentBudget > 0) (entry.value.toDouble() / spentBudget) * 100.0 else 0.0
            SectorStats(
                costSum = entry.value,
                percentageOfSelected = pct,
                isConcentrationRisk = pct > 40.0
            )
        }

        return OptimizationResult(
            selectedAssets = selected,
            spentBudget = spentBudget,
            budgetConstraint = budget,
            totalExpectedReturnsSum = totalExpectedReturnsSum,
            averageWeightedReturn = averageWeightedReturn,
            totalRisk = totalRisk,
            averageLiquidity = averageLiquidity,
            isRiskCeilingExceeded = isRiskCeilingExceeded,
            sectorContributions = sectorContributions
        )
    }

    // Module 5: Interactive Systemic Crash Simulator
    fun simulateCrash(selected: List<Asset>): CrashSimulationResult {
        if (selected.isEmpty()) {
            return CrashSimulationResult(0.0, 0.0, 0.0, 0.0, emptyList())
        }

        var preValueSum = 0.0
        var postValueSum = 0.0
        val details = mutableListOf<CrashAssetDetail>()

        for (asset in selected) {
            val preValue = asset.expectedReturn * asset.cost
            val crashMultiplier = when (asset.sector) {
                "Technology" -> 0.80 // -20%
                "Banking" -> 0.90    // -10%
                "Healthcare" -> 0.95 // -5%
                else -> 1.00         // Energy stays same
            }
            val postValue = preValue * crashMultiplier
            val changePct = (crashMultiplier - 1.0) * 100.0
            val netLossVal = preValue - postValue

            preValueSum += preValue
            postValueSum += postValue

            details.add(
                CrashAssetDetail(
                    name = asset.name,
                    sector = asset.sector,
                    cost = asset.cost,
                    preCrashExpectedReturn = preValue,
                    postCrashExpectedReturn = postValue,
                    changePct = changePct,
                    netChangeValue = -netLossVal
                )
            )
        }

        val netFiatLoss = preValueSum - postValueSum
        val netPercentageLoss = if (preValueSum > 0) (netFiatLoss / preValueSum) * 100.0 else 0.0

        return CrashSimulationResult(
            preCrashPortfolioProfit = preValueSum,
            postCrashPortfolioProfit = postValueSum,
            netFiatLoss = netFiatLoss,
            netPercentageLoss = netPercentageLoss,
            assetDetails = details
        )
    }

    // Module 6: Holistic Portfolio Health Score (Formula-based)
    fun calculateHealthScore(selected: List<Asset>, budgetConstraint: Int): HealthReportResult {
        if (selected.isEmpty() || budgetConstraint <= 0) {
            return HealthReportResult(0.0, 0.0, 0.0, 0.0, 0.0, 0, 0.0, 0.0, 0.0)
        }

        var totalReturnYieldSum = 0.0
        var totalSpent = 0.0
        var totalLiquidity = 0.0
        var totalRisk = 0.0

        for (asset in selected) {
            totalReturnYieldSum += asset.expectedReturn * asset.cost
            totalSpent += asset.cost
            totalLiquidity += asset.liquidity
            totalRisk += asset.risk
        }

        val avgWeightedReturn = totalReturnYieldSum / totalSpent
        val avgLiquidityRating = totalLiquidity / selected.size
        val avgRiskRating = totalRisk / selected.size

        // 1. Return Score (Weight 40%): normalized relative to standard 25% yield target
        val returnScore = minOf(100.0, maxOf(0.0, (avgWeightedReturn / 0.25) * 100.0))

        // 2. Diversification Score (Weight 30%):
        val sectorAllocations = mutableMapOf<String, Int>()
        for (asset in selected) {
            sectorAllocations[asset.sector] = (sectorAllocations[asset.sector] ?: 0) + asset.cost
        }

        var maxConcentration = 0.0
        for (allocatedCost in sectorAllocations.values) {
            val pct = allocatedCost.toDouble() / totalSpent
            if (pct > maxConcentration) {
                maxConcentration = pct
            }
        }

        // Base score starts at 100. Decreases down to 0 if max concentration exceeds 40%
        var baseDivScore = 100.0
        if (maxConcentration > 0.40) {
            baseDivScore = maxOf(0.0, 100.0 - ((maxConcentration - 0.40) / 0.60) * 100.0)
        }
        // Active sector coverage bonus (up to 30 points of the overall weight)
        val sectorCoverageRatio = sectorAllocations.keys.size.toDouble() / 4.0
        val diversificationScore = minOf(100.0, (baseDivScore * 0.7) + (sectorCoverageRatio * 30.0))

        // 3. Liquidity Score (Weight 20%): Average liquidity out of 10 converted to 0-100 scale
        val liquidityScore = avgLiquidityRating * 10.0

        // 4. Stability Score (Weight 10%): Inverse of average volatility risk rating
        val stabilityScore = (10.0 - avgRiskRating) * 10.0

        // Holistic weighted health index calculation
        val overallHealth = (0.4 * returnScore) + (0.3 * diversificationScore) + (0.2 * liquidityScore) + (0.1 * stabilityScore)

        return HealthReportResult(
            overallHealthScore = minOf(100.0, maxOf(0.0, overallHealth)),
            returnScore = returnScore,
            diversificationScore = diversificationScore,
            liquidityScore = liquidityScore,
            stabilityScore = stabilityScore,
            sectorCoverageCount = sectorAllocations.keys.size,
            maxSectorConcentration = maxConcentration * 100.0,
            avgRiskRating = avgRiskRating,
            avgLiquidityRating = avgLiquidityRating
        )
    }
}
