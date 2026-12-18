#include <iostream>
#include <string>
#include <vector>
#include <numeric>
#include <iomanip>
#include <map>
#include <algorithm>
#include <cmath>
#include <cstdint>
#include <cctype>
#include <limits>

using namespace std;

// ==========================================
// 1. DATA STRUCTURES
// ==========================================
struct Asset {
    string name;
    string sector;
    int cost; // purchase weight/budget price
    double historical_returns[5]; // last 5 periods
    double expected_return = 0.0; // calculated dynamically
    int risk; // scale of 1 to 10
    int liquidity; // scale of 1 to 10
    double risk_to_return = 0.0; // Expected Return / Risk * 100
    int esg_score = 50; // ESG Score (0-100)
    double smart_score = 0.0; // Composite Score (0-100)
};

// ==========================================
// 2. PREDICTIVE ANALYTICS ENGINE
// ==========================================
// Module 2: Calculate Simple Moving Average (SMA) of 5 historical returns
void calculateExpectedReturns(vector<Asset>& assets) {
    for (auto& asset : assets) {
        double sum = 0.0;
        for (double r : asset.historical_returns) {
            sum += r;
        }
        asset.expected_return = sum / 5.0;
        if (asset.risk > 0) {
            asset.risk_to_return = (asset.expected_return * 100.0) / asset.risk;
        }
        
        // Smart Score calculation
        double returnComp = min(1.0, max(0.0, asset.expected_return / 0.50)) * 30.0;
        double riskComp = ((10.0 - asset.risk) / 10.0) * 20.0;
        double liqComp = (asset.liquidity / 10.0) * 20.0;
        
        double variance = 0.0;
        for(double r : asset.historical_returns) {
            variance += pow(r - asset.expected_return, 2);
        }
        variance /= 5.0;
        double stabComp = max(0.0, (1.0 - sqrt(variance) * 5.0)) * 15.0;
        double esgComp = (asset.esg_score / 100.0) * 15.0;
        
        asset.smart_score = min(100.0, max(0.0, returnComp + riskComp + liqComp + stabComp + esgComp));
    }
}

// Utility to display a neat horizontal separator
void printSeparator(int width = 75) {
    cout << string(width, '-') << "\n";
}

// ==========================================
// 3. CORE PROCESSING MODULES
// ==========================================

// Module 1: Investment Data Manager
vector<Asset> getInitialDataset() {
    return {
        // Name, Sector, Cost, Historical Returns, Expected Return, Risk, Liquidity, R/R, ESG
        {"Apple Inc. (AAPL)", "Technology", 30, {0.14, 0.18, 0.12, 0.22, 0.19}, 0.0, 4, 10, 0.0, 82},
        {"NVIDIA Corp (NVDA)", "Technology", 40, {0.45, 0.60, 0.35, 0.55, 0.80}, 0.0, 8, 9, 0.0, 71},
        {"JPMorgan Chase (JPM)", "Banking", 25, {0.08, 0.12, 0.05, -0.02, 0.07}, 0.0, 5, 8, 0.0, 65},
        {"Bank of America (BAC)", "Banking", 18, {0.04, 0.08, 0.02, 0.01, 0.05}, 0.0, 4, 8, 0.0, 60},
        {"Johnson & Johnson (JNJ)", "Healthcare", 20, {0.05, 0.04, 0.06, 0.03, 0.05}, 0.0, 2, 7, 0.0, 88},
        {"Pfizer Inc (PFE)", "Healthcare", 12, {0.02, -0.05, 0.03, 0.01, -0.01}, 0.0, 3, 7, 0.0, 75},
        {"ExxonMobil (XOM)", "Energy", 22, {0.12, -0.10, 0.15, 0.25, 0.08}, 0.0, 6, 6, 0.0, 35},
        {"Chevron Corp (CVX)", "Energy", 15, {0.08, -0.08, 0.10, 0.18, 0.05}, 0.0, 5, 6, 0.0, 40}
    };
}

// Display full dataset with format specifiers
void viewDataset(const vector<Asset>& assets) {
    cout << "\n=================== CURRENT INVESTMENT DATASET ===================\n";
    cout << left << setw(24) << "Name" 
         << setw(13) << "Sector" 
         << right << setw(6) << "Cost" 
         << setw(12) << "Hist Returns (5p)" 
         << setw(12) << "Exp Return" 
         << setw(6) << "Risk" 
         << setw(10) << "Liquidity" << "\n";
    printSeparator();
    
    for (const auto& asset : assets) {
        cout << left << setw(24) << asset.name
             << setw(13) << asset.sector
             << right << setw(6) << asset.cost << "  ";
        
        // Brief summary of historical returns
        cout << "[";
        for (int i = 0; i < 5; ++i) {
            cout << (asset.historical_returns[i] >= 0 ? "+" : "") 
                 << static_cast<int>(asset.historical_returns[i] * 100) << "%" 
                 << (i < 4 ? "," : "");
        }
        cout << "] ";
        
        cout << setw(8) << fixed << setprecision(2) << (asset.expected_return * 100.0) << "%"
             << setw(6) << asset.risk
             << setw(9) << asset.liquidity
             << " | " << fixed << setprecision(2) << asset.risk_to_return << "\n";
    }
    printSeparator();
}

// Module 7: Scenario-Based Analysis
vector<Asset> applyScenario(const vector<Asset>& assets, const string& scenario) {
    if (scenario == "Normal") return assets;
    vector<Asset> modified = assets;
    for (auto& a : modified) {
        double multiplier = 1.0;
        if (scenario == "Bull Market") {
            if (a.sector == "Technology") multiplier = 1.30;
            else if (a.sector == "Banking") multiplier = 1.20;
            else if (a.sector == "Energy") multiplier = 1.10;
        } else if (scenario == "Bear Market") {
            if (a.sector == "Technology") multiplier = 0.70;
            else if (a.sector == "Banking") multiplier = 0.85;
            else if (a.sector == "Healthcare") multiplier = 0.95;
        } else if (scenario == "Recession") {
            if (a.sector == "Healthcare") multiplier = 1.05;
            else if (a.sector == "Banking") multiplier = 0.70;
            else if (a.sector == "Technology") multiplier = 0.80;
            else if (a.sector == "Energy") multiplier = 0.85;
        } else if (scenario == "Recovery") {
            if (a.sector == "Technology") multiplier = 1.15;
            else if (a.sector == "Banking") multiplier = 1.25;
            else if (a.sector == "Energy") multiplier = 1.15;
        }
        a.expected_return *= multiplier;
        if (a.risk > 0) {
            a.risk_to_return = (a.expected_return * 100.0) / a.risk;
        }
    }
    return modified;
}

