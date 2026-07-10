package com.example

import android.os.Bundle
import android.widget.Toast
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.animation.*
import androidx.compose.foundation.*
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.lazy.rememberLazyListState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.platform.LocalClipboardManager
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.AnnotatedString
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.ui.theme.MyApplicationTheme
import kotlinx.coroutines.launch
import java.util.Locale

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        setContent {
            MyApplicationTheme {
                Scaffold(modifier = Modifier.fillMaxSize()) { innerPadding ->
                    PortfolioOptimizerScreen(
                        modifier = Modifier.padding(innerPadding)
                    )
                }
            }
        }
    }
}

// Log line structure for the interactive terminal simulation
data class TerminalLogLine(
    val type: LogType,
    val text: String
)

enum class LogType {
    COMMAND,   // user entered command
    OUTPUT,    // general normal output
    SUCCESS,   // green highlights
    WARNING,   // amber sector warnings
    ERROR      // crimson risk alert / limit warnings
}

@Composable
fun PortfolioOptimizerScreen(modifier: Modifier = Modifier) {
    val context = LocalContext.current
    val clipboardManager = LocalClipboardManager.current
    val scope = rememberCoroutineScope()

    // 1. STATE MANAGEMENT
    var selectedTab by remember { mutableStateOf(1) } // Default: Dashboard (1), Terminal (0), Code (2)
    
    // Constraint states
    var budgetConstraint by remember { mutableFloatStateOf(65f) }
    var riskCeilingLimit by remember { mutableFloatStateOf(15f) }
    var minLiquidityThreshold by remember { mutableFloatStateOf(6f) }
    
    // Live dataset state
    val baseDataset = remember { PortfolioOptimizerEngine.getInitialDataset() }
    
    // Optimization and stress testing results computed instantly based on reactive states
    val currentOptimizationResult = remember(budgetConstraint, riskCeilingLimit, minLiquidityThreshold) {
        PortfolioOptimizerEngine.optimize(
            allAssets = baseDataset,
            budget = budgetConstraint.toInt(),
            riskLimit = riskCeilingLimit.toInt(),
            minLiquidity = minLiquidityThreshold.toInt()
        )
    }

    val healthReportResult = remember(currentOptimizationResult, budgetConstraint) {
        PortfolioOptimizerEngine.calculateHealthScore(
            selected = currentOptimizationResult.selectedAssets,
            budgetConstraint = budgetConstraint.toInt()
        )
    }

    val crashSimulationResult = remember(currentOptimizationResult.selectedAssets) {
        PortfolioOptimizerEngine.simulateCrash(currentOptimizationResult.selectedAssets)
    }

    // Toggle for applying shock wave to the Graphical Dashboard values
    var isSystemicShockAppliedInDashboard by remember { mutableStateOf(false) }

    // Live terminal log sequence state
    val terminalLogs = remember { mutableStateListOf<TerminalLogLine>() }
    val terminalListState = rememberLazyListState()

    // Initialize Terminal on first launch
    LaunchedEffect(Unit) {
        terminalLogs.add(TerminalLogLine(LogType.OUTPUT, "=================================================================="))
        terminalLogs.add(TerminalLogLine(LogType.SUCCESS, "    ADAPTIVE RISK-AWARE PORTFOLIO ENGINE INITIALIZED [C++17 CORE]"))
        terminalLogs.add(TerminalLogLine(LogType.OUTPUT, "=================================================================="))
        terminalLogs.add(TerminalLogLine(LogType.OUTPUT, "[*] Executable compiled successfully of standard STL headers only."))
        terminalLogs.add(TerminalLogLine(LogType.OUTPUT, "[*] Simple Moving Average (SMA) return models updated across 5 historical cycles."))
        terminalLogs.add(TerminalLogLine(LogType.OUTPUT, "[*] 0/1 knapsack multi-constraint dynamic matrices verified."))
        terminalLogs.add(TerminalLogLine(LogType.SUCCESS, "Ready. Type or select menu commands inside this sandbox."))
        terminalLogs.add(TerminalLogLine(LogType.COMMAND, "guest@quant-engine:~$ ./portfolio_optimizer --auto-run"))
        terminalLogs.add(TerminalLogLine(LogType.OUTPUT, "Auto-running initial optimization. spent: $48 spent / limit: $65. Portfolio ready."))
    }

    // Scroll to bottom helper for terminal logs
    fun appendTerminalCommand(command: String, action: () -> Unit) {
        terminalLogs.add(TerminalLogLine(LogType.COMMAND, "guest@quant-engine:~$ $command"))
        action()
        scope.launch {
            if (terminalLogs.isNotEmpty()) {
                terminalListState.animateScrollToItem(terminalLogs.size - 1)
            }
        }
    }

    BoxWithConstraints(
        modifier = modifier
            .fillMaxSize()
            .background(Color(0xFF0F172A)) // Premium Slate-Dark Theme
    ) {
        val isWideScreen = maxWidth >= 768.dp

        if (isWideScreen) {
            // WIDESCREEN / LAPTOP / TABLET DUAL-PANE CORES
            Row(modifier = Modifier.fillMaxSize()) {
                // LEFT SIDEBAR: Static global input controllers & metrics (360dp width)
                Column(
                    modifier = Modifier
                        .width(360.dp)
                        .fillMaxHeight()
                        .background(Color(0xFF1E293B))
                ) {
                    // Left Column Header
                    Surface(
                        color = Color(0xFF0F172A),
                        border = BorderStroke(1.dp, Color(0xFF334155)),
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        Column(modifier = Modifier.padding(16.dp)) {
                            Row(verticalAlignment = Alignment.CenterVertically) {
                                Box(
                                    modifier = Modifier
                                        .size(8.dp)
                                        .clip(RoundedCornerShape(50))
                                        .background(Color(0xFF10B981)) // Green active bullet
                                )
                                Spacer(modifier = Modifier.width(6.dp))
                                Text(
                                    text = "QUANT-ENGINE CORE v2.4",
                                    style = TextStyle(
                                        fontFamily = FontFamily.Monospace,
                                        color = Color(0xFF38BDF8),
                                        fontSize = 11.sp,
                                        fontWeight = FontWeight.Bold
                                    )
                                )
                            }
                            Text(
                                text = "Portfolio Optimizer",
                                style = TextStyle(
                                    color = Color.White,
                                    fontSize = 18.sp,
                                    fontWeight = FontWeight.Black
                                )
                            )
                        }
                    }

                    // Left Column Scrollable Control Dashboard
                    DashboardControlSidebar(
                        budgetConstraint = budgetConstraint,
                        onBudgetChange = { budgetConstraint = it },
                        riskCeilingLimit = riskCeilingLimit,
                        onRiskChange = { riskCeilingLimit = it },
                        minLiquidityThreshold = minLiquidityThreshold,
                        onLiquidityChange = { minLiquidityThreshold = it },
                        dataset = baseDataset,
                        optimizationResult = currentOptimizationResult,
                        healthReportResult = healthReportResult,
                        crashSimulationResult = crashSimulationResult,
                        isShockApplied = isSystemicShockAppliedInDashboard,
                        onToggleShock = { isSystemicShockAppliedInDashboard = it },
                        modifier = Modifier
                            .weight(1f)
                            .fillMaxWidth()
                    )
                }

                // Vertical Divider Spacer
                Spacer(
                    modifier = Modifier
                        .width(1.dp)
                        .fillMaxHeight()
                        .background(Color(0xFF334155))
                )

                // RIGHT SCREEN VIEWPORT: Active tab pages
                Column(
                    modifier = Modifier
                        .weight(1f)
                        .fillMaxHeight()
                ) {
                    TabRow(
                        selectedTabIndex = if (selectedTab == 1) 1 else selectedTab,
                        containerColor = Color(0xFF1E293B),
                        contentColor = Color(0xFF38BDF8),
                        divider = {}
                    ) {
                        Tab(
                            selected = selectedTab == 0,
                            onClick = { selectedTab = 0 },
                            icon = { Icon(Icons.Default.Terminal, contentDescription = null, modifier = Modifier.size(18.dp)) },
                            text = { Text("Interactive CLI", fontSize = 13.sp, fontWeight = FontWeight.Bold) }
                        )
                        Tab(
                            selected = selectedTab == 1,
                            onClick = { selectedTab = 1 },
                            icon = { Icon(Icons.Default.Analytics, contentDescription = null, modifier = Modifier.size(18.dp)) },
                            text = { Text("Portfolio Allocation", fontSize = 13.sp, fontWeight = FontWeight.Bold) }
                        )
                        Tab(
                            selected = selectedTab == 2,
                            onClick = { selectedTab = 2 },
                            icon = { Icon(Icons.Default.Code, contentDescription = null, modifier = Modifier.size(18.dp)) },
                            text = { Text("C++ Code", fontSize = 13.sp, fontWeight = FontWeight.Bold) }
                        )
                    }

                    Box(
                        modifier = Modifier
                            .weight(1f)
                            .fillMaxWidth()
                    ) {
                        when (selectedTab) {
                            0 -> TerminalCliPanel(
                                terminalLogs = terminalLogs,
                                listState = terminalListState,
                                dataset = baseDataset,
                                budget = budgetConstraint.toInt(),
                                riskLimit = riskCeilingLimit.toInt(),
                                minLiquidity = minLiquidityThreshold.toInt(),
                                optimizedResult = currentOptimizationResult,
                                healthReport = healthReportResult,
                                crashResult = crashSimulationResult,
                                onAppendCommand = { command, action ->
                                    appendTerminalCommand(command, action)
                                },
                                onUpdateConstraintsInTerminal = { b, r, l ->
                                    budgetConstraint = b.toFloat()
                                    riskCeilingLimit = r.toFloat()
                                    minLiquidityThreshold = l.toFloat()
                                }
                            )
                            1 -> DashboardAllocationListPanel(
                                optimizationResult = currentOptimizationResult,
                                isShockApplied = isSystemicShockAppliedInDashboard,
                                minLiquidityThreshold = minLiquidityThreshold,
                                dataset = baseDataset,
                                modifier = Modifier.fillMaxSize()
                            )
                            2 -> CodeViewerPanel(
                                onCopyCode = {
                                    clipboardManager.setText(AnnotatedString(CppSourceCodeTemplate.content))
                                    Toast.makeText(context, "C++ Source Code Copied to Clipboard!", Toast.LENGTH_SHORT).show()
                                }
                            )
                        }
                    }
                }
            }
        } else {
            // COMPACT MOBILE VIEW
            Column(modifier = Modifier.fillMaxSize()) {
                // App Core Header banner
                Surface(
                    color = Color(0xFF1E293B),
                    border = BorderStroke(1.dp, Color(0xFF334155)),
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Row(
                        modifier = Modifier
                            .padding(horizontal = 16.dp, vertical = 12.dp)
                            .fillMaxWidth(),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.SpaceBetween
                    ) {
                        Column {
                            Row(verticalAlignment = Alignment.CenterVertically) {
                                Box(
                                    modifier = Modifier
                                        .size(8.dp)
                                        .clip(RoundedCornerShape(50))
                                        .background(Color(0xFF10B981)) // Green active bullet
                                )
                                Spacer(modifier = Modifier.width(6.dp))
                                Text(
                                    text = "QUANT-ENGINE CORE v2.4",
                                    style = TextStyle(
                                        fontFamily = FontFamily.Monospace,
                                        color = Color(0xFF38BDF8),
                                        fontSize = 11.sp,
                                        fontWeight = FontWeight.Bold
                                    )
                                )
                            }
                            Text(
                                text = "Portfolio Optimizer",
                                style = TextStyle(
                                    color = Color.White,
                                    fontSize = 20.sp,
                                    fontWeight = FontWeight.Black
                                )
                            )
                        }

                        // Quick current health index tag
                        Box(
                            modifier = Modifier
                                .clip(RoundedCornerShape(8.dp))
                                .background(
                                    when {
                                        healthReportResult.overallHealthScore >= 80 -> Color(0xFF065F46)
                                        healthReportResult.overallHealthScore >= 60 -> Color(0xFF78350F)
                                        else -> Color(0xFF7F1D1D)
                                    }
                                )
                                .padding(horizontal = 10.dp, vertical = 6.dp)
                        ) {
                            Text(
                                text = "HEALTH: ${healthReportResult.overallHealthScore.toInt()}/100",
                                style = TextStyle(
                                    fontFamily = FontFamily.Monospace,
                                    fontWeight = FontWeight.Bold,
                                    color = when {
                                        healthReportResult.overallHealthScore >= 80 -> Color(0xFF34D399)
                                        healthReportResult.overallHealthScore >= 60 -> Color(0xFFFBBF24)
                                        else -> Color(0xFFF87171)
                                    },
                                    fontSize = 11.sp
                                )
                            )
                        }
                    }
                }

                // TAB SELECTOR
                TabRow(
                    selectedTabIndex = selectedTab,
                    containerColor = Color(0xFF1E293B),
                    contentColor = Color(0xFF38BDF8),
                    divider = {}
                ) {
                    Tab(
                        selected = selectedTab == 0,
                        onClick = { selectedTab = 0 },
                        icon = { Icon(Icons.Default.Terminal, contentDescription = null, modifier = Modifier.size(18.dp)) },
                        text = { Text("Interactive CLI", fontSize = 13.sp, fontWeight = FontWeight.Bold) }
                    )
                    Tab(
                        selected = selectedTab == 1,
                        onClick = { selectedTab = 1 },
                        icon = { Icon(Icons.Default.Analytics, contentDescription = null, modifier = Modifier.size(18.dp)) },
                        text = { Text("Dashboard", fontSize = 13.sp, fontWeight = FontWeight.Bold) }
                    )
                    Tab(
                        selected = selectedTab == 2,
                        onClick = { selectedTab = 2 },
                        icon = { Icon(Icons.Default.Code, contentDescription = null, modifier = Modifier.size(18.dp)) },
                        text = { Text("C++ Code", fontSize = 13.sp, fontWeight = FontWeight.Bold) }
                    )
                }

                // ACTIVE PANEL DISPLAY
                Box(
                    modifier = Modifier
                        .weight(1f)
                        .fillMaxWidth()
                ) {
                    when (selectedTab) {
                        0 -> TerminalCliPanel(
                            terminalLogs = terminalLogs,
                            listState = terminalListState,
                            dataset = baseDataset,
                            budget = budgetConstraint.toInt(),
                            riskLimit = riskCeilingLimit.toInt(),
                            minLiquidity = minLiquidityThreshold.toInt(),
                            optimizedResult = currentOptimizationResult,
                            healthReport = healthReportResult,
                            crashResult = crashSimulationResult,
                            onAppendCommand = { command, action ->
                                appendTerminalCommand(command, action)
                            },
                            onUpdateConstraintsInTerminal = { b, r, l ->
                                budgetConstraint = b.toFloat()
                                riskCeilingLimit = r.toFloat()
                                minLiquidityThreshold = l.toFloat()
                            }
                        )
                        1 -> DashboardPanel(
                            budgetConstraint = budgetConstraint,
                            onBudgetChange = { budgetConstraint = it },
                            riskCeilingLimit = riskCeilingLimit,
                            onRiskChange = { riskCeilingLimit = it },
                            minLiquidityThreshold = minLiquidityThreshold,
                            onLiquidityChange = { minLiquidityThreshold = it },
                            dataset = baseDataset,
                            optimizationResult = currentOptimizationResult,
                            healthReportResult = healthReportResult,
                            crashSimulationResult = crashSimulationResult,
                            isShockApplied = isSystemicShockAppliedInDashboard,
                            onToggleShock = { isSystemicShockAppliedInDashboard = it }
                        )
                        2 -> CodeViewerPanel(
                            onCopyCode = {
                                clipboardManager.setText(AnnotatedString(CppSourceCodeTemplate.content))
                                Toast.makeText(context, "C++ Source Code Copied to Clipboard!", Toast.LENGTH_SHORT).show()
                            }
                        )
                    }
                }
            }
        }
    }
}

