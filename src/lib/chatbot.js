import { getFieldLabel } from "./constants.js";
import { formatAmount } from "./financials.js";

const FALLBACK_MESSAGE =
  "I'm sorry, I couldn't understand that question. Please ask about revenue, profit, assets, liabilities, cash flows or financial ratios.";

function detectYear(question, years) {
  const prevLower = years.prev.toLowerCase();
  const currLower = years.curr.toLowerCase();

  const hasPrev = prevLower !== "" && question.includes(prevLower);
  const hasCurr = currLower !== "" && question.includes(currLower);

  if (question.includes("both") || (hasPrev && hasCurr)) {
    return { target: "both", unknownYear: null };
  }
  if (hasPrev) return { target: "prev", unknownYear: null };
  if (hasCurr) return { target: "curr", unknownYear: null };

  const yearMatch = question.match(/(?<!\d)(19|20)\d{2}(?!\d)/);
  if (yearMatch) {
    return { target: null, unknownYear: yearMatch[0] };
  }

  return { target: null, unknownYear: null };
}

function isComparisonQuestion(question) {
  const words = [
    "compare",
    "comparison",
    "increase",
    "increased",
    "decrease",
    "decreased",
    "higher",
    "lower",
    "better",
    "worse",
    "improve",
    "improved",
    "change",
    "changed",
    "growth",
    "grew",
    "both years",
  ];
  return words.some((word) => question.includes(word));
}

function findMetric(question) {
  const ratioKeywords = [
    ["gross_profit_margin", "profitability", ["gross profit margin", "gross margin"]],
    ["operating_profit_margin", "profitability", ["operating profit margin", "operating margin"]],
    ["net_profit_margin", "profitability", ["net profit margin", "net margin"]],
    ["roa", "profitability", ["return on assets", "roa"]],
    ["roe", "profitability", ["return on equity", "roe"]],
    ["current_ratio", "liquidity", ["current ratio"]],
    ["quick_ratio", "liquidity", ["quick ratio", "acid test"]],
    ["cash_ratio", "liquidity", ["cash ratio"]],
    ["debt_to_equity", "leverage", ["debt-to-equity", "debt to equity", "d/e ratio"]],
    ["debt_ratio", "leverage", ["debt ratio"]],
    ["equity_ratio", "leverage", ["equity ratio"]],
  ];

  for (const [key, group, phrases] of ratioKeywords) {
    if (phrases.some((phrase) => question.includes(phrase))) {
      return { kind: "ratio", group, key };
    }
  }

  const figureKeywords = [
    ["operating_cash_flow", ["operating cash flow", "cash from operations", "operating cash"]],
    ["investing_cash_flow", ["investing cash flow", "cash from investing", "investing cash"]],
    ["financing_cash_flow", ["financing cash flow", "cash from financing", "financing cash"]],
    [
      "net_change_in_cash",
      ["net change in cash", "net increase in cash", "net decrease in cash", "change in cash", "net cash flow", "net cash"],
    ],
    ["gross_profit", ["gross profit"]],
    ["operating_profit", ["operating profit", "operating income", "ebit"]],
    ["profit_before_tax", ["profit before tax", "pbt"]],
    ["profit_after_tax", ["profit after tax", "net profit", "net income", "pat", "profit"]],
    ["cost_of_sales", ["cost of sales", "cost of goods sold", "cogs"]],
    ["operating_expenses", ["operating expenses", "admin expenses"]],
    ["finance_costs", ["finance costs", "finance cost", "interest expense"]],
    ["tax_expense", ["tax expense", "income tax", "tax"]],
    ["revenue", ["revenue", "sales", "turnover"]],
    ["cash_and_equivalents", ["cash and cash equivalents", "cash"]],
    ["trade_receivables", ["trade receivables", "receivables", "accounts receivable"]],
    ["inventory", ["inventory", "inventories", "stock"]],
    ["current_assets", ["current assets"]],
    ["non_current_assets", ["non-current assets", "non current assets", "fixed assets"]],
    ["total_assets", ["total assets", "assets"]],
    ["current_liabilities", ["current liabilities"]],
    ["non_current_liabilities", ["non-current liabilities", "non current liabilities"]],
    ["total_liabilities", ["total liabilities", "liabilities", "debt"]],
    ["share_capital", ["share capital"]],
    ["retained_earnings", ["retained earnings"]],
    ["total_equity", ["total equity", "equity"]],
  ];

  for (const [key, phrases] of figureKeywords) {
    if (phrases.some((phrase) => question.includes(phrase))) {
      return { kind: "figure", key };
    }
  }

  return null;
}

