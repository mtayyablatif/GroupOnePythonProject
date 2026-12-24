import { STATEMENT_GROUPS, getFieldLabel } from "./constants.js";
import { createEmptyFinancialData } from "./financials.js";

const INCOME_LABELS = {
  revenue: ["total revenue", "net sales", "revenue", "sales", "turnover"],
  cost_of_sales: ["cost of sales", "cost of goods sold", "cost of revenue", "cogs"],
  gross_profit: ["gross profit", "gross income"],
  operating_expenses: [
    "operating expenses",
    "administrative expenses",
    "admin expenses",
    "selling and administrative",
    "distribution costs",
  ],
  operating_profit: ["operating profit", "operating income", "profit from operations", "ebit"],
  finance_costs: ["finance costs", "finance cost", "interest expense", "borrowing costs"],
  profit_before_tax: ["profit before taxation", "profit before tax", "income before tax", "pbt", "ebt"],
  tax_expense: ["income tax expense", "tax expense", "provision for tax", "income tax", "taxation"],
  profit_after_tax: [
    "profit after tax",
    "profit for the year",
    "profit for the period",
    "net profit",
    "net income",
    "pat",
  ],
};

const BALANCE_LABELS = {
  cash_and_equivalents: [
    "cash and cash equivalents",
    "cash & cash equivalents",
    "cash & equivalents",
    "cash and bank",
    "cash at bank",
    "cash",
  ],
  trade_receivables: [
    "trade and other receivables",
    "trade receivables",
    "accounts receivable",
    "receivables",
  ],
  inventory: ["stock in trade", "inventories", "inventory", "stocks"],
  current_assets: ["total current assets", "current assets"],
  non_current_assets: [
    "total non-current assets",
    "non-current assets",
    "non current assets",
    "property plant and equipment",
    "fixed assets",
  ],
  total_assets: ["total assets"],
  current_liabilities: ["total current liabilities", "current liabilities"],
  non_current_liabilities: [
    "total non-current liabilities",
    "non-current liabilities",
    "non current liabilities",
    "long-term liabilities",
    "long term debt",
  ],
  total_liabilities: ["total liabilities"],
  share_capital: ["issued capital", "paid-up capital", "share capital", "common stock"],
  retained_earnings: ["unappropriated profit", "accumulated profit", "retained earnings", "reserves"],
  total_equity: [
    "total shareholders equity",
    "shareholders equity",
    "stockholders equity",
    "equity attributable",
    "total equity",
  ],
};

const CASHFLOW_LABELS = {
  operating_cash_flow: [
    "net cash generated from operating",
    "net cash from operating",
    "operating cash flow",
    "cash from operating",
    "cash flows from operating activities",
    "operating activities",
  ],
  investing_cash_flow: [
    "net cash used in investing",
    "net cash from investing",
    "investing cash flow",
    "cash from investing",
    "cash flows from investing activities",
    "investing activities",
  ],
  financing_cash_flow: [
    "net cash used in financing",
    "net cash from financing",
    "financing cash flow",
    "cash from financing",
    "cash flows from financing activities",
    "financing activities",
  ],
  net_change_in_cash: [
    "net increase or decrease in cash",
    "net increase / decrease in cash",
    "net increase in cash",
    "net decrease in cash",
    "net change in cash",
    "net cash flow",
  ],
};

export function isValidStatementFile(file) {
  if (!file) return false;
  const ext = file.name.split(".").pop()?.toLowerCase() || "";
  return (ext === "md" || ext === "csv") && file.size > 0;
}

