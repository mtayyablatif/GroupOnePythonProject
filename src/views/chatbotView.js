import { answerFinancialQuestion } from "../lib/chatbot.js";
import { escapeHtml } from "../lib/constants.js";

export function mountChatbotPanel(container, { data, ratios, unit, years, compact = false }) {
  const messages = [
    {
      role: "bot",
      text: `Ask me about revenue, profit after tax, total assets, total equity, cash flows, or ratios such as current ratio, ROE, and debt-to-equity for ${years.prev} or ${years.curr}.`,
    },
  ];

  container.innerHTML = `
    <div class="bg-white border border-[#D9E2EC] rounded-md p-5 sm:p-6">
      <div class="mb-4">
        <h3 class="text-[1.15rem] font-semibold text-[#102A43]">Financial Q&amp;A Chatbot</h3>
      </div>

      <div
        data-chat-list
        class="overflow-y-auto border border-[#D9E2EC] bg-[#F8FAFC] rounded-sm p-4 flex flex-col gap-3 ${
          compact ? "h-[260px]" : "h-[360px]"
        }"
      ></div>

      <form data-chat-form class="mt-3 flex flex-col sm:flex-row gap-2.5">
        <input
          type="text"
          data-chat-input
          placeholder="e.g. What was the profit after tax in ${escapeHtml(years.curr)}?"
          aria-label="Ask a financial question"
          class="flex-1 px-3 py-2 text-[0.875rem] border border-[#BCCCDC] rounded-sm bg-white text-[#1F2933] focus-visible:outline-2 focus-visible:outline-[#1E6091]"
        />
        <button
          type="submit"
          class="px-5 py-2 text-[0.875rem] font-semibold bg-[#102A43] text-white rounded-sm hover:bg-[#0B1F33] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E6091] cursor-pointer whitespace-nowrap shrink-0"
        >
          Send Message
        </button>
      </form>
    </div>
  `;

  const listEl = container.querySelector("[data-chat-list]");
  const formEl = container.querySelector("[data-chat-form]");
  const inputEl = container.querySelector("[data-chat-input]");

  function appendMessage(msg) {
    const bubble = document.createElement("div");
    bubble.className =
      msg.role === "user"
        ? "max-w-[85%] px-3.5 py-2.5 rounded-sm text-[0.875rem] leading-relaxed self-end bg-[#102A43] text-white"
        : "max-w-[85%] px-3.5 py-2.5 rounded-sm text-[0.875rem] leading-relaxed self-start bg-white border border-[#D9E2EC] text-[#1F2933]";
    bubble.textContent = msg.text;
    listEl.appendChild(bubble);
    listEl.scrollTop = listEl.scrollHeight;
  }

  messages.forEach(appendMessage);

  formEl.addEventListener("submit", (e) => {
    e.preventDefault();
    const trimmed = inputEl.value.trim();
    if (!trimmed) return;
    const reply = answerFinancialQuestion(trimmed, data, ratios, unit, years);
    appendMessage({ role: "user", text: trimmed });
    appendMessage({ role: "bot", text: reply });
    inputEl.value = "";
  });
}