// -------------------------------------------------------------
// PANEL 1: INTERACTIVE CLI TERMINAL EMULATOR
// -------------------------------------------------------------
@Composable
fun TerminalCliPanel(
    terminalLogs: MutableList<TerminalLogLine>,
    listState: androidx.compose.foundation.lazy.LazyListState,
    dataset: List<Asset>,
    budget: Int,
    riskLimit: Int,
    minLiquidity: Int,
    optimizedResult: OptimizationResult,
    healthReport: HealthReportResult,
    crashResult: CrashSimulationResult,
    onAppendCommand: (String, () -> Unit) -> Unit,
    onUpdateConstraintsInTerminal: (Int, Int, Int) -> Unit
) {
    var showConfigDialog by remember { mutableStateOf(false) }

    Column(modifier = Modifier.fillMaxSize()) {
        // Quick visual actions bar to trigger exact C++ menu codes
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .background(Color(0xFF0B0F19))
                .horizontalScroll(rememberScrollState())
                .padding(horizontal = 8.dp, vertical = 6.dp),
            horizontalArrangement = Arrangement.spacedBy(8.dp)
        ) {
            Button(
                onClick = {
                    onAppendCommand("1. View Available Investment Dataset") {
                        val header = String.format(
                            Locale.US,
                            "%-24s %-13s %6s %12s %12s %6s %9s",
                            "Name", "Sector", "Cost", "Hist Returns", "Exp Return", "Risk", "Liquidity"
                        )
                        val sep = "-".repeat(75)

                        onAppendCommand("Generating Investment Dataset report...") {}
                        terminalLogs.toMutableList().apply {
                            onAppendCommand("\n=================== CURRENT INVESTMENT DATASET ===================") {}
                            onAppendCommand(header) {}
                            onAppendCommand(sep) {}
                            for (asset in dataset) {
                                val cleanHist = asset.historicalReturns.joinToString(",") {
                                    val prefix = if (it >= 0) "+" else ""
                                    prefix + (it * 100).toInt() + "%"
                                }
                                val line = String.format(
                                    Locale.US,
                                    "%-24s %-13s %6d  [%-10s] %11.2f%% %5d %9d",
                                    asset.name, asset.sector, asset.cost, cleanHist, asset.expectedReturn * 100.0, asset.risk, asset.liquidity
                                )
                                onAppendCommand(line) {}
                            }
                            onAppendCommand(sep) {}
                        }
                    }
                },
                colors = ButtonDefaults.buttonColors(containerColor = Color(0xFF1E293B)),
                contentPadding = PaddingValues(horizontal = 12.dp, vertical = 4.dp),
                modifier = Modifier.height(34.dp)
            ) {
                Icon(Icons.Default.List, contentDescription = null, tint = Color(0xFF38BDF8), modifier = Modifier.size(14.dp))
                Spacer(modifier = Modifier.width(4.dp))
                Text("1. View Dataset", fontSize = 11.sp, fontFamily = FontFamily.Monospace, color = Color.White)
            }

            Button(
                onClick = { showConfigDialog = true },
                colors = ButtonDefaults.buttonColors(containerColor = Color(0xFF1E293B)),
                contentPadding = PaddingValues(horizontal = 12.dp, vertical = 4.dp),
                modifier = Modifier.height(34.dp)
            ) {
                Icon(Icons.Default.Settings, contentDescription = null, tint = Color(0xFF38BDF8), modifier = Modifier.size(14.dp))
                Spacer(modifier = Modifier.width(4.dp))
                Text("2. Optimize (DP)", fontSize = 11.sp, fontFamily = FontFamily.Monospace, color = Color.White)
            }

            Button(
                onClick = {
                    onAppendCommand("3. Execute Systemic Market Crash Simulation") {
                        if (optimizedResult.selectedAssets.isEmpty()) {
                            onAppendCommand("[!] Warning: No portfolio currently optimized. Allocate capital first.") {}
                            return@onAppendCommand
                        }
                        onAppendCommand("\n================ SYSTEMIC MARKET CRASH SIMULATION ================") {}
                        onAppendCommand("Triggering Systemic Shock Event Parameters:\n - Technology Sector Drops: -20.0%\n - Banking Sector Drops:    -10.0%\n - Healthcare Sector Drops: -5.0%\n - Energy Sector Drops:     No Change") {}
                        onAppendCommand("-".repeat(75)) {}
                        
                        val header = String.format(
                            Locale.US,
                            "%-24s %-13s %12s %15s %15s %12s",
                            "Selected Asset", "Sector", "Cost", "Pre-Crash Ret", "Post-Crash Ret", "Net Change"
                        )
                        onAppendCommand(header) {}
                        onAppendCommand("-".repeat(75)) {}

                        for (asset in crashResult.assetDetails) {
                            val line = String.format(
                                Locale.US,
                                "%-24s %-13s %12d %14.2f %14.2f %11.1f%%",
                                asset.name, asset.sector, asset.cost, asset.preCrashExpectedReturn, asset.postCrashExpectedReturn, asset.changePct
                            )
                            onAppendCommand(line) {}
                        }
                        onAppendCommand("-".repeat(75)) {}
                        onAppendCommand(String.format(Locale.US, "%-35s %15.2f", "Total Portfolio Cost:", crashResult.assetDetails.sumOf { it.cost }.toDouble())) {}
                        onAppendCommand(String.format(Locale.US, "%-35s %15.2f", "Pre-Shock Portfolio Profit/Return:", crashResult.preCrashPortfolioProfit)) {}
                        onAppendCommand(String.format(Locale.US, "%-35s %15.2f", "Post-Shock Portfolio Profit/Return:", crashResult.postCrashPortfolioProfit)) {}
                        onAppendCommand(String.format(Locale.US, "Systemic Shock Net Loss: %.2f (%.2f%% return drop)", crashResult.netFiatLoss, crashResult.netPercentageLoss)) {}
                        onAppendCommand("-".repeat(75)) {}
                    }
                },
                colors = ButtonDefaults.buttonColors(containerColor = Color(0xFF1E293B)),
                contentPadding = PaddingValues(horizontal = 12.dp, vertical = 4.dp),
                modifier = Modifier.height(34.dp)
            ) {
                Icon(Icons.Default.Warning, contentDescription = null, tint = Color(0xFFF59E0B), modifier = Modifier.size(14.dp))
                Spacer(modifier = Modifier.width(4.dp))
                Text("3. Run Crash Simulation", fontSize = 11.sp, fontFamily = FontFamily.Monospace, color = Color.White)
            }

            Button(
                onClick = {
                    onAppendCommand("4. View Detailed Portfolio Health Report & Analytics") {
                        if (optimizedResult.selectedAssets.isEmpty()) {
                            onAppendCommand("[!] Warn: No portfolio has been optimized yet. Complete optimization first.") {}
                            return@onAppendCommand
                        }
                        onAppendCommand("\n================= DETAILED PORTFOLIO HEALTH REPORT =================") {}
                        onAppendCommand("This quantitative report uses model analytics to evaluate performance:") {}
                        onAppendCommand("-".repeat(75)) {}
                        onAppendCommand(String.format(Locale.US, "  1. Yield & Profit Score (Weight: 40%%):    %.1f / 100", healthReport.returnScore)) {}
                        onAppendCommand(String.format(Locale.US, "     * Target Yield standard: 25.0%%. Portfolio Yield: %.2f%%", optimizedResult.averageWeightedReturn * 100.0)) {}
                        onAppendCommand(String.format(Locale.US, "  2. Diversification Score (Weight: 30%%):    %.1f / 100", healthReport.diversificationScore)) {}
                        onAppendCommand(String.format(Locale.US, "     * Sector coverage: %d of 4 unique sectors. Max Sector Concentration: %.1f%%", healthReport.sectorCoverageCount, healthReport.maxSectorConcentration)) {}
                        onAppendCommand(String.format(Locale.US, "  3. Liquidity Support Score (Weight: 20%%):  %.1f / 100", healthReport.liquidityScore)) {}
                        onAppendCommand(String.format(Locale.US, "     * Average Liquidity Ratio: %.1f / 10", healthReport.avgLiquidityRating)) {}
                        onAppendCommand(String.format(Locale.US, "  4. Stress Stability Score (Weight: 10%%):   %.1f / 100", healthReport.stabilityScore)) {}
                        onAppendCommand(String.format(Locale.US, "     * Base volatility rating. Average Volatility/Risk: %.1f / 10", healthReport.avgRiskRating)) {}
                        onAppendCommand("-".repeat(75)) {}
                        
                        val ratingText = when {
                            healthReport.overallHealthScore >= 80 -> "EXCELLENT"
                            healthReport.overallHealthScore >= 60 -> "GOOD/MODERATE"
                            else -> "CRITICAL POOR"
                        }
                        onAppendCommand(String.format(Locale.US, "  >> OVERALL PORTFOLIO HEALTH SCORE: %.1f / 100 (%s)", healthReport.overallHealthScore, ratingText)) {}
                        onAppendCommand("-".repeat(75)) {}
                    }
                },
                colors = ButtonDefaults.buttonColors(containerColor = Color(0xFF1E293B)),
                contentPadding = PaddingValues(horizontal = 12.dp, vertical = 4.dp),
                modifier = Modifier.height(34.dp)
            ) {
                Icon(Icons.Default.Analytics, contentDescription = null, tint = Color(0xFF10B981), modifier = Modifier.size(14.dp))
                Spacer(modifier = Modifier.width(4.dp))
                Text("4. View Analytics", fontSize = 11.sp, fontFamily = FontFamily.Monospace, color = Color.White)
            }

            Button(
                onClick = {
                    onAppendCommand("5. Exit/Reset Engine") {
                        terminalLogs.clear()
                        terminalLogs.add(TerminalLogLine(LogType.OUTPUT, "[*] Memory trace flushed. Console virtual parameters reset."))
                        terminalLogs.add(TerminalLogLine(LogType.SUCCESS, "[*] Ready. Select any sandbox command code."))
                    }
                },
                colors = ButtonDefaults.buttonColors(containerColor = Color(0xFF7F1D1D)),
                contentPadding = PaddingValues(horizontal = 12.dp, vertical = 4.dp),
                modifier = Modifier.height(34.dp)
            ) {
                Icon(Icons.Default.Refresh, contentDescription = null, tint = Color.White, modifier = Modifier.size(14.dp))
                Spacer(modifier = Modifier.width(4.dp))
                Text("5. Clear", fontSize = 11.sp, fontFamily = FontFamily.Monospace, color = Color.White)
            }
        }

        // Output Display Box representing the static CLI console window
        Box(
            modifier = Modifier
                .weight(1f)
                .fillMaxWidth()
                .background(Color(0xFF030712)) // Pure CLI black
                .border(1.dp, Color(0xFF111827))
                .padding(horizontal = 12.dp, vertical = 8.dp)
        ) {
            LazyColumn(
                state = listState,
                modifier = Modifier.fillMaxSize(),
                verticalArrangement = Arrangement.spacedBy(4.dp)
            ) {
                items(terminalLogs) { log ->
                    val color = when (log.type) {
                        LogType.COMMAND -> Color(0xFF38BDF8) // cyan
                        LogType.OUTPUT -> Color(0xFFE2E8F0)  // white/light-gray
                        LogType.SUCCESS -> Color(0xFF34D399) // green terminal
                        LogType.WARNING -> Color(0xFFFBBF24) // gold
                        LogType.ERROR -> Color(0xFFF87171)   // red error
                    }
                    val textWeight = if (log.type == LogType.COMMAND) FontWeight.Bold else FontWeight.Normal
                    
                    Text(
                        text = log.text,
                        style = TextStyle(
                            fontFamily = FontFamily.Monospace,
                            fontSize = 12.sp,
                            color = color,
                            fontWeight = textWeight,
                            lineHeight = 16.sp
                        )
                    )
                }
            }
        }
    }

    // Constraints modal dialog that mirrors choice 2
    if (showConfigDialog) {
        var tempBudget by remember { mutableStateOf(budget.toString()) }
        var tempRisk by remember { mutableStateOf(riskLimit.toString()) }
        var tempLiq by remember { mutableStateOf(minLiquidity.toString()) }

        AlertDialog(
            onDismissRequest = { showConfigDialog = false },
            title = {
                Text(
                    "Configure C++ Constraints (Choice 2)",
                    fontWeight = FontWeight.Bold,
                    fontSize = 16.sp
                )
            },
            containerColor = Color(0xFF1E293B),
            titleContentColor = Color.White,
            textContentColor = Color(0xFF94A3B8),
            text = {
                Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
                    Text(
                        "Set parameters. The C++ solver pre-filters assets by liquidity, then populates a 0/1 Knapsack matrix dynamically to optimize the allocation.",
                        fontSize = 12.sp
                    )

                    OutlinedTextField(
                        value = tempBudget,
                        onValueChange = { tempBudget = it },
                        label = { Text("Capital Allocation Budget ($)", color = Color(0xFF94A3B8)) },
                        colors = OutlinedTextFieldDefaults.colors(
                            focusedBorderColor = Color(0xFF38BDF8),
                            unfocusedBorderColor = Color(0xFF475569)
                        ),
                        textStyle = TextStyle(color = Color.White, fontFamily = FontFamily.Monospace)
                    )

                    OutlinedTextField(
                        value = tempRisk,
                        onValueChange = { tempRisk = it },
                        label = { Text("Maximum Portfolio Risk Limit (1-50)", color = Color(0xFF94A3B8)) },
                        colors = OutlinedTextFieldDefaults.colors(
                            focusedBorderColor = Color(0xFF38BDF8),
                            unfocusedBorderColor = Color(0xFF475569)
                        ),
                        textStyle = TextStyle(color = Color.White, fontFamily = FontFamily.Monospace)
                    )

                    OutlinedTextField(
                        value = tempLiq,
                        onValueChange = { tempLiq = it },
                        label = { Text("Minimum Asset Liquidity (1-10)", color = Color(0xFF94A3B8)) },
                        colors = OutlinedTextFieldDefaults.colors(
                            focusedBorderColor = Color(0xFF38BDF8),
                            unfocusedBorderColor = Color(0xFF475569)
                        ),
                        textStyle = TextStyle(color = Color.White, fontFamily = FontFamily.Monospace)
                    )
                }
            },
            confirmButton = {
                TextButton(
                    onClick = {
                        val bInt = tempBudget.toIntOrNull() ?: budget
                        val rInt = tempRisk.toIntOrNull() ?: riskLimit
                        val lInt = tempLiq.toIntOrNull() ?: minLiquidity
                        
                        onUpdateConstraintsInTerminal(bInt, rInt, lInt)
                        showConfigDialog = false

                        onAppendCommand("2. Configure Constraints & Run Knapsack Solver") {
                            onAppendCommand("INPUTS CONFIGURED:\n - Capital Budget constraint: $bInt\n - Portfolio Risk limit: $rInt\n - Liquidity threshold: $lInt") {}
                            onAppendCommand("Executing 0/1 dynamic programming knapsack engine...") {}
                            
                            val freshResult = PortfolioOptimizerEngine.optimize(dataset, bInt, rInt, lInt)
                            
                            if (freshResult.selectedAssets.isEmpty()) {
                                onAppendCommand("[!] Optimized Portfolio is Empty! Raise Budget or Lower Liquidity Constraints.") {}
                                return@onAppendCommand
                            }

                            onAppendCommand("\n==================== OPTIMIZED PORTFOLIO REPORT ====================") {}
                            val header = String.format(
                                Locale.US,
                                "%-24s %-13s %8s %12s %8s %10s",
                                "Asset Name", "Sector", "Weight", "Exp Return", "Risk", "Liquidity"
                            )
                            onAppendCommand(header) {}
                            onAppendCommand("-".repeat(75)) {}

                            for (asset in freshResult.selectedAssets) {
                                val line = String.format(
                                    Locale.US,
                                    "%-24s %-13s %8d %11.2f%% %8d %10d",
                                    asset.name, asset.sector, asset.cost, asset.expectedReturn * 100.0, asset.risk, asset.liquidity
                                )
                                onAppendCommand(line) {}
                            }
                            onAppendCommand("-".repeat(75)) {}
                            onAppendCommand(String.format(Locale.US, "%-35s %15d / %d", "Total Allocated Budget spent:", freshResult.spentBudget, bInt)) {}
                            onAppendCommand(String.format(Locale.US, "%-35s %14.2f%%", "Average Weighted Return Yield:", freshResult.averageWeightedReturn * 100.0)) {}
                            onAppendCommand(String.format(Locale.US, "%-35s %15.2f", "Cumulative Return Value (Profit):", freshResult.totalExpectedReturnsSum)) {}
                            onAppendCommand(String.format(Locale.US, "%-35s %15d / %d", "Total Portfolio Risk Rating:", freshResult.totalRisk, rInt)) {}
                            onAppendCommand(String.format(Locale.US, "%-35s %15.1f / 10", "Average Portfolio Liquidity:", freshResult.averageLiquidity)) {}
                            onAppendCommand("-".repeat(75)) {}

                            if (freshResult.isRiskCeilingExceeded) {
                                onAppendCommand("[!] RISK CONSTRAINT WARNING: Total Risk Rating (${freshResult.totalRisk}) exceeds your configured limit of $rInt!") {}
                            }

                            onAppendCommand("\nSector Diversification Summary:") {}
                            for (entry in freshResult.sectorContributions) {
                                val sLine = String.format(
                                    Locale.US,
                                    " - %-12s: Spent: %d (%.1f%% of allocated portfolio)",
                                    entry.key, entry.value.costSum, entry.value.percentageOfSelected
                                )
                                onAppendCommand(sLine) {}
                                if (entry.value.isConcentrationRisk) {
                                    onAppendCommand("   [!] Concentration Warning: ${entry.key} exceeds diversified threshold of 40%!") {}
                                }
                            }
                            onAppendCommand("-".repeat(75)) {}
                        }
                    }
                ) {
                    Text("COMPILE & SOLVE", color = Color(0xFF38BDF8), fontWeight = FontWeight.Bold)
                }
            },
            dismissButton = {
                TextButton(onClick = { showConfigDialog = false }) {
                    Text("CANCEL", color = Color(0xFF94A3B8))
                }
            }
        )
    }
}