export function parseNumberWithValidation(rawText) {
  if (rawText === null || rawText === undefined) {
    return { value: null, invalid: false };
  }
  let cleaned = String(rawText).trim();
  if (
    cleaned === "" ||
    ["-", "--", "—", "n/a", "na", "nil"].includes(cleaned.toLowerCase())
  ) {
    return { value: null, invalid: false };
  }

  cleaned = cleaned
    .replace(/,/g, "")
    .replace(/[$€£]/g, "")
    .replace(/(?:rs\.|(?<![a-z])(?:rs|pkr|usd|eur|gbp)(?![a-z]))/gi, "")
    .replace(/\s+/g, "");

  let isNegative = false;
  if (cleaned.startsWith("(") && cleaned.endsWith(")")) {
    isNegative = true;
    cleaned = cleaned.slice(1, -1).trim();
  }
  if (cleaned.startsWith("-")) {
    isNegative = true;
    cleaned = cleaned.slice(1).trim();
  } else if (cleaned.startsWith("+")) {
    cleaned = cleaned.slice(1).trim();
  }

  if (cleaned === "" || cleaned === ".") {
    return { value: null, invalid: true };
  }

  const parsed = Number(cleaned);
  if (!Number.isFinite(parsed)) {
    return { value: null, invalid: true };
  }
  return { value: isNegative ? -parsed : parsed, invalid: false };
}

function splitMarkdownRow(line) {
  let trimmed = line.trim();
  if (trimmed.startsWith("|")) trimmed = trimmed.slice(1);
  if (trimmed.endsWith("|")) trimmed = trimmed.slice(0, -1);
  return trimmed.split("|").map((cell) => cell.trim());
}

function isMarkdownSeparatorRow(line) {
  if (!line.includes("|")) return false;
  const cells = splitMarkdownRow(line);
  if (cells.length === 0) return false;
  return cells.every((cell) => {
    const cleaned = cell.replace(/[-:\s]/g, "");
    return cleaned === "" && cell.includes("-");
  });
}

function parseMarkdownTable(content) {
  const lines = content.split(/\r?\n/);
  for (let i = 0; i < lines.length - 1; i++) {
    const current = lines[i].trim();
    const next = lines[i + 1].trim();
    if (current.includes("|") && isMarkdownSeparatorRow(next)) {
      const header = splitMarkdownRow(current);
      const rows = [];
      for (let j = i + 2; j < lines.length; j++) {
        const rowLine = lines[j].trim();
        if (rowLine === "" || !rowLine.includes("|")) break;
        if (!isMarkdownSeparatorRow(rowLine)) {
          rows.push(splitMarkdownRow(rowLine));
        }
      }
      return { header, rows, error: null };
    }
  }
  return {
    header: [],
    rows: [],
    error: "No Markdown table was found in the uploaded file.",
  };
}

function parseCsvLine(line) {
  const cells = [];
  let current = "";
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === "," && !inQuotes) {
      cells.push(current.trim());
      current = "";
    } else {
      current += ch;
    }
  }
  cells.push(current.trim());
  return cells;
}

function parseCsvTable(content) {
  const nonEmptyLines = content
    .split(/\r?\n/)
    .filter((line) => line.trim() !== "");

  if (nonEmptyLines.length < 2) {
    return {
      header: [],
      rows: [],
      error: "CSV file must contain a header row and at least one data row.",
    };
  }

  const parsedRows = nonEmptyLines
    .map(parseCsvLine)
    .filter((row) => row.some((cell) => cell !== ""));

  if (parsedRows.length < 2) {
    return {
      header: [],
      rows: [],
      error: "No data rows were found in the CSV file.",
    };
  }

  return { header: parsedRows[0], rows: parsedRows.slice(1), error: null };
}

function findYearColumns(header) {
  const found = [];

  header.forEach((cell, idx) => {
    const match = cell.match(/(?<!\d)(19|20)\d{2}(?!\d)/);
    if (match) {
      const yearText = match[0];
      const yearNum = Number(yearText);
      if (!found.some((f) => f.yearNum === yearNum)) {
        found.push({ idx, yearNum, label: yearText });
      }
    }
  });

  if (found.length >= 2) {
    found.sort((a, b) => a.yearNum - b.yearNum);
    const earlier = found[found.length - 2];
    const later = found[found.length - 1];
    return {
      colPrev: earlier.idx,
      colCurr: later.idx,
      prevLabel: earlier.label,
      currLabel: later.label,
    };
  }

  if (found.length === 1) {
    const only = found[0];
    return {
      colPrev: null,
      colCurr: only.idx,
      prevLabel: String(only.yearNum - 1),
      currLabel: only.label,
    };
  }

  if (header.length >= 3) {
    return {
      colPrev: 1,
      colCurr: 2,
      prevLabel: header[1].trim() || "Prior Year",
      currLabel: header[2].trim() || "Current Year",
    };
  }

  if (header.length === 2) {
    return {
      colPrev: null,
      colCurr: 1,
      prevLabel: "Prior Year",
      currLabel: header[1].trim() || "Current Year",
    };
  }

  return { colPrev: null, colCurr: null, prevLabel: null, currLabel: null };
}

