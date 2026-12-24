import "./index.css";
import { extractFromStatementFiles } from "./lib/extraction.js";
import { buildDashboardResult, getSampleFinancialData } from "./lib/financials.js";
import { mountUploadView } from "./views/uploadView.js";
import { mountVerifyView } from "./views/verifyView.js";
import { mountDashboardView } from "./views/dashboardView.js";
import { mountChatbotPanel } from "./views/chatbotView.js";

const state = {
  view: "upload",
  isProcessing: false,
  draftData: null,
  draftUnit: "Rs. million",
  draftYears: { prev: "Prior Year", curr: "Current Year" },
  sourceLabel: "",
  foundCount: 0,
  totalFields: 50,
  missingFields: [],
  warnings: [],
  rawText: null,
  activeData: null,
  activeDashboard: null,
};

const root = document.getElementById("root");

function setView(nextView) {
  state.view = nextView;
  renderApp();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

async function handleExtract(income, balance, cashflow) {
  state.isProcessing = true;
  renderApp();
  try {
    const result = await extractFromStatementFiles(income, balance, cashflow);
    state.draftData = result.data;
    state.draftUnit = result.unit;
    state.draftYears = result.years;
    state.sourceLabel = "Extracted from uploaded statement files";
    state.foundCount = result.foundCount;
    state.totalFields = result.totalFields;
    state.missingFields = result.missingFields;
    state.warnings = result.warnings;
    state.rawText = result.rawText;
    setView("verify");
  } finally {
    state.isProcessing = false;
  }
}

function handleLoadSample() {
  const sample = getSampleFinancialData();
  state.draftData = sample.data;
  state.draftUnit = sample.unit;
  state.draftYears = sample.years;
  state.sourceLabel = "Sample dataset loaded for testing";
  state.foundCount = 50;
  state.totalFields = 50;
  state.missingFields = [];
  state.warnings = [];
  state.rawText = null;
  setView("verify");
}

function handleConfirmData(cleanedData, unit, years) {
  const computed = buildDashboardResult(cleanedData, unit, years);
  state.activeData = cleanedData;
  state.activeDashboard = computed;
  state.draftData = cleanedData;
  state.draftUnit = unit;
  state.draftYears = years;
  setView("dashboard");
}

function renderApp() {
  const navItems = [
    { id: "upload", label: "Upload", enabled: true },
    { id: "dashboard", label: "Dashboard", enabled: Boolean(state.activeDashboard) },
    { id: "chatbot", label: "Chatbot", enabled: Boolean(state.activeDashboard) },
  ];

  const desktopNav = navItems
    .map((item) => {
      const isActive = state.view === item.id || (state.view === "verify" && item.id === "upload");
      return `
        <button
          type="button"
          data-nav="${item.id}"
          ${item.enabled ? "" : "disabled"}
          class="text-[0.875rem] font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
            isActive
              ? "text-white underline underline-offset-8 decoration-2"
              : "text-[#D9E2EC] hover:text-white"
          }"
        >
          ${item.label}
        </button>
      `;
    })
    .join("");

  const mobileNav = navItems
    .map((item) => {
      const isActive = state.view === item.id || (state.view === "verify" && item.id === "upload");
      return `
        <button
          type="button"
          data-nav="${item.id}"
          ${item.enabled ? "" : "disabled"}
          class="text-[0.825rem] font-medium whitespace-nowrap shrink-0 disabled:opacity-45 ${
            isActive ? "text-white underline underline-offset-4" : "text-[#D9E2EC]"
          }"
        >
          ${item.label}
        </button>
      `;
    })
    .join("");

  root.innerHTML = `
    <div class="min-h-screen flex flex-col bg-[#F4F6F8] text-[#1F2933]">
      <header class="bg-[#102A43] text-white border-b border-[#243B53]">
        <div class="max-w-[1200px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4 md:gap-8">
          <button
            type="button"
            id="brand-home"
            class="text-[1.05rem] sm:text-[1.15rem] font-display font-bold tracking-tight text-white whitespace-nowrap shrink-0 cursor-pointer"
          >
            Financial Statement Analyzer
          </button>
          <nav class="hidden md:flex items-center gap-6" aria-label="Main navigation">${desktopNav}</nav>
        </div>
        <nav class="md:hidden border-t border-[#243B53] px-4 py-2 flex items-center gap-5 overflow-x-auto" aria-label="Mobile navigation">
          ${mobileNav}
        </nav>
      </header>
      <main class="flex-1" id="app-main"></main>
    </div>
  `;

  root.querySelector("#brand-home")?.addEventListener("click", () => setView("upload"));

  root.querySelectorAll("[data-nav]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const target = btn.getAttribute("data-nav");
      const found = navItems.find((i) => i.id === target);
      if (found && found.enabled) setView(target);
    });
  });

  const mainEl = root.querySelector("#app-main");

  if (state.view === "upload") {
    mountUploadView(mainEl, {
      isProcessing: state.isProcessing,
      onExtract: handleExtract,
      onLoadSample: handleLoadSample,
    });
  } else if (state.view === "verify" && state.draftData) {
    mountVerifyView(mainEl, {
      initialData: state.draftData,
      initialUnit: state.draftUnit,
      initialYears: state.draftYears,
      sourceLabel: state.sourceLabel,
      foundCount: state.foundCount,
      totalFields: state.totalFields,
      missingFields: state.missingFields,
      warnings: state.warnings,
      rawText: state.rawText,
      onConfirm: handleConfirmData,
      onBack: () => setView("upload"),
    });
  } else if (state.view === "dashboard" && state.activeData && state.activeDashboard) {
    mountDashboardView(mainEl, {
      data: state.activeData,
      dashboard: state.activeDashboard,
      onEditFigures: () => setView("verify"),
    });
  } else if (state.view === "chatbot" && state.activeData && state.activeDashboard) {
    mainEl.innerHTML = `
      <section class="max-w-[900px] mx-auto px-4 sm:px-6 py-8">
        <h1 class="text-[1.563rem] font-bold text-[#102A43] mb-5">Financial Statement Chatbot</h1>
        <div id="standalone-chatbot"></div>
      </section>
    `;
    const slot = mainEl.querySelector("#standalone-chatbot");
    if (slot) {
      mountChatbotPanel(slot, {
        data: state.activeData,
        ratios: state.activeDashboard.ratios,
        unit: state.activeDashboard.unit,
        years: state.activeDashboard.years,
      });
    }
  }
}

renderApp();