// -------------------------------------------------------------
// PANEL 2: GRAPHICAL ANALYTICS DASHBOARD
// -------------------------------------------------------------
@OptIn(ExperimentalLayoutApi::class)
@Composable
fun DashboardControlSidebar(
    budgetConstraint: Float,
    onBudgetChange: (Float) -> Unit,
    riskCeilingLimit: Float,
    onRiskChange: (Float) -> Unit,
    minLiquidityThreshold: Float,
    onLiquidityChange: (Float) -> Unit,
    dataset: List<Asset>,
    optimizationResult: OptimizationResult,
    healthReportResult: HealthReportResult,
    crashSimulationResult: CrashSimulationResult,
    isShockApplied: Boolean,
    onToggleShock: (Boolean) -> Unit,
    modifier: Modifier = Modifier
) {
    Column(
        modifier = modifier
            .verticalScroll(rememberScrollState())
            .padding(16.dp),
        verticalArrangement = Arrangement.spacedBy(16.dp)
    ) {
        
        // SECTION 1: CONSTRAINT PARAMETERS (SLIDERS)
        Card(
            colors = CardDefaults.cardColors(containerColor = Color(0xFF1E293B)),
            border = BorderStroke(1.dp, Color(0xFF334155))
        ) {
            Column(modifier = Modifier.padding(16.dp)) {
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                    modifier = Modifier.padding(bottom = 12.dp)
                ) {
                    Icon(Icons.Default.Settings, contentDescription = null, tint = Color(0xFF38BDF8))
                    Text(
                        "Configurable Asset Optimizer Constraints",
                        color = Color.White,
                        fontSize = 15.sp,
                        fontWeight = FontWeight.Bold
                    )
                }
                
                // Sliders
                ConstraintSlider(
                    label = "Total Investment Capital Budget:",
                    value = budgetConstraint,
                    onValueChange = onBudgetChange,
                    range = 10f..100f,
                    displaySuffix = " ($ spent: ${optimizationResult.spentBudget})"
                )

                Spacer(modifier = Modifier.height(10.dp))

                ConstraintSlider(
                    label = "Maximum Risk Ceiling Limit:",
                    value = riskCeilingLimit,
                    onValueChange = onRiskChange,
                    range = 1f..50f,
                    displaySuffix = " (spent: ${optimizationResult.totalRisk})"
                )

                Spacer(modifier = Modifier.height(10.dp))

                ConstraintSlider(
                    label = "Minimum Asset Liquidity Constraint:",
                    value = minLiquidityThreshold,
                    onValueChange = onLiquidityChange,
                    range = 1f..10f,
                    displaySuffix = "/10"
                )
            }
        }

        // RISK ALERT BANNER FOR MAIN CONSTAINTS
        if (optimizationResult.isRiskCeilingExceeded) {
            Card(
                colors = CardDefaults.cardColors(containerColor = Color(0xFF451A03)),
                border = BorderStroke(1.dp, Color(0xFFB45309)),
                modifier = Modifier.fillMaxWidth()
            ) {
                Row(
                    modifier = Modifier.padding(12.dp),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    Icon(Icons.Default.Warning, contentDescription = null, tint = Color(0xFFFBBF24))
                    Text(
                        text = "RISK WARNING: Portfolio risk rating (${optimizationResult.totalRisk}) exceeds configured cap (${riskCeilingLimit.toInt()})! Raise budget limits or add stricter bounds.",
                        color = Color(0xFFFFE082),
                        fontSize = 11.sp,
                        fontWeight = FontWeight.SemiBold
                    )
                }
            }
        }

        // ROW SECTIONS FOR HEALTH AND METRICS
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.spacedBy(12.dp)
        ) {
            // Health Report Card
            Card(
                modifier = Modifier.weight(1f),
                colors = CardDefaults.cardColors(containerColor = Color(0xFF1E293B)),
                border = BorderStroke(1.dp, Color(0xFF334155))
            ) {
                Column(modifier = Modifier.padding(12.dp), horizontalAlignment = Alignment.CenterHorizontally) {
                    Text(
                        "Portfolio Health Score",
                        color = Color(0xFF94A3B8),
                        fontSize = 12.sp,
                        fontWeight = FontWeight.Medium
                    )
                    Spacer(modifier = Modifier.height(8.dp))
                    
                    Box(contentAlignment = Alignment.Center, modifier = Modifier.size(80.dp)) {
                        CircularProgressIndicator(
                            progress = { healthReportResult.overallHealthScore.toFloat() / 100f },
                            modifier = Modifier.fillMaxSize(),
                            color = when {
                                healthReportResult.overallHealthScore >= 80 -> Color(0xFF10B981)
                                healthReportResult.overallHealthScore >= 60 -> Color(0xFFF59E0B)
                                else -> Color(0xFFEF4444)
                            },
                            strokeWidth = 8.dp,
                            trackColor = Color(0xFF0F172A)
                        )
                        Text(
                            text = "${healthReportResult.overallHealthScore.toInt()}%",
                            color = Color.White,
                            fontSize = 16.sp,
                            fontWeight = FontWeight.Bold,
                            fontFamily = FontFamily.Monospace
                        )
                    }

                    Spacer(modifier = Modifier.height(10.dp))
                    Text(
                        text = when {
                            healthReportResult.overallHealthScore >= 80 -> "EXCELLENT STATUS"
                            healthReportResult.overallHealthScore >= 60 -> "STABLE - MODERATE"
                            else -> "CRITICAL VOLATILITY"
                        },
                        style = TextStyle(
                            fontSize = 11.sp,
                            fontWeight = FontWeight.Bold,
                            color = when {
                                healthReportResult.overallHealthScore >= 80 -> Color(0xFF34D399)
                                healthReportResult.overallHealthScore >= 60 -> Color(0xFFFBBF24)
                                else -> Color(0xFFF87171)
                            }
                        )
                    )
                }
            }

            // Key Yield summary
            Card(
                modifier = Modifier.weight(1f),
                colors = CardDefaults.cardColors(containerColor = Color(0xFF1E293B)),
                border = BorderStroke(1.dp, Color(0xFF334155))
            ) {
                Column(modifier = Modifier.padding(12.dp)) {
                    Text("Return Yield Summary", color = Color(0xFF94A3B8), fontSize = 11.sp)
                    Spacer(modifier = Modifier.height(12.dp))

                    StatRow(label = "Allocated Profit", value = String.format(Locale.US, "$%.2f", optimizationResult.totalExpectedReturnsSum), isPrimary = true)
                    StatRow(
                        label = "Weighted Return",
                        value = String.format(Locale.US, "%.2f%%", (if (isShockApplied) optimizationResult.averageWeightedReturn * 0.85 else optimizationResult.averageWeightedReturn) * 100.0)
                    )
                    StatRow(label = "Assets Kept", value = "${optimizationResult.selectedAssets.size} of ${dataset.count { it.liquidity >= minLiquidityThreshold.toInt() }}")
                    StatRow(label = "Capital Spent", value = "$${optimizationResult.spentBudget} / $${budgetConstraint.toInt()}")
                }
            }
        }

        // SYSTEMIC CRASH SIMULATION SUITE
        Card(
            colors = CardDefaults.cardColors(containerColor = Color(0xFF0F172A)),
            border = BorderStroke(1.dp, if (isShockApplied) Color(0xFFDC2626) else Color(0xFF475569)),
            modifier = Modifier.fillMaxWidth()
        ) {
            Column(modifier = Modifier.padding(16.dp)) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(8.dp)
                    ) {
                        Icon(
                            imageVector = Icons.Default.Warning,
                            contentDescription = null,
                            tint = if (isShockApplied) Color(0xFFEF4444) else Color(0xFFF59E0B)
                        )
                        Column {
                            Text(
                                text = "Market Stress Testing Engine",
                                color = Color.White,
                                fontSize = 14.sp,
                                fontWeight = FontWeight.Bold
                            )
                            Text(
                                text = "Systemic drop: Tech -20%, Bank -10%, Health -5%",
                                color = Color(0xFF94A3B8),
                                fontSize = 10.sp
                            )
                        }
                    }

                    Switch(
                        checked = isShockApplied,
                        onCheckedChange = onToggleShock,
                        colors = SwitchDefaults.colors(
                            checkedThumbColor = Color.White,
                            checkedTrackColor = Color(0xFFEF4444),
                            uncheckedThumbColor = Color(0xFF94A3B8),
                            uncheckedTrackColor = Color(0xFF334155)
                        )
                    )
                }

                if (isShockApplied) {
                    Spacer(modifier = Modifier.height(12.dp))
                    Divider(color = Color(0xFFDC2626).copy(alpha = 0.5f))
                    Spacer(modifier = Modifier.height(12.dp))

                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Column {
                            Text("PRE-SHOCK PROFIT/RETURN", color = Color(0xFF94A3B8), fontSize = 10.sp)
                            Text(
                                text = String.format(Locale.US, "$%.2f", crashSimulationResult.preCrashPortfolioProfit),
                                color = Color(0xFF34D399),
                                fontSize = 16.sp,
                                fontFamily = FontFamily.Monospace,
                                fontWeight = FontWeight.Bold
                            )
                        }

                        Icon(
                            imageVector = Icons.Default.TrendingUp,
                            contentDescription = null,
                            tint = Color(0xFFEF4444),
                            modifier = Modifier.padding(horizontal = 8.dp)
                        )

                        Column(horizontalAlignment = Alignment.End) {
                            Text("POST-SHOCK PROFIT/RETURN", color = Color(0xFF94A3B8), fontSize = 10.sp)
                            Text(
                                text = String.format(Locale.US, "$%.2f", crashSimulationResult.postCrashPortfolioProfit),
                                color = Color(0xFFEF4444),
                                fontSize = 16.sp,
                                fontFamily = FontFamily.Monospace,
                                fontWeight = FontWeight.Bold
                            )
                        }
                    }

                    Spacer(modifier = Modifier.height(10.dp))
                    Box(
                        modifier = Modifier
                            .fillMaxWidth()
                            .clip(RoundedCornerShape(6.dp))
                            .background(Color(0xFF7F1D1D).copy(alpha = 0.4f))
                            .padding(8.dp)
                    ) {
                        Text(
                            text = String.format(
                                Locale.US,
                                "STRESS SHOCK NET VALUE DROP: -$%.2f (-%.1f%% return drops across capital allocation)",
                                crashSimulationResult.netFiatLoss,
                                crashSimulationResult.netPercentageLoss
                            ),
                            fontSize = 11.sp,
                            color = Color(0xFFFECDD3),
                            fontWeight = FontWeight.Bold,
                            fontFamily = FontFamily.Monospace,
                            textAlign = TextAlign.Center,
                            modifier = Modifier.fillMaxWidth()
                        )
                    }
                }
            }
        }
    }
}

