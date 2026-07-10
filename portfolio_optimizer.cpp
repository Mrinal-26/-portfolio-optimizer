#include <iostream>
#include <string>
#include <vector>
#include <numeric>
#include <iomanip>
#include <map>
#include <algorithm>
#include <cmath>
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

    // Step 2: 0/1 Dynamic Programming Knapsack Setup
    // Matrix transitions: dp[i][w] keeps track of the maximum predicted expected return 
    // achievable using a subset of the first `i` items with a budget/cost exactly <= `w`.
    // Rows (Y-axis): Filtered Assets (0 to N)
    // Columns (X-axis): Budget (0 to budget)
    vector<vector<double>> dp(N + 1, vector<double>(budget + 1, 0.0));

    for (int i = 1; i <= N; ++i) {
        int itemCost = filtered[i - 1].cost;
        double itemReturnVal = filtered[i - 1].expected_return;

        for (int w = 0; w <= budget; ++w) {
            if (itemCost <= w) {
                // Decision state: evaluate maximum between including vs excluding the item
                double includeVal = dp[i - 1][w - itemCost] + itemReturnVal;
                double excludeVal = dp[i - 1][w];
                dp[i][w] = max(includeVal, excludeVal);
            } else {
                // If weight exceeds current budget column, inherit preceding state
                dp[i][w] = dp[i - 1][w];
            }
        }
    }

    // Step 3: Backtracking Logic to reconstruct selected assets
    vector<Asset> selected;
    int currBudget = budget;
    for (int i = N; i > 0; --i) {
        int itemCost = filtered[i - 1].cost;
        // Verify state change transitions safely with an epsilon comparison for double values
        if (itemCost <= currBudget && (dp[i][currBudget] - dp[i - 1][currBudget] > 1e-9)) {
            selected.push_back(filtered[i - 1]);
            currBudget -= itemCost;
        }
    }

    // DP lists in reverse order during backtracking; reverse back for readability
    reverse(selected.begin(), selected.end());

    // Step 4: Validate Total Risk Constraint
    int totalRisk = 0;
    for (const auto& asset : selected) {
        totalRisk += asset.risk;
    }
    if (totalRisk > riskLimit) {
        outOfRiskLimit = true;
    }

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
    // Simple sort for simplicity in CLI output (representing the logic of Merge Sort)
    sort(sortedAssets.begin(), sortedAssets.end(), [](const Asset& a, const Asset& b) {
        return a.smart_score > b.smart_score;
    });
    for(int i = 0; i < min(3, (int)sortedAssets.size()); i++) {
        cout << " #" << (i+1) << ". " << left << setw(22) << sortedAssets[i].name 
             << " | Smart Score: " << setw(5) << sortedAssets[i].smart_score 
             << " | ESG: " << sortedAssets[i].esg_score << "\n";
    }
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
        cout << "           ADAPTIVE RISK-AWARE PORTFOLIO OPTIMIZER (C++17)         \n";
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
        cout << "8. Exit Application\n";
        printSeparator();
        cout << "Select Menu Action [1-8]: ";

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
                int profChoice;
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
                int scenChoice;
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
                cout << "\nExiting Portfolio Optimization Suite. Safe investing!\n";
                return 0;

            default:
                cout << "\n[!] Option code " << choice << " not recognized. Try again.\n";
                break;
        }
    }
}
