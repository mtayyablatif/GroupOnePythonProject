import { STATEMENT_GROUPS } from "./constants.js";

export function createEmptyFinancialData() {
  const data = {};
  for (const group of STATEMENT_GROUPS) {
    for (const field of group.fields) {
      data[field.key] = { prev: null, curr: null };
    }
  }
  return data;
}

export function getSampleFinancialData() {
  return {
    unit: "Rs. million",
    years: { prev: "2024", curr: "2025" },
    data: {
      revenue: { prev: 450, curr: 520 },
      cost_of_sales: { prev: 270, curr: 300 },
      gross_profit: { prev: 180, curr: 220 },
      operating_expenses: { prev: 65, curr: 72 },
      operating_profit: { prev: 115, curr: 148 },
      finance_costs: { prev: 15, curr: 12 },
      profit_before_tax: { prev: 100, curr: 136 },
      tax_expense: { prev: 20, curr: 27 },
      profit_after_tax: { prev: 80, curr: 109 },
      cash_and_equivalents: { prev: 45, curr: 68 },
      trade_receivables: { prev: 60, curr: 70 },
      inventory: { prev: 55, curr: 62 },
      current_assets: { prev: 160, curr: 200 },
      non_current_assets: { prev: 340, curr: 380 },
      total_assets: { prev: 500, curr: 580 },
      current_liabilities: { prev: 85, curr: 95 },
      non_current_liabilities: { prev: 125, curr: 120 },
      total_liabilities: { prev: 210, curr: 215 },
      share_capital: { prev: 150, curr: 150 },
      retained_earnings: { prev: 140, curr: 215 },
      total_equity: { prev: 290, curr: 365 },
      operating_cash_flow: { prev: 102, curr: 132 },
      investing_cash_flow: { prev: -48, curr: -64 },
      financing_cash_flow: { prev: -30, curr: -45 },
      net_change_in_cash: { prev: 24, curr: 23 },
    },
  };
}

export function safeDivide(numerator, denominator, asPercent = false) {
  if (numerator === null || denominator === null || denominator === 0) {
    return null;
  }
  const value = asPercent ? (numerator / denominator) * 100 : numerator / denominator;
  if (!Number.isFinite(value)) return null;
  return Number(value.toFixed(2));
}

export function percentChange(prevVal, currVal) {
  if (prevVal === null || currVal === null || prevVal === 0) return null;
  const pct = ((currVal - prevVal) / Math.abs(prevVal)) * 100;
  if (!Number.isFinite(pct)) return null;
  return Number(pct.toFixed(2));
}

export function formatAmount(value, unit) {
  if (value === null) return "Missing";
  const formatted = value.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  if (unit === "Rs. million") return `Rs. ${formatted} million`;
  if (unit === "Rs. thousand") return `Rs. ${formatted} thousand`;
  if (unit === "USD million") return `$${formatted} million`;
  if (unit === "USD thousand") return `$${formatted} thousand`;
  if (unit === "Rs.") return `Rs. ${formatted}`;
  if (unit === "USD") return `$${formatted}`;
  if (unit === "units" || unit.trim() === "") return formatted;
  return `${formatted} ${unit}`;
}