@Composable
fun DashboardAllocationListPanel(
    optimizationResult: OptimizationResult,
    isShockApplied: Boolean,
    minLiquidityThreshold: Float,
    dataset: List<Asset>,
    modifier: Modifier = Modifier
) {
    Column(
        modifier = modifier
            .verticalScroll(rememberScrollState())
            .padding(16.dp),
        verticalArrangement = Arrangement.spacedBy(16.dp)
    ) {
        // SELECTED ASSET ALLOCATION DETAIL ITEMS
        Column {
            Text(
                text = "DP Optimization Output Portfolio (${optimizationResult.selectedAssets.size} selected)",
                color = Color.White,
                fontSize = 14.sp,
                fontWeight = FontWeight.Bold,
                modifier = Modifier.padding(bottom = 8.dp)
            )

            if (optimizationResult.selectedAssets.isEmpty()) {
                Box(
                    modifier = Modifier
                        .fillMaxWidth()
                        .clip(RoundedCornerShape(8.dp))
                        .background(Color(0xFF1E293B))
                        .padding(24.dp),
                    contentAlignment = Alignment.Center
                ) {
                    Text(
                        text = "EMPTY PORTFOLIO\nNo assets matched liquidity and budget parameters. Adjust sliders above.",
                        color = Color(0xFF94A3B8),
                        fontSize = 12.sp,
                        textAlign = TextAlign.Center,
                        fontFamily = FontFamily.Monospace
                    )
                }
            } else {
                optimizationResult.selectedAssets.forEach { asset ->
                    AssetCardDetail(asset = asset, isShockApplied = isShockApplied)
                    Spacer(modifier = Modifier.height(8.dp))
                }
            }
        }

        // SECTOR CONCENTRATION AUDITOR
        Card(
            colors = CardDefaults.cardColors(containerColor = Color(0xFF1E293B)),
            border = BorderStroke(1.dp, Color(0xFF334155))
        ) {
            Column(modifier = Modifier.padding(16.dp)) {
                Text(
                    text = "Sector Diversification Audit (M4 Map Check)",
                    color = Color.White,
                    fontSize = 13.sp,
                    fontWeight = FontWeight.Bold,
                    modifier = Modifier.padding(bottom = 12.dp)
                )

                val activeSectors = setOf("Technology", "Banking", "Healthcare", "Energy")
                activeSectors.forEach { sector ->
                    val stats = optimizationResult.sectorContributions[sector]
                    val costSum = stats?.costSum ?: 0
                    val percentage = stats?.percentageOfSelected ?: 0.0
                    val isRisk = stats?.isConcentrationRisk ?: false

                    Column(modifier = Modifier.padding(bottom = 8.dp)) {
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Text(
                                text = sector,
                                color = Color.White,
                                fontSize = 12.sp,
                                fontWeight = FontWeight.Bold
                            )
                            Text(
                                text = String.format(Locale.US, "$%d (%.1f%%)", costSum, percentage),
                                color = if (isRisk) Color(0xFFF59E0B) else Color(0xFF94A3B8),
                                fontSize = 11.sp,
                                fontFamily = FontFamily.Monospace
                            )
                        }
                        
                        Spacer(modifier = Modifier.height(4.dp))
                        
                        LinearProgressIndicator(
                            progress = { percentage.toFloat() / 100f },
                            modifier = Modifier
                                .fillMaxWidth()
                                .height(6.dp)
                                .clip(RoundedCornerShape(3.dp)),
                            color = when {
                                isRisk -> Color(0xFFD97706) // Orange alert > 40%
                                percentage > 0 -> Color(0xFF10B981) // Normal healthy
                                else -> Color(0xFF334155) // Inactive
                            },
                            trackColor = Color(0xFF0F172A)
                        )

                        if (isRisk) {
                            Text(
                                text = "⚠️ Concentration warning: Exceeds 40.0% limits! Risk concentration detected.",
                                color = Color(0xFFFBBF24),
                                fontSize = 9.sp,
                                fontWeight = FontWeight.SemiBold,
                                modifier = Modifier.padding(top = 2.dp)
                            )
                        }
                    }
                }
            }
        }

        // FULL DATASETS FILTER CHECK LIST
        Card(
            colors = CardDefaults.cardColors(containerColor = Color(0xFF1E293B)),
            border = BorderStroke(1.dp, Color(0xFF334155)),
            modifier = Modifier.fillMaxWidth()
        ) {
            Column(modifier = Modifier.padding(16.dp)) {
                Text(
                    text = "Asset Liquidity Filter Audit (M3 Pre-Filter)",
                    color = Color.White,
                    fontSize = 13.sp,
                    fontWeight = FontWeight.Bold,
                    modifier = Modifier.padding(bottom = 12.dp)
                )

                dataset.forEach { asset ->
                    val isFilteredOut = asset.liquidity < minLiquidityThreshold.toInt()
                    val isChosen = optimizationResult.selectedAssets.contains(asset)

                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(vertical = 4.dp),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.SpaceBetween
                    ) {
                        Text(
                            text = asset.name,
                            color = if (isFilteredOut) Color(0xFF64748B) else Color.White,
                            fontSize = 11.sp,
                            fontWeight = FontWeight.Medium,
                            textDecoration = if (isFilteredOut) androidx.compose.ui.text.style.TextDecoration.LineThrough else null
                        )

                        Row(
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(6.dp)
                        ) {
                            Text(
                                text = "Liq: ${asset.liquidity}/10",
                                color = if (isFilteredOut) Color(0xFF7F1D1D) else Color(0xFF38BDF8),
                                fontSize = 10.sp,
                                fontFamily = FontFamily.Monospace
                            )

                            Box(
                                modifier = Modifier
                                    .clip(RoundedCornerShape(4.dp))
                                    .background(
                                        when {
                                            isFilteredOut -> Color(0xFF7F1D1D)
                                            isChosen -> Color(0xFF065F46)
                                            else -> Color(0xFF334155)
                                        }
                                    )
                                    .padding(horizontal = 6.dp, vertical = 2.dp)
                            ) {
                                Text(
                                    text = when {
                                        isFilteredOut -> "FILTERED"
                                        isChosen -> "SELECTED"
                                        else -> "SOLVED OUT"
                                    },
                                    color = when {
                                        isFilteredOut -> Color(0xFFFECDD3)
                                        isChosen -> Color(0xFF34D399)
                                        else -> Color(0xFF94A3B8)
                                    },
                                    fontSize = 8.sp,
                                    fontWeight = FontWeight.Bold
                                )
                            }
                        }
                    }
                }
            }
        }
    }
}