function detectUnit(rawText) {
  const lower = rawText.toLowerCase();
  if (lower.includes("million")) {
    if (lower.includes("rs") || lower.includes("pkr")) return "Rs. million";
    if (lower.includes("$") || lower.includes("usd")) return "USD million";
    return "million";
  }
  if (lower.includes("thousand") || lower.includes("'000")) {
    if (lower.includes("rs") || lower.includes("pkr")) return "Rs. thousand";
    if (lower.includes("$") || lower.includes("usd")) return "USD thousand";
    return "thousand";
  }
  if (lower.includes("rs.") || lower.includes("pkr")) return "Rs.";
  if (lower.includes("$") || lower.includes("usd")) return "USD";
  return "units";
}

function matchFieldKey(labelText, labelMap) {
  const cleaned = labelText
    .toLowerCase()
    .replace(/\*\*/g, "")
    .replace(/\*/g, "")
    .replace(/_/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  for (const key of Object.keys(labelMap)) {
    const aliases = labelMap[key] || [];
    if (aliases.some((alias) => cleaned === alias)) {
      return key;
    }
  }

  let bestKey = null;
  let bestLen = 0;
  for (const key of Object.keys(labelMap)) {
    const aliases = labelMap[key] || [];
    for (const alias of aliases) {
      if (cleaned.includes(alias) && alias.length > bestLen) {
        bestKey = key;
        bestLen = alias.length;
      }
    }
  }

  return bestKey;
}

async function parseStatementFile(file, statementName, labelMap, target) {
  const warnings = [];
  const duplicates = [];
  const emptyYears = {
    colPrev: null,
    colCurr: null,
    prevLabel: null,
    currLabel: null,
  };

  let content = "";
  try {
    content = (await file.text()).replace(/^\uFEFF/, "");
  } catch {
    return {
      raw: "",
      warnings: [`${statementName}: Could not read the uploaded file.`],
      duplicates,
      detectedYears: emptyYears,
    };
  }

  if (content.trim() === "") {
    return {
      raw: "",
      warnings: [`${statementName}: The uploaded file is empty.`],
      duplicates,
      detectedYears: emptyYears,
    };
  }

  const ext = file.name.split(".").pop()?.toLowerCase() || "";
  let parsed;

  if (ext === "md") {
    parsed = parseMarkdownTable(content);
  } else if (ext === "csv") {
    parsed = parseCsvTable(content);
  } else {
    return {
      raw: content,
      warnings: [`${statementName}: Unsupported file format. Upload a .md or .csv file.`],
      duplicates,
      detectedYears: emptyYears,
    };
  }

  if (parsed.error) {
    return {
      raw: content,
      warnings: [`${statementName}: ${parsed.error}`],
      duplicates,
      detectedYears: emptyYears,
    };
  }

  const detected = findYearColumns(parsed.header);
  if (detected.colPrev === null && detected.colCurr === null) {
    warnings.push(`${statementName}: Header row is missing period/year columns.`);
    return { raw: content, warnings, duplicates, detectedYears: detected };
  }
  if (detected.colPrev === null) {
    warnings.push(
      `${statementName}: Only one year column (${detected.currLabel}) was detected. Earlier year values are marked missing.`
    );
  }

  const prevLabel = detected.prevLabel || "Prior Year";
  const currLabel = detected.currLabel || "Current Year";
  const seenFields = new Set();

  for (const row of parsed.rows) {
    const labelCell = (row[0] ?? "").trim();
    if (!labelCell) continue;

    const fieldKey = matchFieldKey(labelCell, labelMap);
    if (!fieldKey) continue;

    const readable = getFieldLabel(fieldKey);
    if (seenFields.has(fieldKey)) {
      const msg = `${statementName}: Duplicate entry for '${readable}' ('${labelCell}'). Kept the first entry.`;
      duplicates.push(msg);
      warnings.push(msg);
      continue;
    }
    seenFields.add(fieldKey);

    if (detected.colPrev !== null) {
      if (detected.colPrev < row.length) {
        const res = parseNumberWithValidation(row[detected.colPrev]);
        if (res.invalid) {
          warnings.push(
            `${statementName}: Invalid ${prevLabel} value '${row[detected.colPrev]}' for ${readable}.`
          );
        }
        target[fieldKey].prev = res.value;
      } else {
        warnings.push(`${statementName}: Missing ${prevLabel} value for ${readable}.`);
      }
    }

    if (detected.colCurr !== null) {
      if (detected.colCurr < row.length) {
        const res = parseNumberWithValidation(row[detected.colCurr]);
        if (res.invalid) {
          warnings.push(
            `${statementName}: Invalid ${currLabel} value '${row[detected.colCurr]}' for ${readable}.`
          );
        }
        target[fieldKey].curr = res.value;
      } else {
        warnings.push(`${statementName}: Missing ${currLabel} value for ${readable}.`);
      }
    }
  }

  return { raw: content, warnings, duplicates, detectedYears: detected };
}

export function findMissingFields(data, years) {
  const missing = [];
  for (const group of STATEMENT_GROUPS) {
    for (const field of group.fields) {
      const missingYears = [];
      if (data[field.key].prev === null) missingYears.push(years.prev);
      if (data[field.key].curr === null) missingYears.push(years.curr);
      if (missingYears.length > 0) {
        missing.push(`${field.label} (${missingYears.join(", ")})`);
      }
    }
  }
  return missing;
}

export async function extractFromStatementFiles(incomeFile, balanceFile, cashflowFile) {
  const data = createEmptyFinancialData();

  const incomeRes = await parseStatementFile(
    incomeFile,
    "Statement of Profit or Loss",
    INCOME_LABELS,
    data
  );
  const balanceRes = await parseStatementFile(
    balanceFile,
    "Statement of Financial Position",
    BALANCE_LABELS,
    data
  );
  const cashflowRes = await parseStatementFile(
    cashflowFile,
    "Statement of Cash Flows",
    CASHFLOW_LABELS,
    data
  );

  const candidates = [incomeRes.detectedYears, balanceRes.detectedYears, cashflowRes.detectedYears];
  const fullMatch = candidates.find(
    (c) => c.prevLabel && c.currLabel && c.colPrev !== null && c.colCurr !== null
  );
  const partialMatch = candidates.find((c) => c.prevLabel && c.currLabel);
  const chosen = fullMatch || partialMatch;

  const years = {
    prev: chosen?.prevLabel || "Prior Year",
    curr: chosen?.currLabel || "Current Year",
  };

  let foundCount = 0;
  const totalFields = Object.keys(data).length * 2;
  for (const key of Object.keys(data)) {
    if (data[key].prev !== null) foundCount += 1;
    if (data[key].curr !== null) foundCount += 1;
  }

  const combined = `${incomeRes.raw}\n${balanceRes.raw}\n${cashflowRes.raw}`;

  return {
    data,
    unit: detectUnit(combined),
    years,
    rawText: {
      income: incomeRes.raw,
      balance: balanceRes.raw,
      cashflow: cashflowRes.raw,
    },
    foundCount,
    totalFields,
    missingFields: findMissingFields(data, years),
    duplicates: [...incomeRes.duplicates, ...balanceRes.duplicates, ...cashflowRes.duplicates],
    warnings: [...incomeRes.warnings, ...balanceRes.warnings, ...cashflowRes.warnings],
  };
}