// Module 6: Calculate Holistic Portfolio Health Score
double calculatePortfolioHealth(const vector<Asset>& selected, int budgetConstraint) {
    if (selected.empty() || budgetConstraint <= 0) return 0.0;

    // 1. Return Score: Based on expected return yield vs typical target
    double totalReturn = 0.0;
    double totalSpent = 0.0;
    double totalLiquidity = 0.0;
    double totalRisk = 0.0;

    for (const auto& asset : selected) {
        totalReturn += asset.expected_return * asset.cost; // weighted return value
        totalSpent += asset.cost;
        totalLiquidity += asset.liquidity;
        totalRisk += asset.risk;
    }

    double avgWeightedReturn = totalReturn / totalSpent;
    // Normalize return score: target of 25% annual return gets 100
    double returnScore = min(100.0, (avgWeightedReturn / 0.25) * 100.0);
    if (returnScore < 0) returnScore = 0;

    // 2. Diversification Score: Proportion of sectors covered
    map<string, double> sectorCosts;
    for (const auto& asset : selected) {
        sectorCosts[asset.sector] += asset.cost;
    }
    
    double maxSectorConcentration = 0.0;
    for (const auto& pair : sectorCosts) {
        double concentration = pair.second / totalSpent;
        if (concentration > maxSectorConcentration) {
            maxSectorConcentration = concentration;
        }
    }
    // High concentration drops diversification score
    // 40% concentration or lower is perfect (100). 100% concentration is 0.
    double diversificationScore = 100.0;
    if (maxSectorConcentration > 0.40) {
        diversificationScore = max(0.0, 100.0 - ((maxSectorConcentration - 0.40) / 0.60) * 100.0);
    }
    // Factor in number of active sectors (more is better)
    double sectorCountRatio = static_cast<double>(sectorCosts.size()) / 4.0; // 4 unique sectors total
    diversificationScore = (diversificationScore * 0.7) + (sectorCountRatio * 30.0);

    // 3. Liquidity Score: Average liquidity scale (1-10) scaled to 0-100
    double avgLiquidity = totalLiquidity / selected.size();
    double liquidityScore = avgLiquidity * 10.0;

    // 4. Stability Score: Inverse of average risk (1-10)
    double avgRisk = totalRisk / selected.size();
    double stabilityScore = (10.0 - avgRisk) * 10.0; // Risk 1 -> Stability 90, Risk 10 -> Stability 0

    // Overall Weighted Score
    double healthScore = (0.4 * returnScore) + (0.3 * diversificationScore) + (0.2 * liquidityScore) + (0.1 * stabilityScore);
    return min(100.0, max(0.0, healthScore));
}

// Module 5: Market Crash Simulator Output
void simulateMarketCrash(const vector<Asset>& selected) {
    if (selected.empty()) {
        cout << "\n[!] Warning: No portfolio currently optimized. Allocate capital first.\n";
        return;
    }

    cout << "\n================ SYSTEMIC MARKET CRASH SIMULATION ================\n";
    cout << "Triggering Systemic Shock Event Parameters:\n";
    cout << " - Technology Sector Drops: -20.0%\n";
    cout << " - Banking Sector Drops:    -10.0%\n";
    cout << " - Healthcare Sector Drops: -5.0%\n";
    cout << " - Energy Sector Drops:     No Change\n";
    printSeparator();

    double preCrashValue = 0.0;
    double postCrashValue = 0.0;
    double totalCost = 0.0;

    cout << left << setw(24) << "Selected Asset" 
         << setw(13) << "Sector" 
         << right << setw(12) << "Cost" 
         << setw(15) << "Pre-Crash Return" 
         << setw(15) << "Post-Crash Return" 
         << setw(12) << "Net Change" << "\n";
    printSeparator();

    for (const auto& asset : selected) {
        double currentReturnVal = asset.expected_return * asset.cost;
        double crashMultiplier = 1.0;

        if (asset.sector == "Technology") crashMultiplier = 0.80;
        else if (asset.sector == "Banking") crashMultiplier = 0.90;
        else if (asset.sector == "Healthcare") crashMultiplier = 0.95;

        double postCrashReturnVal = currentReturnVal * crashMultiplier;
        
        preCrashValue += currentReturnVal;
        postCrashValue += postCrashReturnVal;
        totalCost += asset.cost;

        double percentChange = (crashMultiplier - 1.0) * 100.0;

        cout << left << setw(24) << asset.name
             << setw(13) << asset.sector
             << right << setw(12) << asset.cost
             << setw(14) << fixed << setprecision(2) << currentReturnVal
             << setw(14) << postCrashReturnVal
             << setw(11) << (percentChange >= 0 ? "+" : "") << percentChange << "%" << "\n";
    }

    printSeparator();
    double netLossVal = preCrashValue - postCrashValue;
    double netLossPercent = (preCrashValue > 0) ? (netLossVal / preCrashValue) * 100.0 : 0.0;

    cout << left << setw(35) << "Total Portfolio Cost:" << right << setw(15) << totalCost << "\n";
    cout << left << setw(35) << "Pre-Shock Portfolio Profit/Return:" << right << setw(15) << preCrashValue << "\n";
    cout << left << setw(35) << "Post-Shock Portfolio Profit/Return:" << right << setw(15) << postCrashValue << "\n";
    cout << "\033[1;31m"; // ANSI Red for warnings/losses
    cout << left << setw(35) << "Systemic Shock Net Loss:" << right << setw(15) << netLossVal << " (" << fixed << setprecision(2) << netLossPercent << "% return drop)" << "\n";
    cout << "\033[0m"; // Reset ANSI colors
    printSeparator();
}

