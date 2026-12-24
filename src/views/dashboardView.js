import { escapeHtml } from "../lib/constants.js";
import { formatCompactNumber } from "../lib/financials.js";
import { renderBarChart } from "./barChart.js";
import { mountChatbotPanel } from "./chatbotView.js";

function formatRatioCell(item, slot) {
  const val = item.values[slot];
  if (val === null) return "Missing";
  return item.unit === "%" ? `${val.toFixed(2)}%` : `${val.toFixed(2)} times`;
}

export function mountDashboardView(container, { data, dashboard, onEditFigures }) {
  const { unit, years, overview, ratios, cashFlow, interpretations } = dashboard;

  const profKeys = [
    "gross_profit_margin",
    "operating_profit_margin",
    "net_profit_margin",
    "roa",
    "roe",
  ];
  const liqKeys = ["current_ratio", "quick_ratio", "cash_ratio"];

  const overviewCards = overview
    .map((item) => {
      const isPos = item.changePct !== null && item.changePct > 0;
      const isNeg = item.changePct !== null && item.changePct < 0;
      const changeHtml =
        item.changePct !== null
          ? `<span class="font-semibold ${
              isPos ? "text-[#166534]" : isNeg ? "text-[#B91C1C]" : "text-[#52606D]"
            }">${isPos ? "Up +" : isNeg ? "Down " : ""}${item.changePct.toFixed(2)}%</span>`
          : `<span class="text-[#92400E]">N/A</span>`;

      return `
        <div class="p-4 sm:p-5 border-r border-b border-[#D9E2EC] flex flex-col justify-between">
          <div class="text-[0.8rem] text-[#52606D] font-medium">${escapeHtml(item.label)}</div>
          <div class="mt-1.5 text-[1.45rem] font-bold text-[#102A43] font-mono-num tracking-tight">
            ${escapeHtml(formatCompactNumber(item.curr))}
          </div>
          <div class="mt-2 flex items-center justify-between gap-2 text-[0.8rem] font-mono-num">
            <span class="text-[#52606D]">${escapeHtml(years.prev)}: ${escapeHtml(formatCompactNumber(item.prev))}</span>
            ${changeHtml}
          </div>
        </div>
      `;
    })
    .join("");

  const profRows = profKeys
    .map((key) => {
      const r = ratios.profitability[key];
      return `
        <tr class="border-b border-[#E5ECF2] last:border-b-0 hover:bg-[#F8FAFC]">
          <td class="py-3 px-4 font-medium text-[#1F2933]">${escapeHtml(r.label)}</td>
          <td class="py-3 px-4 text-[#52606D] font-mono-num text-[0.8rem]">${escapeHtml(r.formula)}</td>
          <td class="py-3 px-4 text-right font-mono-num text-[#52606D]">${escapeHtml(formatRatioCell(r, "prev"))}</td>
          <td class="py-3 px-4 text-right font-mono-num font-semibold text-[#102A43]">${escapeHtml(formatRatioCell(r, "curr"))}</td>
        </tr>
      `;
    })
    .join("");

  const renderSmallRatioRows = (ratioMap) =>
    Object.values(ratioMap)
      .map(
        (r) => `
        <tr class="border-b border-[#E5ECF2] last:border-b-0 hover:bg-[#F8FAFC]">
          <td class="py-3 px-4">
            <div class="font-medium text-[#1F2933]">${escapeHtml(r.label)}</div>
            <div class="text-[0.75rem] text-[#52606D] font-mono-num">${escapeHtml(r.formula)}</div>
          </td>
          <td class="py-3 px-4 text-right font-mono-num text-[#52606D]">${escapeHtml(formatRatioCell(r, "prev"))}</td>
          <td class="py-3 px-4 text-right font-mono-num font-semibold text-[#102A43]">${escapeHtml(formatRatioCell(r, "curr"))}</td>
        </tr>
      `
      )
      .join("");

  const cashFlowCards = cashFlow.items
    .map((item) => {
      const isNegCurr = item.curr !== null && item.curr < 0;
      const isPosCurr = item.curr !== null && item.curr > 0;
      return `
        <div class="p-5 border-r border-b border-[#D9E2EC]">
          <div class="text-[0.8rem] text-[#52606D] font-medium">${escapeHtml(item.label)}</div>
          <div class="mt-1.5 text-[1.35rem] font-bold font-mono-num ${
            isNegCurr ? "text-[#B91C1C]" : isPosCurr ? "text-[#166534]" : "text-[#102A43]"
          }">
            ${escapeHtml(formatCompactNumber(item.curr))}
          </div>
          <div class="mt-1.5 text-[0.8rem] font-mono-num text-[#52606D]">
            ${escapeHtml(years.prev)}: ${escapeHtml(formatCompactNumber(item.prev))}
          </div>
        </div>
      `;
    })
    .join("");

  const chartsHtml = [
    renderBarChart({
      title: `Revenue Comparison (${years.prev} vs ${years.curr})`,
      yLabel: unit,
      prevLabel: years.prev,
      currLabel: years.curr,
      data: [{ label: "Total Revenue", prev: data.revenue.prev, curr: data.revenue.curr }],
    }),
    renderBarChart({
      title: "Profit After Tax Comparison",
      yLabel: unit,
      prevLabel: years.prev,
      currLabel: years.curr,
      data: [
        { label: "Profit After Tax", prev: data.profit_after_tax.prev, curr: data.profit_after_tax.curr },
      ],
    }),
    renderBarChart({
      title: "Profitability Ratios (%)",
      yLabel: "Percent (%)",
      prevLabel: years.prev,
      currLabel: years.curr,
      data: [
        {
          label: "Gross Margin",
          prev: ratios.profitability.gross_profit_margin.values.prev,
          curr: ratios.profitability.gross_profit_margin.values.curr,
        },
        {
          label: "Op. Margin",
          prev: ratios.profitability.operating_profit_margin.values.prev,
          curr: ratios.profitability.operating_profit_margin.values.curr,
        },
        {
          label: "Net Margin",
          prev: ratios.profitability.net_profit_margin.values.prev,
          curr: ratios.profitability.net_profit_margin.values.curr,
        },
        {
          label: "ROA",
          prev: ratios.profitability.roa.values.prev,
          curr: ratios.profitability.roa.values.curr,
        },
        {
          label: "ROE",
          prev: ratios.profitability.roe.values.prev,
          curr: ratios.profitability.roe.values.curr,
        },
      ],
    }),
    renderBarChart({
      title: "Liquidity Ratios (Times)",
      yLabel: "Multiple (x)",
      prevLabel: years.prev,
      currLabel: years.curr,
      formatValue: (v) => v.toFixed(2),
      data: liqKeys.map((k) => ({
        label: ratios.liquidity[k].label.replace(" Ratio", ""),
        prev: ratios.liquidity[k].values.prev,
        curr: ratios.liquidity[k].values.curr,
      })),
    }),
    renderBarChart({
      title: "Assets, Liabilities and Equity",
      yLabel: unit,
      prevLabel: years.prev,
      currLabel: years.curr,
      data: [
        { label: "Total Assets", prev: data.total_assets.prev, curr: data.total_assets.curr },
        {
          label: "Total Liabilities",
          prev: data.total_liabilities.prev,
          curr: data.total_liabilities.curr,
        },
        { label: "Total Equity", prev: data.total_equity.prev, curr: data.total_equity.curr },
      ],
    }),
    renderBarChart({
      title: "Cash Flow Comparison",
      yLabel: unit,
      prevLabel: years.prev,
      currLabel: years.curr,
      data: [
        {
          label: "Operating",
          prev: data.operating_cash_flow.prev,
          curr: data.operating_cash_flow.curr,
        },
        {
          label: "Investing",
          prev: data.investing_cash_flow.prev,
          curr: data.investing_cash_flow.curr,
        },
        {
          label: "Financing",
          prev: data.financing_cash_flow.prev,
          curr: data.financing_cash_flow.curr,
        },
        {
          label: "Net Change",
          prev: data.net_change_in_cash.prev,
          curr: data.net_change_in_cash.curr,
        },
      ],
    }),
  ].join("");

  container.innerHTML = `
    <div class="max-w-[1200px] mx-auto px-4 sm:px-6 py-8 space-y-12">
      <div class="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-[#D9E2EC]">
        <div>
          <h1 class="text-[1.563rem] sm:text-[1.953rem] font-bold text-[#102A43] leading-tight">
            Financial Dashboard
          </h1>
          <p class="mt-1 text-[0.9rem] text-[#52606D]">
            All monetary values reported in <span class="font-semibold text-[#102A43]">${escapeHtml(unit)}</span>
          </p>
        </div>
        <button
          type="button"
          id="btn-edit-figures"
          class="px-4 py-2 text-[0.85rem] font-semibold bg-white border border-[#BCCCDC] text-[#102A43] rounded-sm hover:bg-[#F0F4F8] cursor-pointer whitespace-nowrap shrink-0 self-start sm:self-auto"
        >
          Edit Figures
        </button>
      </div>

      <section aria-labelledby="section-overview">
        <h2 id="section-overview" class="text-[1.25rem] font-semibold text-[#102A43] mb-4">
          Section A. Financial Overview
        </h2>
        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 border-t border-l border-[#D9E2EC] bg-white">
          ${overviewCards}
        </div>
      </section>

      <section aria-labelledby="section-profitability">
        <div class="mb-3 max-w-3xl">
          <h2 id="section-profitability" class="text-[1.25rem] font-semibold text-[#102A43]">
            Section B. Profitability Ratios
          </h2>
          <p class="mt-1 text-[0.875rem] text-[#52606D] leading-relaxed">${escapeHtml(interpretations.profitability)}</p>
        </div>
        <div class="bg-white border border-[#D9E2EC] rounded-md overflow-x-auto">
          <table class="w-full border-collapse text-[0.875rem]">
            <thead>
              <tr class="bg-[#F8FAFC] border-b border-[#D9E2EC] text-[#102A43]">
                <th class="py-3 px-4 text-left font-semibold">Ratio</th>
                <th class="py-3 px-4 text-left font-semibold">Formula</th>
                <th class="py-3 px-4 text-right font-semibold w-32">${escapeHtml(years.prev)}</th>
                <th class="py-3 px-4 text-right font-semibold w-32">${escapeHtml(years.curr)}</th>
              </tr>
            </thead>
            <tbody>${profRows}</tbody>
          </table>
        </div>
      </section>

      <section class="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        <div>
          <div class="mb-3">
            <h2 class="text-[1.25rem] font-semibold text-[#102A43]">Section C. Liquidity Ratios</h2>
            <p class="mt-1 text-[0.875rem] text-[#52606D] leading-relaxed">${escapeHtml(interpretations.liquidity)}</p>
          </div>
          <div class="bg-white border border-[#D9E2EC] rounded-md overflow-x-auto">
            <table class="w-full border-collapse text-[0.875rem]">
              <thead>
                <tr class="bg-[#F8FAFC] border-b border-[#D9E2EC] text-[#102A43]">
                  <th class="py-3 px-4 text-left font-semibold">Ratio</th>
                  <th class="py-3 px-4 text-right font-semibold w-28">${escapeHtml(years.prev)}</th>
                  <th class="py-3 px-4 text-right font-semibold w-28">${escapeHtml(years.curr)}</th>
                </tr>
              </thead>
              <tbody>${renderSmallRatioRows(ratios.liquidity)}</tbody>
            </table>
          </div>
        </div>

        <div>
          <div class="mb-3">
            <h2 class="text-[1.25rem] font-semibold text-[#102A43]">Section D. Leverage Ratios</h2>
            <p class="mt-1 text-[0.875rem] text-[#52606D] leading-relaxed">${escapeHtml(interpretations.leverage)}</p>
          </div>
          <div class="bg-white border border-[#D9E2EC] rounded-md overflow-x-auto">
            <table class="w-full border-collapse text-[0.875rem]">
              <thead>
                <tr class="bg-[#F8FAFC] border-b border-[#D9E2EC] text-[#102A43]">
                  <th class="py-3 px-4 text-left font-semibold">Ratio</th>
                  <th class="py-3 px-4 text-right font-semibold w-28">${escapeHtml(years.prev)}</th>
                  <th class="py-3 px-4 text-right font-semibold w-28">${escapeHtml(years.curr)}</th>
                </tr>
              </thead>
              <tbody>${renderSmallRatioRows(ratios.leverage)}</tbody>
            </table>
          </div>
        </div>
      </section>

      <section aria-labelledby="section-cashflow">
        <div class="mb-3 max-w-3xl">
          <h2 id="section-cashflow" class="text-[1.25rem] font-semibold text-[#102A43]">
            Section E. Cash Flow Analysis
          </h2>
          <p class="mt-1 text-[0.875rem] text-[#52606D] leading-relaxed">${escapeHtml(cashFlow.interpretation)}</p>
        </div>
        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 border-t border-l border-[#D9E2EC] bg-white">
          ${cashFlowCards}
        </div>
      </section>

      <section aria-labelledby="section-charts">
        <div class="mb-4">
          <h2 id="section-charts" class="text-[1.25rem] font-semibold text-[#102A43]">Financial Charts</h2>
          <p class="mt-1 text-[0.875rem] text-[#52606D]">
            Two-year bar chart comparisons generated from your verified financial figures.
          </p>
        </div>
        <div class="grid grid-cols-1 lg:grid-cols-2 gap-5">${chartsHtml}</div>
      </section>

      <section aria-label="Chatbot" id="embedded-chatbot"></section>
    </div>
  `;

  container.querySelector("#btn-edit-figures")?.addEventListener("click", onEditFigures);

  const chatSlot = container.querySelector("#embedded-chatbot");
  if (chatSlot) {
    mountChatbotPanel(chatSlot, { data, ratios, unit, years, compact: true });
  }
}
