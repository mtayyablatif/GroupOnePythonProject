export const STATEMENT_GROUPS = [
  {
    id: "income",
    title: "Statement of Profit or Loss",
    fields: [
      { key: "revenue", label: "Revenue" },
      { key: "cost_of_sales", label: "Cost of Sales" },
      { key: "gross_profit", label: "Gross Profit" },
      { key: "operating_expenses", label: "Operating Expenses" },
      { key: "operating_profit", label: "Operating Profit" },
      { key: "finance_costs", label: "Finance Costs" },
      { key: "profit_before_tax", label: "Profit Before Tax" },
      { key: "tax_expense", label: "Tax Expense" },
      { key: "profit_after_tax", label: "Profit After Tax" },
    ],
  },
  {
    id: "balance",
    title: "Statement of Financial Position",
    fields: [
      { key: "cash_and_equivalents", label: "Cash and Cash Equivalents" },
      { key: "trade_receivables", label: "Trade Receivables" },
      { key: "inventory", label: "Inventory" },
      { key: "current_assets", label: "Current Assets" },
      { key: "non_current_assets", label: "Non-current Assets" },
      { key: "total_assets", label: "Total Assets" },
      { key: "current_liabilities", label: "Current Liabilities" },
      { key: "non_current_liabilities", label: "Non-current Liabilities" },
      { key: "total_liabilities", label: "Total Liabilities" },
      { key: "share_capital", label: "Share Capital" },
      { key: "retained_earnings", label: "Retained Earnings" },
      { key: "total_equity", label: "Total Equity" },
    ],
  },
  {
    id: "cashflow",
    title: "Statement of Cash Flows",
    fields: [
      { key: "operating_cash_flow", label: "Operating Cash Flow" },
      { key: "investing_cash_flow", label: "Investing Cash Flow" },
      { key: "financing_cash_flow", label: "Financing Cash Flow" },
      { key: "net_change_in_cash", label: "Net Increase or Decrease in Cash" },
    ],
  },
];

export function getFieldLabel(key) {
  for (const group of STATEMENT_GROUPS) {
    const found = group.fields.find((f) => f.key === key);
    if (found) return found.label;
  }
  return key;
}

export function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}