// Module 3 & 4: Filter & Optimizer with dynamic programming
vector<Asset> optimizePortfolio(const vector<Asset>& allAssets, int budget, int riskLimit, int minLiquidity, bool& outOfRiskLimit) {
    outOfRiskLimit = false;

    // Step 1: Pre-Filtering by Liquidity
    vector<Asset> filtered;
    for (const auto& asset : allAssets) {
        if (asset.liquidity >= minLiquidity) {
            filtered.push_back(asset);
        }
    }

    int N = filtered.size();
    if (N == 0 || budget <= 0) {
        return {};
    }

    if (riskLimit < 0) return {};

    // Step 2: 0/1 Knapsack with TWO capacities (budget and risk)
    //   value(i)    = expected_return_i * cost_i   (profit, not the raw return rate)
    //   dp[i][w][r] = max profit using the first i assets with total cost <= w and total risk <= r
    //   dp[i][w][r] = max( dp[i-1][w][r], dp[i-1][w-cost_i][r-risk_i] + value(i) )
    // Complexity: O(N * B * R) time and O(N * B * R) space.
    const int W = budget + 1, RR = riskLimit + 1;
    vector<double> dp(static_cast<size_t>(N + 1) * W * RR, 0.0);
    auto at = [&](int i, int w, int r) -> double& { return dp[(static_cast<size_t>(i) * W + w) * RR + r]; };

    for (int i = 1; i <= N; ++i) {
        const int c = filtered[i - 1].cost;
        const int k = filtered[i - 1].risk;
        const double value = filtered[i - 1].expected_return * filtered[i - 1].cost;
        for (int w = 0; w <= budget; ++w) {
            for (int r = 0; r <= riskLimit; ++r) {
                double best = at(i - 1, w, r);                       // skip asset i
                if (c <= w && k <= r) {
                    best = max(best, at(i - 1, w - c, r - k) + value); // take asset i
                }
                at(i, w, r) = best;
            }
        }
    }

    // Step 3: Backtrack from dp[N][budget][riskLimit]
    vector<Asset> selected;
    int w = budget, r = riskLimit;
    for (int i = N; i > 0; --i) {
        if (at(i, w, r) - at(i - 1, w, r) > 1e-9) {
            selected.push_back(filtered[i - 1]);
            w -= filtered[i - 1].cost;
            r -= filtered[i - 1].risk;
        }
    }
    reverse(selected.begin(), selected.end());

    // Step 4: risk is a DP dimension, so this can no longer be exceeded (kept for the report).
    int totalRisk = 0;
    for (const auto& asset : selected) totalRisk += asset.risk;
    outOfRiskLimit = totalRisk > riskLimit;

    return selected;
}

// Module 4 Details & Concentration Warnings
void printPortfolioReport(const vector<Asset>& selected, int budgetConstraint, int riskLimit, bool riskWarning) {
    if (selected.empty()) {
        cout << "\n[!] Optimized Portfolio is Empty! Raise Budget or Lower Liquidity Constraints.\n";
        return;
    }

    cout << "\n==================== OPTIMIZED PORTFOLIO REPORT ====================\n";
    cout << left << setw(24) << "Asset Name" 
         << setw(13) << "Sector" 
         << right << setw(8) << "Weight/Cost" 
         << setw(12) << "Exp Return" 
         << setw(8) << "Risk" 
         << setw(10) << "Liquidity" << "\n";
    printSeparator();

    double totalReturnsSum = 0.0;
    int totalCostSpent = 0;
    int totalRiskSum = 0;
    double totalLiquiditySum = 0.0;

    for (const auto& asset : selected) {
        cout << left << setw(24) << asset.name
             << setw(13) << asset.sector
             << right << setw(8) << asset.cost
             << setw(11) << fixed << setprecision(2) << (asset.expected_return * 100.0) << "%"
             << setw(8) << asset.risk
             << setw(10) << asset.liquidity << "\n";
        
        totalReturnsSum += (asset.expected_return * asset.cost);
        totalCostSpent += asset.cost;
        totalRiskSum += asset.risk;
        totalLiquiditySum += asset.liquidity;
    }

    printSeparator();
    double avgWeightedReturn = (totalReturnsSum / totalCostSpent) * 100.0;
    double avgLiquidity = totalLiquiditySum / selected.size();

    cout << left << setw(35) << "Total Allocated Budget spent:" << right << setw(15) << totalCostSpent << " / " << budgetConstraint << "\n";
    cout << left << setw(35) << "Average Weighted Return Yield:" << right << setw(14) << fixed << setprecision(2) << avgWeightedReturn << "%\n";
    cout << left << setw(35) << "Cumulative Return Value (Profit):" << right << setw(15) << totalReturnsSum << "\n";
    cout << left << setw(35) << "Total Portfolio Risk Rating:" << right << setw(15) << totalRiskSum << " / " << riskLimit << "\n";
    cout << left << setw(35) << "Average Portfolio Liquidity:" << right << setw(15) << avgLiquidity << " / 10\n";
    printSeparator();

    // Risk Warnings
    if (riskWarning) {
        cout << "\033[1;31m"; // Red
        cout << "[!] RISK CONSTRAINT WARNING: Total Risk Rating (" << totalRiskSum << ") exceeds your configured limit of " << riskLimit << "!\n";
        cout << "\033[0m"; // Reset Color
    }

    // Sector Concentration Evaluator
    cout << "\nSector Diversification Summary:\n";
    map<string, int> sectorCostsMap;
    for (const auto& asset : selected) {
        sectorCostsMap[asset.sector] += asset.cost;
    }

    bool concentrationRiskTriggered = false;
    for (const auto& pair : sectorCostsMap) {
        double sectorPct = (static_cast<double>(pair.second) / totalCostSpent) * 100.0;
        cout << " - " << left << setw(12) << pair.first << ": Spent: " << pair.second 
             << " (" << fixed << setprecision(1) << sectorPct << "% of allocated portfolio)\n";
        
        if (sectorPct > 40.0) {
            concentrationRiskTriggered = true;
            cout << "   \033[1;33m" // Yellow warning
                 << "[!] Concentration Warning: " << pair.first << " exceeds diversified threshold of 40%!"
                 << "\033[0m\n";
        }
    }

    if (concentrationRiskTriggered) {
        cout << "\n\033[1;33m[!] DIVERSIFICATION CONCENTRATION ALERT: Consider manually moving capital away from concentrated sectors to mitigate sector shocks.\033[0m\n";
    } else {
        cout << "\n[+] Diversification is healthy. No single sector exceeds the 40% weight rule.\n";
    }
    
    double portfolio_risk_to_return = totalRiskSum > 0 ? (avgWeightedReturn / totalRiskSum) : 0;
    cout << "\n[+] Portfolio Risk-to-Return Ratio: " << fixed << setprecision(2) << portfolio_risk_to_return << "\n";
    printSeparator();
}

// Module 8: Rebalancing Suggestions
void printRebalancingSuggestions(const vector<Asset>& selected, const vector<Asset>& dataset, int minLiquidity) {
    if (selected.empty()) return;

    vector<Asset> unselected;
    for (const auto& a : dataset) {
        if (a.liquidity < minLiquidity) continue;
        bool found = false;
        for (const auto& s : selected) {
            if (s.name == a.name) { found = true; break; }
        }
        if (!found) unselected.push_back(a);
    }

    if (unselected.empty()) return;

    auto worst_sel_it = min_element(selected.begin(), selected.end(), [](const Asset& a, const Asset& b) {
        return a.risk_to_return < b.risk_to_return;
    });
    auto best_unsel_it = max_element(unselected.begin(), unselected.end(), [](const Asset& a, const Asset& b) {
        return a.risk_to_return < b.risk_to_return;
    });

    if (worst_sel_it != selected.end() && best_unsel_it != unselected.end()) {
        if (best_unsel_it->risk_to_return > worst_sel_it->risk_to_return * 1.2) {
            cout << "\n================= SMART REBALANCING SUGGESTIONS =================\n";
            cout << "To improve your risk-adjusted returns, consider the following swaps:\n";
            cout << "\033[1;31m[-] SELL:\033[0m " << worst_sel_it->name 
                 << " | Risk-to-Return Ratio: " << fixed << setprecision(2) << worst_sel_it->risk_to_return << "\n";
            cout << "\033[1;32m[+] BUY: \033[0m " << best_unsel_it->name 
                 << " | Risk-to-Return Ratio: " << fixed << setprecision(2) << best_unsel_it->risk_to_return << "\n";
            printSeparator();
        } else {
            cout << "\n[+] Your portfolio is highly efficient. No smart rebalancing suggestions at this time.\n";
        }
    }
}