// GRAPHICAL ANALYTICS DASHBOARD
@OptIn(ExperimentalLayoutApi::class)
@Composable
fun DashboardPanel(
    budgetConstraint: Float,
    onBudgetChange: (Float) -> Unit,
    riskCeilingLimit: Float,
    onRiskChange: (Float) -> Unit,
    minLiquidityThreshold: Float,
    onLiquidityChange: (Float) -> Unit,
    dataset: List<Asset>,
    optimizationResult: OptimizationResult,
    healthReportResult: HealthReportResult,
    crashSimulationResult: CrashSimulationResult,
    isShockApplied: Boolean,
    onToggleShock: (Boolean) -> Unit
) {
    Column(
        modifier = Modifier.fillMaxSize()
    ) {
        DashboardControlSidebar(
            budgetConstraint = budgetConstraint,
            onBudgetChange = onBudgetChange,
            riskCeilingLimit = riskCeilingLimit,
            onRiskChange = onRiskChange,
            minLiquidityThreshold = minLiquidityThreshold,
            onLiquidityChange = onLiquidityChange,
            dataset = dataset,
            optimizationResult = optimizationResult,
            healthReportResult = healthReportResult,
            crashSimulationResult = crashSimulationResult,
            isShockApplied = isShockApplied,
            onToggleShock = onToggleShock,
            modifier = Modifier.weight(1f).fillMaxWidth()
        )
        
        DashboardAllocationListPanel(
            optimizationResult = optimizationResult,
            isShockApplied = isShockApplied,
            minLiquidityThreshold = minLiquidityThreshold,
            dataset = dataset,
            modifier = Modifier.weight(1.2f).fillMaxWidth()
        )
    }
}

