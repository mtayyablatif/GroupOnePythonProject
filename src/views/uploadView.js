import { escapeHtml } from "../lib/constants.js";
import { isValidStatementFile } from "../lib/extraction.js";

const SLOTS = [
  {
    id: "income",
    title: "1. Statement of Profit or Loss (.md / .csv)",
    description:
      "Income Statement table with revenue, cost of sales, operating expenses, and profit after tax.",
  },
  {
    id: "balance",
    title: "2. Statement of Financial Position (.md / .csv)",
    description:
      "Balance Sheet table with cash, inventory, assets, liabilities, share capital, and total equity.",
  },
  {
    id: "cashflow",
    title: "3. Statement of Cash Flows (.md / .csv)",
    description:
      "Cash flow table with operating, investing, and financing cash flows plus net change in cash.",
  },
];

const UPLOAD_ICON = `<svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>`;
const CHECK_ICON = `<svg class="w-4 h-4 text-[#166534] shrink-0 mt-0.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>`;

export function mountUploadView(container, { isProcessing, onExtract, onLoadSample }) {
  const files = { income: null, balance: null, cashflow: null };
  let error = null;

  function render() {
    const errorHtml = error
      ? `<div role="alert" class="mb-6 border border-[#FECACA] bg-[#FEF2F2] text-[#B91C1C] px-4 py-3 rounded-md text-[0.875rem]">${escapeHtml(error)}</div>`
      : "";

    const cardsHtml = SLOTS.map((slot) => {
      const selectedFile = files[slot.id];
      const isSelected = Boolean(selectedFile);
      return `
        <div class="border rounded-md p-6 flex flex-col justify-between transition-colors ${
          isSelected ? "border-[#166534] bg-[#ECFDF3]" : "border-[#D9E2EC] bg-white"
        }">
          <div>
            <h2 class="text-[1rem] font-semibold text-[#102A43]">${escapeHtml(slot.title)}</h2>
            <p class="mt-2 text-[0.85rem] text-[#52606D] leading-relaxed">${escapeHtml(slot.description)}</p>
            <p class="mt-3 text-[0.8rem] text-[#52606D]">Accepted: .md, .csv</p>
          </div>
          <div class="mt-6 pt-4 border-t border-[#D9E2EC]">
            <input type="file" accept=".md,.csv" class="sr-only" data-file-input="${slot.id}" />
            <button
              type="button"
              data-trigger="${slot.id}"
              ${isProcessing ? "disabled" : ""}
              class="inline-flex items-center gap-2 px-4 py-2 text-[0.85rem] font-semibold rounded-sm border border-[#BCCCDC] bg-white text-[#102A43] hover:bg-[#F0F4F8] focus-visible:outline-2 focus-visible:outline-[#1E6091] transition-colors cursor-pointer disabled:opacity-50 whitespace-nowrap"
            >
              ${UPLOAD_ICON}
              Upload File
            </button>
            <div class="mt-3 flex items-start gap-1.5 text-[0.8rem] min-h-[20px]">
              ${
                isSelected
                  ? `${CHECK_ICON}<span class="text-[#166534] font-semibold break-all">Selected: ${escapeHtml(selectedFile.name)}</span>`
                  : `<span class="text-[#52606D]">No file selected</span>`
              }
            </div>
          </div>
        </div>
      `;
    }).join("");

    container.innerHTML = `
      <section class="max-w-[1200px] mx-auto px-4 sm:px-6 py-8 sm:py-10">
        <div class="mb-8 max-w-2xl">
          <h1 class="text-[1.563rem] sm:text-[1.953rem] font-bold tracking-tight text-[#102A43] leading-tight">
            Financial Statement Analysis &amp; Intelligence Dashboard
          </h1>
        </div>
        ${errorHtml}
        <div class="grid grid-cols-1 md:grid-cols-3 gap-5">${cardsHtml}</div>
        <div class="mt-7 flex flex-col sm:flex-row sm:items-center gap-4">
          <button
            type="button"
            id="btn-extract"
            ${isProcessing ? "disabled" : ""}
            class="px-6 py-2.5 text-[0.9rem] font-semibold bg-[#102A43] text-white rounded-sm hover:bg-[#0B1F33] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E6091] transition-colors cursor-pointer disabled:opacity-60 whitespace-nowrap"
          >
            ${isProcessing ? "Reading Files..." : "Extract Financial Data"}
          </button>
          <button
            type="button"
            id="btn-sample"
            ${isProcessing ? "disabled" : ""}
            class="px-5 py-2.5 text-[0.9rem] font-semibold bg-white border border-[#BCCCDC] text-[#1E6091] rounded-sm hover:bg-[#F0F4F8] focus-visible:outline-2 focus-visible:outline-[#1E6091] transition-colors cursor-pointer disabled:opacity-60 whitespace-nowrap"
          >
            Load Sample Dataset
          </button>
        </div>
      </section>
    `;

    container.querySelectorAll("[data-trigger]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-trigger");
        const input = container.querySelector(`[data-file-input="${id}"]`);
        if (input) input.click();
      });
    });

    container.querySelectorAll("[data-file-input]").forEach((input) => {
      input.addEventListener("change", () => {
        const id = input.getAttribute("data-file-input");
        const chosen = input.files && input.files[0] ? input.files[0] : null;
        error = null;
        if (!chosen) {
          files[id] = null;
        } else if (!isValidStatementFile(chosen)) {
          error = "Please upload a non-empty Markdown (.md) or CSV (.csv) file.";
        } else {
          files[id] = chosen;
        }
        render();
      });
    });

    const extractBtn = container.querySelector("#btn-extract");
    if (extractBtn) {
      extractBtn.addEventListener("click", () => {
        if (!files.income || !files.balance || !files.cashflow) {
          error = "Please upload all three financial statement files (.md or .csv) before proceeding.";
          render();
          return;
        }
        error = null;
        onExtract(files.income, files.balance, files.cashflow);
      });
    }

    const sampleBtn = container.querySelector("#btn-sample");
    if (sampleBtn) {
      sampleBtn.addEventListener("click", onLoadSample);
    }
  }

  render();
}