// Merge sort (descending smart score) — O(n log n), stable. Hand-written instead of std::sort.
void mergeSortBySmartScore(vector<Asset>& a, int lo, int hi, vector<Asset>& tmp) {
    if (hi - lo <= 1) return;
    int mid = (lo + hi) / 2;
    mergeSortBySmartScore(a, lo, mid, tmp);
    mergeSortBySmartScore(a, mid, hi, tmp);
    int i = lo, j = mid, k = lo;
    while (i < mid && j < hi) tmp[k++] = (a[i].smart_score >= a[j].smart_score) ? a[i++] : a[j++];
    while (i < mid) tmp[k++] = a[i++];
    while (j < hi) tmp[k++] = a[j++];
    for (int t = lo; t < hi; ++t) a[t] = tmp[t];
}

// ==========================================
// Phase 2: Advanced Analytics Modules
// ==========================================

void printAdvancedAnalytics(vector<Asset> selected, vector<Asset> dataset, int budgetConstraint) {
    if (selected.empty()) {
        cout << "\n[!] Warn: No portfolio optimized. Allocate capital first.\n";
        return;
    }
    
    cout << "\n================= PHASE 2: ADVANCED ANALYTICS =================\n";
    
    // 1. Boom Simulator
    cout << "\n[1] Market Boom Simulator (Bull Trigger):\n";
    double preBoomValue = 0.0, postBoomValue = 0.0;
    for (const auto& a : selected) {
        double currentRet = a.expected_return * a.cost;
        double mult = 1.0;
        if (a.sector == "Technology") mult = 1.40;
        else if (a.sector == "Banking") mult = 1.25;
        else if (a.sector == "Healthcare") mult = 1.10;
        else if (a.sector == "Energy") mult = 1.20;
        preBoomValue += currentRet;
        postBoomValue += (currentRet * mult);
    }
    double boomGainPct = preBoomValue > 0 ? ((postBoomValue - preBoomValue) / preBoomValue) * 100.0 : 0.0;
    cout << " - Pre-Boom Value:  " << fixed << setprecision(2) << preBoomValue << "\n";
    cout << " - Post-Boom Value: " << postBoomValue << "\n";
    cout << " - Net Gain:        \033[1;32m+" << (postBoomValue - preBoomValue) << " (+" << boomGainPct << "%)\033[0m\n";
    
    // 2. Growth Forecast
    cout << "\n[2] 1-Year Growth Forecast:\n";
    double totalCost = 0.0, totalRet = 0.0;
    for (const auto& a : selected) { totalCost += a.cost; totalRet += (a.expected_return * a.cost); }
    double weightedRet = totalCost > 0 ? (totalRet / totalCost) : 0.0;
    double forecast1Y = totalCost * (1.0 + weightedRet);
    cout << " - Current Value:   $" << totalCost << "\n";
    cout << " - Expected 1Y Val: $" << forecast1Y << "\n";
    cout << " - Growth Rate:     " << (weightedRet * 100.0) << "%\n";
    
    // 3. Efficiency Rating
    cout << "\n[3] Portfolio Efficiency Rating:\n";
    double spentBudget = totalCost;
    double totalRisk = 0;
    for (const auto& a : selected) totalRisk += a.risk;
    double rAr = totalRisk > 0 ? (weightedRet * 100.0) / totalRisk : 0.0;
    double budgetUtil = budgetConstraint > 0 ? (spentBudget / budgetConstraint) * 100.0 : 0.0;
    double effScore = min(100.0, (rAr * 15.0) + (budgetUtil * 0.3) + (weightedRet * 100.0));
    string grade = "Poor";
    if (effScore >= 80) grade = "\033[1;32mExcellent\033[0m";
    else if (effScore >= 60) grade = "\033[1;36mGood\033[0m";
    else if (effScore >= 40) grade = "\033[1;33mAverage\033[0m";
    else grade = "\033[1;31mPoor\033[0m";
    cout << " - Grade:           " << grade << "\n";
    cout << " - Eff Score:       " << effScore << " / 100\n";
    cout << " - Utilized Budget: " << budgetUtil << "%\n";
    
    // 4. Stability Index
    cout << "\n[4] Stability Index:\n";
    double weightedVar = 0.0;
    int posPeriods = 0, totPeriods = 0;
    double worstRet = 1000.0;
    for (const auto& a : selected) {
        double w = a.cost / totalCost;
        double mean = 0;
        for (double r : a.historical_returns) mean += r;
        mean /= 5.0;
        double var = 0;
        for (double r : a.historical_returns) {
            var += pow(r - mean, 2);
            if (r < worstRet) worstRet = r;
            if (r > 0) posPeriods++;
            totPeriods++;
        }
        var /= 5.0;
        weightedVar += (var * w);
    }
    double vol = sqrt(weightedVar);
    double consScore = totPeriods > 0 ? (static_cast<double>(posPeriods) / totPeriods) * 100.0 : 0.0;
    double stabilityIndex = min(100.0, max(0.0, (1.0 - vol * 5.0) * 60.0 + consScore * 0.4));
    cout << " - Index Score:     " << stabilityIndex << " / 100\n";
    cout << " - Volatility:      " << (vol * 100.0) << "%\n";
    cout << " - Max Drawdown:    " << (worstRet < 0 ? worstRet * 100.0 : 0.0) << "%\n";
    
    // 5. Investment Rankings (Merge Sort based on Smart Score)
    cout << "\n[5] Top 3 Recommended Assets (ESG/Smart Ranking):\n";
    vector<Asset> sortedAssets = dataset;
    vector<Asset> mergeBuffer(sortedAssets.size());
    mergeSortBySmartScore(sortedAssets, 0, static_cast<int>(sortedAssets.size()), mergeBuffer);
    for(int i = 0; i < min(3, (int)sortedAssets.size()); i++) {
        cout << " #" << (i+1) << ". " << left << setw(22) << sortedAssets[i].name 
             << " | Smart Score: " << setw(5) << sortedAssets[i].smart_score 
             << " | ESG: " << sortedAssets[i].esg_score << "\n";
    }
    printSeparator();
}

