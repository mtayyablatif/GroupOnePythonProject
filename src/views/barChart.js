import { escapeHtml } from "../lib/constants.js";

export function renderBarChart({
  title,
  yLabel,
  prevLabel,
  currLabel,
  data,
  formatValue = (val) => val.toFixed(1),
}) {
  const validData = data.filter((d) => d.prev !== null || d.curr !== null);

  if (validData.length === 0) {
    return `
      <div class="border border-[#D9E2EC] bg-white rounded-md p-5">
        <h4 class="text-[1rem] font-semibold text-[#102A43] mb-2">${escapeHtml(title)}</h4>
        <div class="h-[220px] flex items-center justify-center border border-dashed border-[#D9E2EC] bg-[#F8FAFC] text-[0.8rem] text-[#52606D] px-4 text-center">
          Chart unavailable because the required ${escapeHtml(prevLabel)} and ${escapeHtml(currLabel)} figures are missing.
        </div>
      </div>
    `;
  }

  const width = 560;
  const height = 270;
  const padLeft = 58;
  const padRight = 18;
  const padTop = 36;
  const padBottom = 46;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const allValues = validData.flatMap((d) => [d.prev ?? 0, d.curr ?? 0]);
  const rawMax = Math.max(0, ...allValues);
  const rawMin = Math.min(0, ...allValues);
  const span = rawMax - rawMin || 1;
  const yMax = rawMax > 0 ? rawMax + span * 0.16 : 0;
  const yMin = rawMin < 0 ? rawMin - span * 0.16 : 0;
  const range = yMax - yMin || 1;

  const yToSvg = (val) => padTop + ((yMax - val) / range) * plotH;
  const zeroY = yToSvg(0);

  const ticks = 4;
  let tickLines = "";
  for (let i = 0; i <= ticks; i++) {
    const tv = yMin + (range * i) / ticks;
    const y = yToSvg(tv);
    const tickText =
      Math.abs(tv) >= 1000
        ? `${(tv / 1000).toFixed(1)}k`
        : Number.isInteger(tv)
          ? tv.toString()
          : tv.toFixed(1);
    tickLines += `
      <g>
        <line x1="${padLeft}" y1="${y}" x2="${width - padRight}" y2="${y}" stroke="#CBD5E1" stroke-width="0.8" stroke-dasharray="3,3" />
        <text x="${padLeft - 8}" y="${y + 4}" text-anchor="end" font-size="10.5" fill="#52606D" font-family="IBM Plex Mono, monospace">${escapeHtml(tickText)}</text>
      </g>
    `;
  }

  const groupW = plotW / validData.length;
  const barW = Math.min(38, Math.max(16, groupW * 0.28));
  const barGap = 4;

  let barsSvg = "";
  validData.forEach((d, idx) => {
    const centerX = padLeft + groupW * idx + groupW / 2;
    const xPrev = centerX - barW - barGap / 2;
    const xCurr = centerX + barGap / 2;

    const valPrev = d.prev ?? 0;
    const valCurr = d.curr ?? 0;

    const yPrev = valPrev >= 0 ? yToSvg(valPrev) : zeroY;
    const hPrev = Math.abs(yToSvg(valPrev) - zeroY);

    const yCurr = valCurr >= 0 ? yToSvg(valCurr) : zeroY;
    const hCurr = Math.abs(yToSvg(valCurr) - zeroY);

    const labelYPrev = valPrev >= 0 ? yPrev - 5 : yPrev + hPrev + 11;
    const labelYCurr = valCurr >= 0 ? yCurr - 5 : yCurr + hCurr + 11;

    barsSvg += `<g>`;
    if (d.prev !== null) {
      barsSvg += `
        <rect x="${xPrev}" y="${yPrev}" width="${barW}" height="${Math.max(hPrev, 1)}" fill="#94A3B8" />
        <text x="${xPrev + barW / 2}" y="${labelYPrev}" text-anchor="middle" font-size="9.5" fill="#475569" font-family="IBM Plex Mono, monospace">${escapeHtml(formatValue(d.prev))}</text>
      `;
    }
    if (d.curr !== null) {
      barsSvg += `
        <rect x="${xCurr}" y="${yCurr}" width="${barW}" height="${Math.max(hCurr, 1)}" fill="#102A43" />
        <text x="${xCurr + barW / 2}" y="${labelYCurr}" text-anchor="middle" font-size="9.5" fill="#102A43" font-weight="600" font-family="IBM Plex Mono, monospace">${escapeHtml(formatValue(d.curr))}</text>
      `;
    }
    barsSvg += `
      <text x="${centerX}" y="${height - 20}" text-anchor="middle" font-size="11" fill="#334155" font-family="Public Sans, sans-serif">${escapeHtml(d.label)}</text>
    </g>`;
  });

  return `
    <div class="border border-[#D9E2EC] bg-white rounded-md p-5">
      <div class="flex items-center justify-between gap-4 mb-2">
        <h4 class="text-[1rem] font-semibold text-[#102A43]">${escapeHtml(title)}</h4>
        <div class="flex items-center gap-3 text-[0.8rem] text-[#52606D] shrink-0">
          <span class="flex items-center gap-1.5 whitespace-nowrap">
            <span class="inline-block w-3 h-2.5 bg-[#94A3B8]" aria-hidden="true"></span>
            ${escapeHtml(prevLabel)}
          </span>
          <span class="flex items-center gap-1.5 whitespace-nowrap">
            <span class="inline-block w-3 h-2.5 bg-[#102A43]" aria-hidden="true"></span>
            ${escapeHtml(currLabel)}
          </span>
        </div>
      </div>

      <svg viewBox="0 0 ${width} ${height}" class="w-full h-auto block" role="img" aria-label="${escapeHtml(title)}">
        ${tickLines}
        <line x1="${padLeft}" y1="${padTop}" x2="${padLeft}" y2="${height - padBottom}" stroke="#BCCCDC" stroke-width="1" />
        <line x1="${padLeft}" y1="${zeroY}" x2="${width - padRight}" y2="${zeroY}" stroke="#64748B" stroke-width="1" />
        <text x="${padLeft}" y="16" font-size="10.5" fill="#52606D" font-family="Public Sans, sans-serif">${escapeHtml(yLabel)}</text>
        ${barsSvg}
      </svg>
    </div>
  `;
}