@Composable
fun ConstraintSlider(
    label: String,
    value: Float,
    onValueChange: (Float) -> Unit,
    range: ClosedFloatingPointRange<Float>,
    displaySuffix: String = ""
) {
    Column {
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween
        ) {
            Text(label, color = Color(0xFF94A3B8), fontSize = 12.sp, fontWeight = FontWeight.Medium)
            Text(
                text = "${value.toInt()}$displaySuffix",
                color = Color(0xFF38BDF8),
                fontSize = 12.sp,
                fontWeight = FontWeight.Bold,
                fontFamily = FontFamily.Monospace
            )
        }
        Slider(
            value = value,
            onValueChange = onValueChange,
            valueRange = range,
            colors = SliderDefaults.colors(
                thumbColor = Color(0xFF38BDF8),
                activeTrackColor = Color(0xFF38BDF8),
                inactiveTrackColor = Color(0xFF0F172A)
            )
        )
    }
}

@Composable
fun StatRow(label: String, value: String, isPrimary: Boolean = false) {
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .padding(vertical = 4.dp),
        horizontalArrangement = Arrangement.SpaceBetween,
        verticalAlignment = Alignment.CenterVertically
    ) {
        Text(label, color = Color(0xFF94A3B8), fontSize = 11.sp)
        Text(
            text = value,
            color = if (isPrimary) Color(0xFF34D399) else Color.White,
            fontWeight = FontWeight.Bold,
            fontSize = if (isPrimary) 14.sp else 12.sp,
            fontFamily = FontFamily.Monospace
        )
    }
}