// ==========================================
// Phase 3: Forex Arbitrage (Bellman-Ford, Unit III)
// ==========================================
// Edge i -> j has weight -ln(rate[i][j]). A loop whose rates multiply to > 1 has negative total
// weight, so arbitrage = negative-cycle detection. O(V * E) time.

const vector<string> CURRENCIES = {"USD", "EUR", "GBP", "INR", "JPY", "CHF"};
const double FX_EPS = 1e-12;

// SAMPLE rates: rate[i][j] = value_i / value_j * (1 - spread_ij). Same data as the web app.
vector<vector<double>> fairMarketRates() {
    const double value[6] = {1.0, 1.08, 1.27, 0.0119, 0.0067, 1.13};
    // symmetric spreads; order USD EUR GBP INR JPY CHF
    const double spread[6][6] = {
        {0,      0.0005, 0.0008, 0.003, 0.0007, 0.001 },
        {0.0005, 0,      0.002,  0.015, 0.0012, 0.001 },
        {0.0008, 0.002,  0,      0.02,  0.0015, 0.0018},
        {0.003,  0.015,  0.02,   0,     0.025,  0.022 },
        {0.0007, 0.0012, 0.0015, 0.025, 0,      0.002 },
        {0.001,  0.001,  0.0018, 0.022, 0.002,  0     }};
    vector<vector<double>> r(6, vector<double>(6, 1.0));
    for (int i = 0; i < 6; ++i)
        for (int j = 0; j < 6; ++j)
            if (i != j) r[i][j] = value[i] / value[j] * (1.0 - spread[i][j]);
    return r;
}

// Stale EUR/GBP quote: EUR->GBP 1.2% too high (and GBP->EUR correspondingly low).
vector<vector<double>> marketGlitchRates() {
    vector<vector<double>> r = fairMarketRates();
    r[1][2] *= 1.012;
    r[2][1] /= 1.012;
    return r;
}

struct FxEdge { int from, to; double w; };

struct ArbitrageResult {
    vector<int> cycle;      // trading order, empty if none
    double profit = 0.0;    // product of rates - 1
    int passes = 0;
    long long relaxations = 0;
    vector<int> trace;      // distance updates per pass
};

ArbitrageResult detectArbitrage(const vector<vector<double>>& rates) {
    const int V = static_cast<int>(rates.size());
    vector<FxEdge> edges;
    for (int i = 0; i < V; ++i)
        for (int j = 0; j < V; ++j)
            if (i != j && rates[i][j] > 0) edges.push_back({i, j, -log(rates[i][j])});

    // Virtual super-source: every dist starts at 0.
    vector<double> dist(V, 0.0);
    vector<int> pred(V, -1);
    ArbitrageResult res;

    // V-1 synchronous passes (pass k relaxes against the distances from pass k-1).
    for (int pass = 1; pass <= V - 1; ++pass) {
        res.passes++;
        vector<double> prev = dist;
        int changed = 0;
        for (const auto& e : edges) {
            res.relaxations++;
            if (prev[e.from] + e.w < dist[e.to] - FX_EPS) {
                dist[e.to] = prev[e.from] + e.w;
                pred[e.to] = e.from;
                changed++;
            }
        }
        res.trace.push_back(changed);
        if (changed == 0) return res; // early exit: distances are final, no negative cycle
    }

    // Extra pass: any improvement proves a negative cycle.
    res.passes++;
    vector<double> prev = dist;
    vector<int> relaxed;
    for (const auto& e : edges) {
        res.relaxations++;
        if (prev[e.from] + e.w < dist[e.to] - FX_EPS) {
            dist[e.to] = prev[e.from] + e.w;
            pred[e.to] = e.from;
            relaxed.push_back(e.to);
        }
    }
    res.trace.push_back(static_cast<int>(relaxed.size()));

    for (int v : relaxed) {
        // Walk pred V times to land inside the cycle, then collect it.
        int x = v;
        bool ok = true;
        for (int i = 0; i < V && ok; ++i) { x = pred[x]; ok = (x != -1); }
        if (!ok) continue;
        vector<int> cyc = {x};
        for (int y = pred[x]; y != x; y = pred[y]) {
            if (y == -1 || static_cast<int>(cyc.size()) > V) { ok = false; break; }
            cyc.push_back(y);
        }
        if (!ok) continue;
        reverse(cyc.begin(), cyc.end()); // pred points backwards
        // rotate so the lowest index (USD if present) comes first
        rotate(cyc.begin(), min_element(cyc.begin(), cyc.end()), cyc.end());
        double product = 1.0;
        for (size_t k = 0; k < cyc.size(); ++k) product *= rates[cyc[k]][cyc[(k + 1) % cyc.size()]];
        res.cycle = cyc;
        res.profit = product - 1.0;
        break;
    }
    return res;
}

void printRateMatrix(const vector<vector<double>>& r) {
    cout << left << setw(6) << "" ;
    for (const auto& c : CURRENCIES) cout << right << setw(13) << c;
    cout << "\n";
    for (size_t i = 0; i < r.size(); ++i) {
        cout << left << setw(6) << CURRENCIES[i];
        for (size_t j = 0; j < r.size(); ++j) cout << right << setw(13) << setprecision(6) << defaultfloat << r[i][j];
        cout << "\n";
    }
    cout << fixed;
}