function compareTwoValues(label, prevVal, currVal, years, isRatio, suffix, unit) {
  if (prevVal === null && currVal === null) {
    return `Data for ${label} is missing for both ${years.prev} and ${years.curr}.`;
  }
  if (prevVal === null) {
    const currStr = isRatio ? `${currVal.toFixed(2)}${suffix}` : formatAmount(currVal, unit);
    return `${label} in ${years.curr} was ${currStr}. Data for ${years.prev} is missing.`;
  }
  if (currVal === null) {
    const prevStr = isRatio ? `${prevVal.toFixed(2)}${suffix}` : formatAmount(prevVal, unit);
    return `${label} in ${years.prev} was ${prevStr}. Data for ${years.curr} is missing.`;
  }

  const direction =
    currVal > prevVal ? "increased" : currVal < prevVal ? "decreased" : "remained unchanged";

  if (isRatio) {
    const diff = Number((currVal - prevVal).toFixed(2));
    if (direction === "remained unchanged") {
      return `${label} remained unchanged at ${currVal.toFixed(2)}${suffix} in both ${years.prev} and ${years.curr}.`;
    }
    return `${label} ${direction} from ${prevVal.toFixed(2)}${suffix} in ${years.prev} to ${currVal.toFixed(2)}${suffix} in ${years.curr} (a change of ${diff.toFixed(2)}${suffix}).`;
  }

  const prevStr = formatAmount(prevVal, unit);
  const currStr = formatAmount(currVal, unit);
  if (direction === "remained unchanged") {
    return `${label} remained unchanged at ${currStr} in both ${years.prev} and ${years.curr}.`;
  }

  if (prevVal !== 0) {
    const pct = (((currVal - prevVal) / Math.abs(prevVal)) * 100).toFixed(2);
    const word = Number(pct) > 0 ? "an increase" : "a decrease";
    return `${label} ${direction} from ${prevStr} in ${years.prev} to ${currStr} in ${years.curr}, representing ${word} of ${Math.abs(Number(pct)).toFixed(2)}%.`;
  }
  return `${label} ${direction} from ${prevStr} in ${years.prev} to ${currStr} in ${years.curr}.`;
}

export function answerFinancialQuestion(rawQuestion, financialData, ratios, unit, years) {
  if (!rawQuestion || rawQuestion.trim() === "") {
    return "Please type a question about the company's financial statements.";
  }

  const question = rawQuestion.trim().toLowerCase();
  const metric = findMetric(question);
  if (!metric) return FALLBACK_MESSAGE;

  const { target, unknownYear } = detectYear(question, years);
  if (unknownYear) {
    return `Data for ${unknownYear} is not in the uploaded statements. Please ask about ${years.prev} or ${years.curr}.`;
  }

  const wantsComparison = isComparisonQuestion(question);

  if (metric.kind === "ratio") {
    const ratioInfo = ratios[metric.group][metric.key];
    const suffix = ratioInfo.unit === "%" ? "%" : " times";
    const prevVal = ratioInfo.values.prev;
    const currVal = ratioInfo.values.curr;

    if (wantsComparison || target === "both" || target === null) {
      return compareTwoValues(ratioInfo.label, prevVal, currVal, years, true, suffix, unit);
    }

    const selected = target === "prev" ? prevVal : currVal;
    const yearLabel = target === "prev" ? years.prev : years.curr;
    if (selected === null) {
      return `The ${ratioInfo.label} for ${yearLabel} could not be calculated because required figures are missing.`;
    }
    return `The ${ratioInfo.label} for ${yearLabel} was ${selected.toFixed(2)}${suffix}.`;
  }

  const label = getFieldLabel(metric.key);
  const prevVal = financialData[metric.key].prev;
  const currVal = financialData[metric.key].curr;

  if (wantsComparison || target === "both" || target === null) {
    return compareTwoValues(label, prevVal, currVal, years, false, "", unit);
  }

  const selected = target === "prev" ? prevVal : currVal;
  const yearLabel = target === "prev" ? years.prev : years.curr;
  if (selected === null) {
    return `${label} for ${yearLabel} is currently missing from the uploaded data.`;
  }
  return `The ${label} for ${yearLabel} was ${formatAmount(selected, unit)}.`;
}