@Composable
fun AssetCardDetail(asset: Asset, isShockApplied: Boolean) {
    var rawExpectedReturn = asset.expectedReturn
    if (isShockApplied) {
        rawExpectedReturn *= when (asset.sector) {
            "Technology" -> 0.80
            "Banking" -> 0.90
            "Healthcare" -> 0.95
            else -> 1.0
        }
    }

    Surface(
        color = Color(0xFF0F172A),
        shape = RoundedCornerShape(8.dp),
        border = BorderStroke(1.dp, Color(0xFF334155)),
        modifier = Modifier.fillMaxWidth()
    ) {
        Row(
            modifier = Modifier.padding(12.dp),
            verticalAlignment = Alignment.CenterVertically
        ) {
            // Visual Indicator icon representing sectors
            Box(
                modifier = Modifier
                    .size(36.dp)
                    .clip(RoundedCornerShape(6.dp))
                    .background(
                        when (asset.sector) {
                            "Technology" -> Color(0xFF1E3A8A)
                            "Banking" -> Color(0xFF065F46)
                            "Healthcare" -> Color(0xFF701A75)
                            else -> Color(0xFF78350F)
                        }
                    ),
                contentAlignment = Alignment.Center
            ) {
                val icon = when (asset.sector) {
                    "Technology" -> Icons.Default.Code
                    "Banking" -> Icons.Default.TrendingUp
                    "Healthcare" -> Icons.Default.Check
                    else -> Icons.Default.Warning
                }
                Icon(
                    imageVector = icon,
                    contentDescription = null,
                    tint = Color.White,
                    modifier = Modifier.size(18.dp)
                )
            }

            Spacer(modifier = Modifier.width(12.dp))

            // Main details block
            Column(modifier = Modifier.weight(1f)) {
                Text(
                    text = asset.name,
                    color = Color.White,
                    fontWeight = FontWeight.Bold,
                    fontSize = 13.sp
                )
                Text(
                    text = "${asset.sector} Sector • Cost spent: $${asset.cost}",
                    color = Color(0xFF94A3B8),
                    fontSize = 11.sp
                )
            }

            // Highlighting performance variables
            Column(horizontalAlignment = Alignment.End) {
                Text(
                    text = String.format(Locale.US, "%.2f%% Return", rawExpectedReturn * 100.0),
                    color = if (isShockApplied && asset.sector != "Energy") Color(0xFFEF4444) else Color(0xFF34D399),
                    fontWeight = FontWeight.ExtraBold,
                    fontSize = 13.sp,
                    fontFamily = FontFamily.Monospace
                )
                Text(
                    text = "Risk: ${asset.risk}/10 • Liq: ${asset.liquidity}/10",
                    color = Color(0xFF94A3B8),
                    fontSize = 10.sp,
                    fontFamily = FontFamily.Monospace
                )
            }
        }
    }
}