void runArbitrageMenu() {
    cout << "\n================ FOREX ARBITRAGE DETECTOR (BELLMAN-FORD) ================\n";
    cout << "Rates are SAMPLE rates for demonstration, not live quotes.\n";
    cout << "1. Fair market (no arbitrage)\n";
    cout << "2. Market glitch (stale EUR/GBP quote)\n";
    cout << "3. Enter a 6x6 matrix manually\n";
    cout << "Choice [1-3]: ";
    int choice;
    if (!(cin >> choice)) { cin.clear(); cin.ignore(numeric_limits<streamsize>::max(), '\n'); return; }

    vector<vector<double>> rates = (choice == 2) ? marketGlitchRates() : fairMarketRates();
    if (choice == 3) {
        cout << "Enter 36 rates row by row (order USD EUR GBP INR JPY CHF; diagonal = 1):\n";
        for (int i = 0; i < 6; ++i)
            for (int j = 0; j < 6; ++j)
                while (!(cin >> rates[i][j]) || rates[i][j] <= 0) {
                    cin.clear();
                    cin.ignore(numeric_limits<streamsize>::max(), '\n');
                    cout << "   [!] rate[" << CURRENCIES[i] << "][" << CURRENCIES[j] << "] must be positive: ";
                }
    }

    cout << "\nRate matrix (row -> column):\n";
    printRateMatrix(rates);
    printSeparator();

    ArbitrageResult res = detectArbitrage(rates);
    cout << "Passes used: " << res.passes << "   Edge relaxations: " << res.relaxations
         << "   (V*E = " << 6 * 30 << ")\n";
    cout << "Per-pass distance updates: ";
    for (size_t k = 0; k < res.trace.size(); ++k) cout << (k ? ", " : "") << res.trace[k];
    cout << "\n";
    printSeparator();

    if (res.cycle.empty()) {
        cout << "\033[1;32m[+] No negative cycle: no arbitrage in this matrix.\033[0m\n";
        return;
    }

    cout << "\033[1;33m[!] ARBITRAGE FOUND: ";
    for (int c : res.cycle) cout << CURRENCIES[c] << " -> ";
    cout << CURRENCIES[res.cycle[0]] << "\033[0m\n";
    cout << "Profit per loop: " << setprecision(4) << (res.profit * 100.0) << "%\n\n";

    double amount = 10000.0;
    cout << "Trading 10,000 " << CURRENCIES[res.cycle[0]] << " around the loop:\n";
    for (size_t k = 0; k < res.cycle.size(); ++k) {
        int from = res.cycle[k], to = res.cycle[(k + 1) % res.cycle.size()];
        double out = amount * rates[from][to];
        cout << "  " << (k + 1) << ". " << CURRENCIES[from] << " -> " << CURRENCIES[to]
             << "  @ " << setprecision(6) << rates[from][to]
             << "  : " << setprecision(2) << amount << " " << CURRENCIES[from]
             << " -> " << out << " " << CURRENCIES[to] << "\n";
        amount = out;
    }
    cout << "  Net gain: \033[1;32m+" << setprecision(2) << (amount - 10000.0) << " "
         << CURRENCIES[res.cycle[0]] << "\033[0m\n";
    printSeparator();
}

// ==========================================
// Phase 3: Chart-pattern search (KMP & Rabin-Karp, Unit IV)
// ==========================================

// mulberry32 PRNG + Box-Muller, same generator family as the web app's price series.
struct Mulberry32 {
    uint32_t a;
    explicit Mulberry32(uint32_t seed) : a(seed) {}
    double next() {
        a += 0x6D2B79F5u;
        uint32_t t = a;
        t = (t ^ (t >> 15)) * (t | 1u);
        t ^= t + (t ^ (t >> 7)) * (t | 61u);
        return static_cast<double>(t ^ (t >> 14)) / 4294967296.0;
    }
};

uint32_t fnv1a(const string& s) {
    uint32_t h = 0x811C9DC5u;
    for (unsigned char c : s) { h ^= c; h *= 0x01000193u; }
    return h;
}

// 750 days of geometric random walk; each daily move encoded as U / D / F.
string encodedPriceString(const Asset& asset, double threshold, int days = 750, uint32_t seed = 347) {
    Mulberry32 rng(seed ^ fnv1a(asset.name));
    const double mu = log(1.0 + max(asset.expected_return, -0.9)) / 252.0;
    const double sigma = (0.05 + 0.035 * asset.risk) / sqrt(252.0);
    const double PI = 3.14159265358979323846;
    string s;
    for (int t = 1; t < days; ++t) {
        double u = 0.0;
        while (u == 0.0) u = rng.next();
        double v = rng.next();
        double z = sqrt(-2.0 * log(u)) * cos(2.0 * PI * v);
        double ret = exp(mu - sigma * sigma / 2.0 + sigma * z) - 1.0;
        s += (ret > threshold) ? 'U' : (ret < -threshold) ? 'D' : 'F';
    }
    return s;
}

struct MatchStats { vector<int> positions; long long comparisons = 0; int spurious = 0; };

// KMP prefix function: pi[q] = longest proper prefix of P[0..q] that is also its suffix. O(m)
vector<int> prefixFunction(const string& P) {
    vector<int> pi(P.size(), 0);
    int k = 0;
    for (size_t q = 1; q < P.size(); ++q) {
        while (k > 0 && P[k] != P[q]) k = pi[k - 1];
        if (P[k] == P[q]) k++;
        pi[q] = k;
    }
    return pi;
}

// Knuth-Morris-Pratt: O(n + m)
MatchStats kmpSearch(const string& T, const string& P, const vector<int>& pi) {
    MatchStats st;
    const int n = static_cast<int>(T.size()), m = static_cast<int>(P.size());
    if (m == 0 || m > n) return st;
    int q = 0;
    for (int i = 0; i < n; ++i) {
        for (;;) {
            st.comparisons++;
            if (P[q] == T[i]) { q++; break; }
            if (q == 0) break;
            q = pi[q - 1];
        }
        if (q == m) { st.positions.push_back(i - m + 1); q = pi[q - 1]; }
    }
    return st;
}

// Rabin-Karp with rolling hash mod prime q (radix d = 3 for the alphabet {U, D, F}).
MatchStats rabinKarpSearch(const string& T, const string& P, long long q = 13) {
    MatchStats st;
    const int n = static_cast<int>(T.size()), m = static_cast<int>(P.size());
    if (m == 0 || m > n) return st;
    auto val = [](char c) { return c == 'U' ? 0 : c == 'D' ? 1 : 2; };
    const long long d = 3;
    long long h = 1;
    for (int i = 0; i < m - 1; ++i) h = (h * d) % q;
    long long p = 0, t = 0;
    for (int i = 0; i < m; ++i) { p = (d * p + val(P[i])) % q; t = (d * t + val(T[i])) % q; }
    for (int s = 0; s <= n - m; ++s) {
        if (p == t) {
            int j = 0;
            while (j < m) { st.comparisons++; if (T[s + j] != P[j]) break; j++; }
            if (j == m) st.positions.push_back(s); else st.spurious++;
        }
        if (s < n - m) t = (d * (t - (val(T[s]) * h) % q + q) + val(T[s + m])) % q;
    }
    return st;
}

