import { STATEMENT_GROUPS, escapeHtml } from "../lib/constants.js";
import { parseNumberWithValidation } from "../lib/extraction.js";

const CHEVRON_DOWN = `<svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="6 9 12 15 18 9"/></svg>`;
const CHEVRON_UP = `<svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="18 15 12 9 6 15"/></svg>`;

function buildDraft(data) {
  const draft = {};
  for (const group of STATEMENT_GROUPS) {
    for (const field of group.fields) {
      const pair = data[field.key];
      draft[field.key] = {
        prev: pair.prev !== null ? String(pair.prev) : "",
        curr: pair.curr !== null ? String(pair.curr) : "",
      };
    }
  }
  return draft;
}

export function mountVerifyView(
  container,
  {
    initialData,
    initialUnit,
    initialYears,
    sourceLabel,
    foundCount,
    totalFields,
    missingFields,
    warnings,
    rawText,
    onConfirm,
    onBack,
  }
) {
  const draft = buildDraft(initialData);
  let unit = initialUnit;
  const years = { prev: initialYears.prev, curr: initialYears.curr };
  let showRawText = false;
  let validationError = null;

  function render() {
    const displayPrev = years.prev.trim() || "Prior Year";
    const displayCurr = years.curr.trim() || "Current Year";
    const hasRawText = Boolean(rawText && (rawText.income || rawText.balance || rawText.cashflow));

    const errorHtml = validationError
      ? `<div role="alert" class="mb-5 border border-[#FECACA] bg-[#FEF2F2] text-[#B91C1C] px-4 py-3 rounded-md text-[0.85rem]">${escapeHtml(validationError)}</div>`
      : "";

    const warningsHtml =
      warnings.length > 0
        ? `
          <div role="alert" class="mb-5 border border-[#FDE68A] bg-[#FFFBEB] text-[#92400E] px-4 py-3 rounded-md text-[0.85rem]">
            <p class="font-semibold mb-1">Extraction warnings:</p>
            <ul class="list-disc pl-5 space-y-0.5">
              ${warnings.map((w) => `<li>${escapeHtml(w)}</li>`).join("")}
            </ul>
          </div>
        `
        : "";

    const missingHtml =
      missingFields.length > 0
        ? `
          <div class="mb-5 border border-[#FDE68A] bg-[#FFFBEB] text-[#92400E] px-4 py-3 rounded-md text-[0.85rem]">
            <span class="font-semibold">Missing required values (${missingFields.length}): </span>
            ${escapeHtml(missingFields.join(", "))}.
          </div>
        `
        : "";

    const rawToggleHtml = hasRawText
      ? `
        <button type="button" id="btn-toggle-raw" class="sm:ml-auto inline-flex items-center gap-1 text-[0.825rem] font-semibold text-[#1E6091] hover:underline cursor-pointer whitespace-nowrap">
          ${showRawText ? "Hide Uploaded Text" : "Show Uploaded Text"}
          ${showRawText ? CHEVRON_UP : CHEVRON_DOWN}
        </button>
      `
      : "";

    const rawPanelsHtml =
      showRawText && hasRawText
        ? `
          <div class="my-5 grid grid-cols-1 md:grid-cols-3 gap-4 border-b border-[#D9E2EC] pb-5">
            ${[
              ["Income Statement File", rawText.income],
              ["Balance Sheet File", rawText.balance],
              ["Cash Flow File", rawText.cashflow],
            ]
              .map(
                ([label, text]) => `
                <div>
                  <p class="text-[0.8rem] font-semibold text-[#102A43] mb-1.5">${escapeHtml(label)}</p>
                  <pre class="text-[0.75rem] font-mono-num bg-[#F8FAFC] border border-[#D9E2EC] p-3 rounded-sm max-h-44 overflow-auto whitespace-pre-wrap text-[#52606D]">${escapeHtml(text || "Empty file.")}</pre>
                </div>
              `
              )
              .join("")}
          </div>
        `
        : "";

    const tablesHtml = STATEMENT_GROUPS.map((group) => {
      const rowsHtml = group.fields
        .map((field) => {
          const vPrev = draft[field.key].prev;
          const vCurr = draft[field.key].curr;
          const hasMissing = vPrev.trim() === "" || vCurr.trim() === "";
          return `
            <tr class="border-b border-[#E5ECF2] hover:bg-[#F8FAFC] transition-colors">
              <td class="py-2 px-3 text-[#1F2933]">${escapeHtml(field.label)}</td>
              <td class="py-2 px-3 text-right">
                <input
                  type="text"
                  inputmode="decimal"
                  value="${escapeHtml(vPrev)}"
                  placeholder="Missing"
                  data-key="${field.key}"
                  data-slot="prev"
                  aria-label="${escapeHtml(field.label)} ${escapeHtml(displayPrev)}"
                  class="w-32 px-2.5 py-1 text-right font-mono-num text-[0.85rem] border border-[#BCCCDC] rounded-sm bg-white focus-visible:outline-2 focus-visible:outline-[#1E6091]"
                />
              </td>
              <td class="py-2 px-3 text-right">
                <input
                  type="text"
                  inputmode="decimal"
                  value="${escapeHtml(vCurr)}"
                  placeholder="Missing"
                  data-key="${field.key}"
                  data-slot="curr"
                  aria-label="${escapeHtml(field.label)} ${escapeHtml(displayCurr)}"
                  class="w-32 px-2.5 py-1 text-right font-mono-num text-[0.85rem] border border-[#BCCCDC] rounded-sm bg-white focus-visible:outline-2 focus-visible:outline-[#1E6091]"
                />
              </td>
              <td class="py-2 px-3 text-[0.8rem]" data-status="${field.key}">
                ${
                  hasMissing
                    ? `<span class="text-[#92400E] font-semibold">Missing</span>`
                    : `<span class="text-[#166534] font-medium">Ready</span>`
                }
              </td>
            </tr>
          `;
        })
        .join("");

      return `
        <div>
          <h2 class="text-[1.05rem] font-semibold text-[#102A43] pb-2 border-b border-[#D9E2EC]">
            ${escapeHtml(group.title)}
          </h2>
          <div class="overflow-x-auto">
            <table class="w-full border-collapse text-[0.875rem]">
              <thead>
                <tr class="border-b border-[#D9E2EC] bg-[#F8FAFC] text-[#102A43]">
                  <th class="py-2.5 px-3 text-left font-semibold">Line Item</th>
                  <th class="py-2.5 px-3 text-right font-semibold w-40" data-header="prev">${escapeHtml(displayPrev)}</th>
                  <th class="py-2.5 px-3 text-right font-semibold w-40" data-header="curr">${escapeHtml(displayCurr)}</th>
                  <th class="py-2.5 px-3 text-left font-semibold w-28">Status</th>
                </tr>
              </thead>
              <tbody>${rowsHtml}</tbody>
            </table>
          </div>
        </div>
      `;
    }).join("");

    container.innerHTML = `
      <section class="max-w-[1200px] mx-auto px-4 sm:px-6 py-8">
        <div class="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
          <div>
            <h1 class="text-[1.563rem] font-bold text-[#102A43]">Verify Financial Data</h1>
            <p class="mt-1 text-[0.95rem] text-[#52606D] max-w-2xl">
              ${escapeHtml(sourceLabel)} &middot; Extracted ${foundCount} of ${totalFields} values. Missing fields remain blank and are never assumed to be zero.
            </p>
          </div>
          <button
            type="button"
            id="btn-back"
            class="px-4 py-2 text-[0.85rem] font-semibold bg-white border border-[#BCCCDC] text-[#102A43] rounded-sm hover:bg-[#F0F4F8] cursor-pointer whitespace-nowrap shrink-0 self-start sm:self-auto"
          >
            Back to Upload
          </button>
        </div>

        ${errorHtml}
        ${warningsHtml}
        ${missingHtml}

        <div class="bg-white border border-[#D9E2EC] rounded-md p-5 sm:p-6">
          <div class="flex flex-wrap items-center gap-4 pb-5 border-b border-[#D9E2EC]">
            <div class="flex items-center gap-2">
              <label for="financial-unit" class="text-[0.85rem] font-semibold text-[#102A43]">Unit:</label>
              <input
                id="financial-unit"
                type="text"
                value="${escapeHtml(unit)}"
                placeholder="e.g. Rs. million"
                class="w-40 px-3 py-1.5 text-[0.85rem] border border-[#BCCCDC] rounded-sm text-[#1F2933] focus-visible:outline-2 focus-visible:outline-[#1E6091]"
              />
            </div>

            <div class="flex items-center gap-2">
              <label for="year-prev" class="text-[0.85rem] font-semibold text-[#102A43]">Earlier Year:</label>
              <input
                id="year-prev"
                type="text"
                value="${escapeHtml(years.prev)}"
                placeholder="e.g. 2023"
                class="w-28 px-3 py-1.5 text-[0.85rem] font-mono-num border border-[#BCCCDC] rounded-sm text-[#1F2933] focus-visible:outline-2 focus-visible:outline-[#1E6091]"
              />
            </div>

            <div class="flex items-center gap-2">
              <label for="year-curr" class="text-[0.85rem] font-semibold text-[#102A43]">Later Year:</label>
              <input
                id="year-curr"
                type="text"
                value="${escapeHtml(years.curr)}"
                placeholder="e.g. 2024"
                class="w-28 px-3 py-1.5 text-[0.85rem] font-mono-num border border-[#BCCCDC] rounded-sm text-[#1F2933] focus-visible:outline-2 focus-visible:outline-[#1E6091]"
              />
            </div>

            ${rawToggleHtml}
          </div>

          ${rawPanelsHtml}

          <div class="space-y-8 mt-6">${tablesHtml}</div>

          <div class="mt-8 pt-5 border-t border-[#D9E2EC] flex flex-col sm:flex-row sm:items-center gap-4">
            <button
              type="button"
              id="btn-confirm"
              class="px-6 py-2.5 text-[0.9rem] font-semibold bg-[#102A43] text-white rounded-sm hover:bg-[#0B1F33] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E6091] cursor-pointer whitespace-nowrap"
            >
              Confirm Financial Data
            </button>
            <p class="text-[0.825rem] text-[#52606D]">
              Commas, currency symbols, and parentheses such as (45) are accepted. Leave genuinely unavailable items blank rather than entering zero.
            </p>
          </div>
        </div>
      </section>
    `;

    container.querySelector("#btn-back")?.addEventListener("click", onBack);

    container.querySelector("#btn-toggle-raw")?.addEventListener("click", () => {
      showRawText = !showRawText;
      render();
    });

    container.querySelector("#financial-unit")?.addEventListener("input", (e) => {
      unit = e.target.value;
    });

    const syncYearHeaders = () => {
      const prevLabel = years.prev.trim() || "Prior Year";
      const currLabel = years.curr.trim() || "Current Year";
      container.querySelectorAll('[data-header="prev"]').forEach((th) => {
        th.textContent = prevLabel;
      });
      container.querySelectorAll('[data-header="curr"]').forEach((th) => {
        th.textContent = currLabel;
      });
    };

    container.querySelector("#year-prev")?.addEventListener("input", (e) => {
      years.prev = e.target.value;
      syncYearHeaders();
    });

    container.querySelector("#year-curr")?.addEventListener("input", (e) => {
      years.curr = e.target.value;
      syncYearHeaders();
    });

    container.querySelectorAll("input[data-key]").forEach((input) => {
      input.addEventListener("input", () => {
        const key = input.getAttribute("data-key");
        const slot = input.getAttribute("data-slot");
        draft[key][slot] = input.value;
        validationError = null;
        const statusCell = container.querySelector(`[data-status="${key}"]`);
        if (statusCell) {
          const hasMissing = draft[key].prev.trim() === "" || draft[key].curr.trim() === "";
          statusCell.innerHTML = hasMissing
            ? `<span class="text-[#92400E] font-semibold">Missing</span>`
            : `<span class="text-[#166534] font-medium">Ready</span>`;
        }
      });
    });

    container.querySelector("#btn-confirm")?.addEventListener("click", () => {
      const cleaned = {};
      const invalidEntries = [];
      const cleanYears = {
        prev: years.prev.trim() || "Prior Year",
        curr: years.curr.trim() || "Current Year",
      };

      for (const group of STATEMENT_GROUPS) {
        for (const field of group.fields) {
          const resPrev = parseNumberWithValidation(draft[field.key].prev);
          const resCurr = parseNumberWithValidation(draft[field.key].curr);
          if (resPrev.invalid) {
            invalidEntries.push(`${field.label} ${cleanYears.prev} ('${draft[field.key].prev}')`);
          }
          if (resCurr.invalid) {
            invalidEntries.push(`${field.label} ${cleanYears.curr} ('${draft[field.key].curr}')`);
          }
          cleaned[field.key] = { prev: resPrev.value, curr: resCurr.value };
        }
      }

      if (invalidEntries.length > 0) {
        validationError = `Please correct invalid numerical entries before continuing: ${invalidEntries.join(", ")}.`;
        render();
        window.scrollTo({ top: 0, behavior: "smooth" });
        return;
      }

      validationError = null;
      onConfirm(cleaned, unit.trim() || "units", cleanYears);
    });
  }

  render();
}