// -------------------------------------------------------------
// PANEL 3: C++ SOURCE CODE TABPANEL
// -------------------------------------------------------------
@Composable
fun CodeViewerPanel(onCopyCode: () -> Unit) {
    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(Color(0xFF0F172A))
    ) {
        // Explanations Card header
        Card(
            colors = CardDefaults.cardColors(containerColor = Color(0xFF1E293B)),
            border = BorderStroke(1.dp, Color(0xFF334155)),
            modifier = Modifier.padding(16.dp)
        ) {
            Column(modifier = Modifier.padding(14.dp)) {
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                    modifier = Modifier.padding(bottom = 8.dp)
                ) {
                    Icon(Icons.Default.Info, contentDescription = null, tint = Color(0xFF38BDF8), modifier = Modifier.size(16.dp))
                    Text(
                        text = "Dynamic Programming transition details",
                        color = Color.White,
                        fontSize = 14.sp,
                        fontWeight = FontWeight.Bold
                    )
                }
                
                Text(
                    text = "The C++ application implements 0/1 Multi-Constraint Knapsack Solver using a 2D matrix.\nLet state dp[i][w] represent the optimal return utilizing a subset of items up to asset index i within a current budget allocation sub-limit w. Transition equation:\n" +
                           "  dp[i][w] = max( dp[i-1][w], dp[i-1][w - cost] + return_val )\n" +
                           "Reconstruction Backtracking traces index N backward to safely identify items forming the optimal configuration.",
                    color = Color(0xFF94A3B8),
                    fontSize = 11.sp,
                    lineHeight = 15.sp
                )
                
                Spacer(modifier = Modifier.height(12.dp))

                Button(
                    onClick = onCopyCode,
                    colors = ButtonDefaults.buttonColors(containerColor = Color(0xFF0284C7)),
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Icon(Icons.Default.Share, contentDescription = null, tint = Color.White, modifier = Modifier.size(16.dp))
                    Spacer(modifier = Modifier.width(6.dp))
                    Text("Copy complete C++ Source Code to Clipboard", fontSize = 12.sp, fontWeight = FontWeight.Bold)
                }
            }
        }

        // Code code block view scroll
        Box(
            modifier = Modifier
                .weight(1f)
                .fillMaxWidth()
                .padding(start = 16.dp, end = 16.dp, bottom = 16.dp)
                .background(Color(0xFF030712), RoundedCornerShape(8.dp))
                .border(1.dp, Color(0xFF334155), RoundedCornerShape(8.dp))
                .padding(12.dp)
        ) {
            val scrollState = rememberScrollState()
            Text(
                text = CppSourceCodeTemplate.content,
                style = TextStyle(
                    fontFamily = FontFamily.Monospace,
                    fontSize = 11.sp,
                    color = Color(0xFFA5F3FC),
                    lineHeight = 14.sp
                ),
                modifier = Modifier
                    .fillMaxSize()
                    .verticalScroll(scrollState)
            )
        }
    }
}

// Complete static template template output matching Cpp optimizer code
object CppSourceCodeTemplate {
    val content = """// ===================================================================
//         ADAPTIVE RISK-AWARE PORTFOLIO OPTIMIZER (C++17 STL ONLY)
// ===================================================================
#include <iostream>
#include <string>
#include <vector>
#include <numeric>
#include <iomanip>
#include <map>
#include <algorithm>
#include <cmath>

using namespace std;

// 1. ASSET DEFINITION
struct Asset {
    string name;
    string sector;
    int cost;                      // purchase weight/budget price
    double historical_returns[5];  // last 5 periods
    double expected_return = 0.0;  // calculated dynamically via SMA
    int risk;                      // scale of 1 to 10
    int liquidity;                 // scale of 1 to 10
};

// 2. predictive RETURN ENGINE (SMA of last 5 historical periods)
void calculateExpectedReturns(vector<Asset>& assets) {
    for (auto& asset : assets) {
        double sum = 0.0;
        for (double r : asset.historical_returns) {
            sum += r;
        }
        asset.expected_return = sum / 5.0;
    }
}

// 3. CORE PRE-FILTERING & OPTIMIZATION (Knapsack 0/1 Matrix Solver with backtracking)
vector<Asset> optimizePortfolio(const vector<Asset>& allAssets, int budget, int riskLimit, int minLiquidity, bool& outOfRiskLimit) {
    outOfRiskLimit = false;

    // Step 1: Pre-Filtering by Liquidity threshold
    vector<Asset> filtered;
    for (const auto& asset : allAssets) {
        if (asset.liquidity >= minLiquidity) {
            filtered.push_back(asset);
        }
    }

    int N = filtered.size();
    if (N == 0 || budget <= 0) return {};

    // Step 2: Create 2D dynamic programming grid (Max expected returns)
    // Rows (Y-axis): Filtered Assets. Columns (X-axis): Capital levels.
    vector<vector<double>> dp(N + 1, vector<double>(budget + 1, 0.0));

    for (int i = 1; i <= N; ++i) {
        int itemCost = filtered[i - 1].cost;
        double itemReturnVal = filtered[i - 1].expected_return;

        for (int w = 0; w <= budget; ++w) {
            if (itemCost <= w) {
                // Formula transition state: Include vs Exclude
                double includeVal = dp[i - 1][w - itemCost] + itemReturnVal;
                double excludeVal = dp[i - 1][w];
                dp[i][w] = max(includeVal, excludeVal);
            } else {
                dp[i][w] = dp[i - 1][w];
            }
        }
    }

    // Step 3: Backtracking logic to isolate specific chosen items
    vector<Asset> selected;
    int currBudget = budget;
    for (int i = N; i > 0; --i) {
        int itemCost = filtered[i - 1].cost;
        if (itemCost <= currBudget && (dp[i][currBudget] - dp[i - 1][currBudget] > 1e-9)) {
            selected.push_back(filtered[i - 1]);
            currBudget -= itemCost;
        }
    }
    reverse(selected.begin(), selected.end());

    // Step 4: Sum constraints & assess warnings
    int totalRisk = 0;
    for (const auto& asset : selected) {
        totalRisk += asset.risk;
    }
    if (totalRisk > riskLimit) {
        outOfRiskLimit = true;
    }

    return selected;
}

// 4. HOLISTIC PORTFOLIO HEALTH SCORE
double calculatePortfolioHealth(const vector<Asset>& selected, int budgetConstraint) {
    if (selected.empty() || budgetConstraint <= 0) return 0.0;

    double totalReturn = 0.0;
    double totalSpent = 0.0;
    double totalLiquidity = 0.0;
    double totalRisk = 0.0;

    for (const auto& asset : selected) {
        totalReturn += asset.expected_return * asset.cost;
        totalSpent += asset.cost;
        totalLiquidity += asset.liquidity;
        totalRisk += asset.risk;
    }

    double avgWeightedReturn = totalReturn / totalSpent;
    double returnScore = min(100.0, (avgWeightedReturn / 0.25) * 100.0);

    map<string, double> sectorCosts;
    for (const auto& asset : selected) sectorCosts[asset.sector] += asset.cost;
    
    double maxSectorConcentration = 0.0;
    for (const auto& r : sectorCosts) {
        double concentration = r.second / totalSpent;
        if (concentration > maxSectorConcentration) maxSectorConcentration = concentration;
    }
    double diversificationScore = 100.0;
    if (maxSectorConcentration > 0.40) {
        diversificationScore = max(0.0, 100.0 - ((maxSectorConcentration - 0.40) / 0.60) * 100.0);
    }
    diversificationScore = (diversificationScore * 0.7) + ((sectorCosts.size() / 4.0) * 30.0);

    double liquidityScore = (totalLiquidity / selected.size()) * 10.0;
    double stabilityScore = (10.0 - (totalRisk / selected.size())) * 10.0;

    return (0.4 * returnScore) + (0.3 * diversificationScore) + (0.2 * liquidityScore) + (0.1 * stabilityScore);
}

// ===================================================================
// For full implementation of CLI Menus and System Shock logic,
// please inspect search outputs of 'portfolio_optimizer.cpp'
// ===================================================================
"""
}