void runPatternMenu(const vector<Asset>& dataset) {
    cout << "\n================ CHART-PATTERN SCANNER (KMP & RABIN-KARP) ================\n";
    for (size_t i = 0; i < dataset.size(); ++i) cout << (i + 1) << ". " << dataset[i].name << "\n";
    cout << "Select asset [1-" << dataset.size() << "]: ";
    int a;
    if (!(cin >> a) || a < 1 || a > static_cast<int>(dataset.size())) {
        cin.clear(); cin.ignore(numeric_limits<streamsize>::max(), '\n');
        cout << "[!] Invalid asset.\n";
        return;
    }
    cout << "Flat threshold in % (e.g. 0.5): ";
    double thrPct;
    if (!(cin >> thrPct) || thrPct < 0) { cin.clear(); cin.ignore(numeric_limits<streamsize>::max(), '\n'); thrPct = 0.5; }
    cout << "Pattern over {U,D,F} (e.g. UUU, DDDUUU, DUDU): ";
    string raw, P;
    cin >> raw;
    for (char c : raw) { c = static_cast<char>(toupper(static_cast<unsigned char>(c))); if (c == 'U' || c == 'D' || c == 'F') P += c; }
    if (P.empty()) { cout << "[!] Pattern must contain U, D or F.\n"; return; }

    const Asset& asset = dataset[a - 1];
    string T = encodedPriceString(asset, thrPct / 100.0);
    cout << "\nSample price string for " << asset.name << " (" << T.size() << " daily moves, first 60):\n  "
         << T.substr(0, 60) << "...\n";

    vector<int> pi = prefixFunction(P);
    cout << "\nKMP prefix table for " << P << ":\n  q   : ";
    for (size_t q = 0; q < P.size(); ++q) cout << setw(3) << (q + 1);
    cout << "\n  P[q]: ";
    for (char c : P) cout << setw(3) << c;
    cout << "\n  pi  : ";
    for (int v : pi) cout << setw(3) << v;
    cout << "\n";
    printSeparator();

    MatchStats kmp = kmpSearch(T, P, pi);
    MatchStats rk = rabinKarpSearch(T, P, 13);
    long long naiveWorst = P.size() <= T.size()
        ? static_cast<long long>(T.size() - P.size() + 1) * static_cast<long long>(P.size()) : 0;

    cout << left << setw(14) << "Algorithm" << right << setw(10) << "Matches" << setw(14) << "Comparisons"
         << setw(16) << "Spurious hits" << "\n";
    cout << left << setw(14) << "KMP" << right << setw(10) << kmp.positions.size() << setw(14) << kmp.comparisons
         << setw(16) << "-" << "\n";
    cout << left << setw(14) << "Rabin-Karp" << right << setw(10) << rk.positions.size() << setw(14) << rk.comparisons
         << setw(16) << rk.spurious << "\n";
    cout << "(naive worst case would be (n-m+1)*m = " << naiveWorst << " comparisons; Rabin-Karp uses q = 13)\n";
    cout << (kmp.positions == rk.positions ? "\033[1;32m[+] Both algorithms found identical matches.\033[0m\n"
                                           : "\033[1;31m[!] Algorithms disagree!\033[0m\n");

    int up = 0, total = 0;
    for (int s : kmp.positions) {
        size_t nxt = static_cast<size_t>(s) + P.size();
        if (nxt < T.size()) { total++; if (T[nxt] == 'U') up++; }
    }
    if (total > 0)
        cout << "After " << P << ", the next day was UP " << setprecision(1) << (100.0 * up / total)
             << "% of the time (" << up << " of " << total << ").\n";
    cout << "Match start positions: ";
    for (size_t k = 0; k < kmp.positions.size() && k < 20; ++k) cout << (k ? ", " : "") << kmp.positions[k];
    if (kmp.positions.size() > 20) cout << ", ...";
    cout << "\n";
    printSeparator();
}