export function formatCompactNumber(value) {
  if (value === null) return "Missing";
  return value.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function getValue(data, key, slot) {
  return data[key]?.[slot] ?? null;
}

export function calculateRatios(data) {
  const profitability = {
    gross_profit_margin: {
      key: "gross_profit_margin",
      label: "Gross Profit Margin",
      unit: "%",
      formula: "Gross Profit / Revenue × 100",
      values: { prev: null, curr: null },
    },
    operating_profit_margin: {
      key: "operating_profit_margin",
      label: "Operating Profit Margin",
      unit: "%",
      formula: "Operating Profit / Revenue × 100",
      values: { prev: null, curr: null },
    },
    net_profit_margin: {
      key: "net_profit_margin",
      label: "Net Profit Margin",
      unit: "%",
      formula: "Profit After Tax / Revenue × 100",
      values: { prev: null, curr: null },
    },
    roa: {
      key: "roa",
      label: "Return on Assets (ROA)",
      unit: "%",
      formula: "Profit After Tax / Total Assets × 100",
      values: { prev: null, curr: null },
    },
    roe: {
      key: "roe",
      label: "Return on Equity (ROE)",
      unit: "%",
      formula: "Profit After Tax / Total Equity × 100",
      values: { prev: null, curr: null },
    },
  };

  const liquidity = {
    current_ratio: {
      key: "current_ratio",
      label: "Current Ratio",
      unit: "times",
      formula: "Current Assets / Current Liabilities",
      values: { prev: null, curr: null },
    },
    quick_ratio: {
      key: "quick_ratio",
      label: "Quick Ratio",
      unit: "times",
      formula: "(Current Assets − Inventory) / Current Liabilities",
      values: { prev: null, curr: null },
    },
    cash_ratio: {
      key: "cash_ratio",
      label: "Cash Ratio",
      unit: "times",
      formula: "Cash & Equivalents / Current Liabilities",
      values: { prev: null, curr: null },
    },
  };

  const leverage = {
    debt_to_equity: {
      key: "debt_to_equity",
      label: "Debt-to-Equity Ratio",
      unit: "times",
      formula: "Total Liabilities / Total Equity",
      values: { prev: null, curr: null },
    },
    debt_ratio: {
      key: "debt_ratio",
      label: "Debt Ratio",
      unit: "%",
      formula: "Total Liabilities / Total Assets × 100",
      values: { prev: null, curr: null },
    },
    equity_ratio: {
      key: "equity_ratio",
      label: "Equity Ratio",
      unit: "%",
      formula: "Total Equity / Total Assets × 100",
      values: { prev: null, curr: null },
    },
  };

  for (const slot of ["prev", "curr"]) {
    const revenue = getValue(data, "revenue", slot);
    const grossProfit = getValue(data, "gross_profit", slot);
    const operatingProfit = getValue(data, "operating_profit", slot);
    const profitAfterTax = getValue(data, "profit_after_tax", slot);
    const totalAssets = getValue(data, "total_assets", slot);
    const totalLiabilities = getValue(data, "total_liabilities", slot);
    const totalEquity = getValue(data, "total_equity", slot);
    const currentAssets = getValue(data, "current_assets", slot);
    const inventory = getValue(data, "inventory", slot);
    const cash = getValue(data, "cash_and_equivalents", slot);
    const currentLiabilities = getValue(data, "current_liabilities", slot);

    profitability.gross_profit_margin.values[slot] = safeDivide(grossProfit, revenue, true);
    profitability.operating_profit_margin.values[slot] = safeDivide(operatingProfit, revenue, true);
    profitability.net_profit_margin.values[slot] = safeDivide(profitAfterTax, revenue, true);
    profitability.roa.values[slot] = safeDivide(profitAfterTax, totalAssets, true);
    profitability.roe.values[slot] = safeDivide(profitAfterTax, totalEquity, true);

    liquidity.current_ratio.values[slot] = safeDivide(currentAssets, currentLiabilities, false);
    const quickNumerator =
      currentAssets !== null && inventory !== null ? currentAssets - inventory : null;
    liquidity.quick_ratio.values[slot] = safeDivide(quickNumerator, currentLiabilities, false);
    liquidity.cash_ratio.values[slot] = safeDivide(cash, currentLiabilities, false);

    leverage.debt_to_equity.values[slot] = safeDivide(totalLiabilities, totalEquity, false);
    leverage.debt_ratio.values[slot] = safeDivide(totalLiabilities, totalAssets, true);
    leverage.equity_ratio.values[slot] = safeDivide(totalEquity, totalAssets, true);
  }

  return { profitability, liquidity, leverage };
}

export function buildDashboardResult(data, unit, years) {
  const cleanUnit = unit.trim() || "units";
  const cleanYears = {
    prev: years.prev.trim() || "Prior Year",
    curr: years.curr.trim() || "Current Year",
  };

  const overviewFields = [
    { key: "revenue", label: "Total Revenue" },
    { key: "gross_profit", label: "Gross Profit" },
    { key: "operating_profit", label: "Operating Profit" },
    { key: "profit_after_tax", label: "Profit After Tax" },
    { key: "total_assets", label: "Total Assets" },
    { key: "total_liabilities", label: "Total Liabilities" },
    { key: "total_equity", label: "Total Equity" },
    { key: "operating_cash_flow", label: "Operating Cash Flow" },
  ];

  const overview = overviewFields.map((item) => {
    const prev = getValue(data, item.key, "prev");
    const curr = getValue(data, item.key, "curr");
    return {
      key: item.key,
      label: item.label,
      prev,
      curr,
      changePct: percentChange(prev, curr),
    };
  });

  const ratios = calculateRatios(data);

  const cashFlowFields = [
    { key: "operating_cash_flow", label: "Operating Cash Flow" },
    { key: "investing_cash_flow", label: "Investing Cash Flow" },
    { key: "financing_cash_flow", label: "Financing Cash Flow" },
    { key: "net_change_in_cash", label: "Net Change in Cash" },
  ];

  const cashFlowItems = cashFlowFields.map((item) => {
    const prev = getValue(data, item.key, "prev");
    const curr = getValue(data, item.key, "curr");
    return {
      key: item.key,
      label: item.label,
      prev,
      curr,
      changePct: percentChange(prev, curr),
    };
  });

  const ocfPrev = getValue(data, "operating_cash_flow", "prev");
  const ocfCurr = getValue(data, "operating_cash_flow", "curr");
  let cashFlowNote = "";
  if (ocfCurr === null && ocfPrev === null) {
    cashFlowNote =
      "Operating cash flow figures are missing, so cash generation cannot be interpreted yet.";
  } else if (ocfCurr !== null) {
    if (ocfCurr > 0) {
      cashFlowNote = `Positive operating cash flow in ${cleanYears.curr} indicates that the business generated cash from its core operating activities.`;
    } else if (ocfCurr < 0) {
      cashFlowNote = `Negative operating cash flow in ${cleanYears.curr} indicates that core operations used more cash than they generated.`;
    } else {
      cashFlowNote = `Operating cash flow in ${cleanYears.curr} was zero, showing breakeven cash flow from operations.`;
    }
  } else if (ocfPrev !== null && ocfPrev > 0) {
    cashFlowNote = `Operating cash flow for ${cleanYears.curr} is missing. In ${cleanYears.prev}, positive operating cash flow indicated cash was generated from operations.`;
  } else {
    cashFlowNote = `Operating cash flow for ${cleanYears.curr} is missing. In ${cleanYears.prev}, operating cash flow was negative or zero.`;
  }

  const gpmPrev = ratios.profitability.gross_profit_margin.values.prev;
  const gpmCurr = ratios.profitability.gross_profit_margin.values.curr;
  let profitabilityNote =
    "Incomplete revenue or gross profit figures prevent a full two-year margin comparison.";
  if (gpmPrev !== null && gpmCurr !== null) {
    if (gpmCurr > gpmPrev) {
      profitabilityNote = `A higher gross profit margin indicates that the company retains more gross profit from its revenue. Gross profit margin moved from ${gpmPrev.toFixed(2)}% in ${cleanYears.prev} to ${gpmCurr.toFixed(2)}% in ${cleanYears.curr}.`;
    } else if (gpmCurr < gpmPrev) {
      profitabilityNote = `Gross profit margin decreased from ${gpmPrev.toFixed(2)}% in ${cleanYears.prev} to ${gpmCurr.toFixed(2)}% in ${cleanYears.curr}, meaning a smaller share of revenue remained after cost of sales.`;
    } else {
      profitabilityNote = `Gross profit margin remained unchanged at ${gpmCurr.toFixed(2)}% in both years.`;
    }
  }

  const crPrev = ratios.liquidity.current_ratio.values.prev;
  const crCurr = ratios.liquidity.current_ratio.values.curr;
  let liquidityNote =
    "Missing current assets or current liabilities data prevents a full liquidity comparison.";
  if (crPrev !== null && crCurr !== null) {
    if (crCurr > crPrev) {
      liquidityNote = `A higher current ratio generally indicates stronger short-term liquidity. Current ratio increased from ${crPrev.toFixed(2)} times in ${cleanYears.prev} to ${crCurr.toFixed(2)} times in ${cleanYears.curr}.`;
    } else if (crCurr < crPrev) {
      liquidityNote = `Current ratio declined from ${crPrev.toFixed(2)} times in ${cleanYears.prev} to ${crCurr.toFixed(2)} times in ${cleanYears.curr}. Short-term obligations should be reviewed alongside cash and receivables.`;
    } else {
      liquidityNote = `Current ratio stayed steady at ${crCurr.toFixed(2)} times in both ${cleanYears.prev} and ${cleanYears.curr}.`;
    }
  }

  const dePrev = ratios.leverage.debt_to_equity.values.prev;
  const deCurr = ratios.leverage.debt_to_equity.values.curr;
  let leverageNote =
    "Missing total liabilities or total equity figures prevent a full leverage comparison.";
  if (dePrev !== null && deCurr !== null) {
    if (deCurr > dePrev) {
      leverageNote = `A high debt-to-equity ratio indicates greater reliance on liabilities relative to equity. It rose from ${dePrev.toFixed(2)} times in ${cleanYears.prev} to ${deCurr.toFixed(2)} times in ${cleanYears.curr}.`;
    } else if (deCurr < dePrev) {
      leverageNote = `Debt-to-equity ratio decreased from ${dePrev.toFixed(2)} times in ${cleanYears.prev} to ${deCurr.toFixed(2)} times in ${cleanYears.curr}, showing lower reliance on liabilities relative to equity.`;
    } else {
      leverageNote = `Debt-to-equity ratio remained constant at ${deCurr.toFixed(2)} times across both years.`;
    }
  }

  return {
    unit: cleanUnit,
    years: cleanYears,
    overview,
    ratios,
    cashFlow: {
      items: cashFlowItems,
      interpretation: cashFlowNote,
    },
    interpretations: {
      profitability: profitabilityNote,
      liquidity: liquidityNote,
      leverage: leverageNote,
      cashFlow: cashFlowNote,
    },
  };
}