// ==========================================
// 4. INTERACTIVE CLI MENU ENVIRONMENT
// ==========================================
int main() {
    // Initialize dataset and run predictive models
    vector<Asset> dataset = getInitialDataset();
    calculateExpectedReturns(dataset);

    // Initial default user constraints
    int budget = 65;
    int riskLimit = 15;
    int minLiquidity = 6;
    vector<Asset> currentPortfolio;
    bool riskWarningOccurred = false;

    // Run initial default optimization so menu item 3 and 4 work out of the box
    currentPortfolio = optimizePortfolio(dataset, budget, riskLimit, minLiquidity, riskWarningOccurred);

    while (true) {
        cout << "\n===================================================================\n";
        cout << "         FOREX ARBITRAGE & PORTFOLIO ENGINE (C++17, DAA project)   \n";
        cout << "===================================================================\n";
        cout << "Current Optimization Constraints:\n";
        cout << " - Total Capital Budget:          $" << budget << "\n";
        cout << " - Risk Ceiling Limit:            " << riskLimit << "\n";
        cout << " - Minimum Required Liquidity:    " << minLiquidity << "/10\n";
        printSeparator();
        cout << "1. View Available Investment Dataset (SMA-Based Expected Returns)\n";
        cout << "2. Configure Constraints & Run Knapsack 0/1 Optimizer Engine\n";
        cout << "3. Execute Systemic Market Crash Simulation on Current Portfolio\n";
        cout << "4. Generate Holistic Portfolio Health Score & Advanced Analytics\n";
        cout << "5. Run Scenario-Based Optimization (Bull/Bear/Recession/Recovery)\n";
        cout << "6. Get Smart Portfolio Rebalancing Suggestions\n";
        cout << "7. Run Phase 2 Advanced Analytics (Boom, Growth, Efficiency, Rankings)\n";
        cout << "8. Forex Arbitrage Detector (Bellman-Ford negative cycle)\n";
        cout << "9. Chart-Pattern Scanner (KMP & Rabin-Karp)\n";
        cout << "10. Exit Application\n";
        printSeparator();
        cout << "Select Menu Action [1-10]: ";

        int choice;
        if (!(cin >> choice)) {
            cout << "\n[!] Invalid input. Resetting console stream...\n";
            cin.clear();
            cin.ignore(numeric_limits<streamsize>::max(), '\n');
            continue;
        }

        switch (choice) {
            case 1:
                viewDataset(dataset);
                break;
            case 2:
                cout << "\n================= CONFIGURATION PARAMETERS =================\n";
                cout << "Select an Investor Profile:\n";
                cout << "1. Conservative (Budget $50, Max Risk 10, Min Liq 8)\n";
                cout << "2. Moderate (Budget $65, Max Risk 15, Min Liq 6)\n";
                cout << "3. Aggressive (Budget $80, Max Risk 25, Min Liq 4)\n";
                cout << "4. Custom (Enter values manually)\n";
                cout << "Choice [1-4]: ";
                int profChoice = 0;
                cin >> profChoice;

                if (profChoice == 1) { budget = 50; riskLimit = 10; minLiquidity = 8; }
                else if (profChoice == 2) { budget = 65; riskLimit = 15; minLiquidity = 6; }
                else if (profChoice == 3) { budget = 80; riskLimit = 25; minLiquidity = 4; }
                else {
                    cout << "Enter Allocation Capital Budget (integer dollar value): ";
                    while (!(cin >> budget) || budget <= 0) {
                        cout << "   [!] Input must be a positive integer budget: ";
                        cin.clear();
                        cin.ignore(numeric_limits<streamsize>::max(), '\n');
                    }

                    cout << "Enter Maximum Portfolio Risk Limit (integer scale 1-50): ";
                    while (!(cin >> riskLimit) || riskLimit <= 0) {
                        cout << "   [!] Input must be a positive integer risk rating: ";
                        cin.clear();
                        cin.ignore(numeric_limits<streamsize>::max(), '\n');
                    }

                    cout << "Enter Minimum Required Asset Liquidity Threshold (integer scale 1-10): ";
                    while (!(cin >> minLiquidity) || minLiquidity < 1 || minLiquidity > 10) {
                        cout << "   [!] Liquidity score must be between 1 and 10: ";
                        cin.clear();
                        cin.ignore(numeric_limits<streamsize>::max(), '\n');
                    }
                }

                // Run core optimization engine with inputs
                currentPortfolio = optimizePortfolio(dataset, budget, riskLimit, minLiquidity, riskWarningOccurred);
                printPortfolioReport(currentPortfolio, budget, riskLimit, riskWarningOccurred);
                break;

            case 3:
                simulateMarketCrash(currentPortfolio);
                break;

            case 4: {
                if (currentPortfolio.empty()) {
                    cout << "\n[!] Warn: No portfolio has been optimized yet. Complete optimization first.\n";
                    break;
                }
                double score = calculatePortfolioHealth(currentPortfolio, budget);
                cout << "\n================= DETAILED PORTFOLIO HEALTH REPORT =================\n";
                cout << "This quantitative report uses model analytics to evaluate performance:\n";
                printSeparator();

                // Compute standard weighted variables
                double totalRetSum = 0.0;
                double totalCostSpent = 0.0;
                double totalLiq = 0.0;
                double totalRsk = 0.0;
                for (const auto& asset : currentPortfolio) {
                    totalRetSum += (asset.expected_return * asset.cost);
                    totalCostSpent += asset.cost;
                    totalLiq += asset.liquidity;
                    totalRsk += asset.risk;
                }
                double avgRet = totalRetSum / totalCostSpent;
                double avgLiq = totalLiq / currentPortfolio.size();
                double avgRsk = totalRsk / currentPortfolio.size();

                // Health Component Breakdowns
                double returnScore = min(100.0, (avgRet / 0.25) * 100.0);
                
                map<string, double> sectorCosts;
                for (const auto& asset : currentPortfolio) {
                    sectorCosts[asset.sector] += asset.cost;
                }
                double maxSectorConcentration = 0.0;
                for (const auto& pair : sectorCosts) {
                    double pct = pair.second / totalCostSpent;
                    if (pct > maxSectorConcentration) maxSectorConcentration = pct;
                }
                double divScore = (maxSectorConcentration > 0.40) ? max(0.0, 100.0 - ((maxSectorConcentration - 0.40) / 0.60) * 100.0) : 100.0;
                double sectorRatio = static_cast<double>(sectorCosts.size()) / 4.0;
                divScore = (divScore * 0.7) + (sectorRatio * 30.0);

                double liqScore = avgLiq * 10.0;
                double stabScore = (10.0 - avgRsk) * 10.0;

                cout << "  1. Yield & Profit Score (Weight: 40%):    " << fixed << setprecision(1) << returnScore << " / 100\n";
                cout << "     * Target Yield standard: 25.0%. Portfolio Yield: " << (avgRet * 100.0) << "%\n";
                cout << "  2. Diversification Score (Weight: 30%):    " << divScore << " / 100\n";
                cout << "     * Sector coverage: " << sectorCosts.size() << " of 4 unique sectors. Max Sector Concentration: " << (maxSectorConcentration * 100.0) << "%\n";
                cout << "  3. Liquidity Support Score (Weight: 20%):  " << liqScore << " / 100\n";
                cout << "     * Average Liquidity Ratio: " << avgLiq << " / 10\n";
                cout << "  4. Stress Stability Score (Weight: 10%):   " << stabScore << " / 100\n";
                cout << "     * Base volatility rating. Average Volatility/Risk: " << avgRsk << " / 10\n";
                printSeparator();
                
                // Color formatting based on threshold levels
                if (score >= 80.0) {
                    cout << "  >> OVERALL PORTFOLIO HEALTH SCORE: \033[1;32m" << score << " / 100 (EXCELLENT)\033[0m\n";
                } else if (score >= 60.0) {
                    cout << "  >> OVERALL PORTFOLIO HEALTH SCORE: \033[1;33m" << score << " / 100 (GOOD/MODERATE)\033[0m\n";
                } else {
                    cout << "  >> OVERALL PORTFOLIO HEALTH SCORE: \033[1;31m" << score << " / 100 (CRITICAL POOR)\033[0m\n";
                }
                printSeparator();
                break;
            }

            case 5: {
                cout << "\n================= SCENARIO-BASED OPTIMIZATION =================\n";
                cout << "Select Macroeconomic Scenario:\n";
                cout << "1. Bull Market (+Tech, +Banking)\n";
                cout << "2. Bear Market (-Tech, -Banking, -Health)\n";
                cout << "3. Recession (+Health, -Bank, -Tech, -Energy)\n";
                cout << "4. Recovery (+Tech, +Bank, +Energy)\n";
                cout << "Choice [1-4]: ";
                int scenChoice = 0;
                cin >> scenChoice;
                string scenName = "Normal";
                if (scenChoice == 1) scenName = "Bull Market";
                else if (scenChoice == 2) scenName = "Bear Market";
                else if (scenChoice == 3) scenName = "Recession";
                else if (scenChoice == 4) scenName = "Recovery";

                vector<Asset> scenDataset = applyScenario(dataset, scenName);
                cout << "\nApplying '" << scenName << "' modifiers...\n";
                vector<Asset> scenPortfolio = optimizePortfolio(scenDataset, budget, riskLimit, minLiquidity, riskWarningOccurred);
                printPortfolioReport(scenPortfolio, budget, riskLimit, riskWarningOccurred);
                break;
            }

            case 6:
                printRebalancingSuggestions(currentPortfolio, dataset, minLiquidity);
                break;

            case 7:
                printAdvancedAnalytics(currentPortfolio, dataset, budget);
                break;

            case 8:
                runArbitrageMenu();
                break;

            case 9:
                runPatternMenu(dataset);
                break;

            case 10:
                cout << "\nExiting Portfolio Optimization Suite. Safe investing!\n";
                return 0;

            default:
                cout << "\n[!] Option code " << choice << " not recognized. Try again.\n";
                break;
        }
    }
}
