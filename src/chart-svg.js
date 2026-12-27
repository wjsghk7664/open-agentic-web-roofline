/**
 * Tufte inline SVG charts for Roofline Web Agent (ATELIER SILICON palette)
 */

export function renderRooflineSvg(d) {
  const W = 620;
  const H = 240;
  const PAD = { top: 24, right: 20, bottom: 36, left: 52 };
  const PW = W - PAD.left - PAD.right;
  const PH = H - PAD.top - PAD.bottom;

  const LX_MIN = -0.3;
  const LX_MAX = 3.5;
  const LY_MIN = 0.0;
  const LY_MAX = 4.4;

  const mapX = (ai) => {
    const lx = Math.min(LX_MAX, Math.max(LX_MIN, Math.log10(Math.max(0.5, ai))));
    return PAD.left + ((lx - LX_MIN) / (LX_MAX - LX_MIN)) * PW;
  };
  const mapY = (tf) => {
    const ly = Math.min(LY_MAX, Math.max(LY_MIN, Math.log10(Math.max(1, tf))));
    return PAD.top + PH - ((ly - LY_MIN) / (LY_MAX - LY_MIN)) * PH;
  };

  const xMinVal = 10 ** LX_MIN;
  const xMaxVal = 10 ** LX_MAX;
  const yStart = Math.min(d.effective_tflops, (d.effective_bw_gbs * xMinVal) / 1000);

  const x0 = mapX(xMinVal);
  const y0 = mapY(yStart);
  const xR = mapX(d.ridge_point_flop_per_byte);
  const yR = mapY(d.effective_tflops);
  const xEnd = mapX(xMaxVal);

  const xTicks = [1, 10, 100, 1000]
    .map((t) => {
      const x = mapX(t);
      return `<line x1="${x}" x2="${x}" y1="${PAD.top}" y2="${PAD.top + PH}" stroke="var(--hairline)" stroke-width="1"/>
      <text x="${x}" y="${PAD.top + PH + 15}" text-anchor="middle" fill="var(--ink-3)" font-size="10" font-family="var(--font-mono)">${t}</text>`;
    })
    .join('');

  const yTicks = [1, 10, 100, 1000, 10000]
    .map((t) => {
      const y = mapY(t);
      return `<line x1="${PAD.left}" x2="${PAD.left + PW}" y1="${y}" y2="${y}" stroke="var(--hairline)" stroke-width="1"/>
      <text x="${PAD.left - 8}" y="${y + 3}" text-anchor="end" fill="var(--ink-3)" font-size="10" font-family="var(--font-mono)">${t >= 1000 ? `${t / 1000}k` : t}</text>`;
    })
    .join('');

  const markerBlock = d.fits_in_vram
    ? `<circle cx="${mapX(d.decode_ai_flop_per_byte)}" cy="${mapY(d.decode_achievable_tflops)}" r="5.5" fill="var(--accent)" stroke="var(--surface-0)" stroke-width="1.5"/>
       <text x="${mapX(d.decode_ai_flop_per_byte) + 8}" y="${mapY(d.decode_achievable_tflops) + 4}" fill="var(--accent)" font-size="10" font-weight="600" font-family="var(--font-mono)">DECODE (${d.decode_ai_flop_per_byte} FLOP/B · ${d.decode_total_tok_per_sec} tok/s)</text>
       <rect x="${mapX(d.prefill_ai_flop_per_byte) - 4}" y="${mapY(d.prefill_achievable_tflops) - 4}" width="8" height="8" fill="var(--ok)" stroke="var(--surface-0)" stroke-width="1.5"/>
       <text x="${PAD.left + PW - 6}" y="${Math.min(mapY(d.prefill_achievable_tflops) + 16, PAD.top + PH - 6)}" text-anchor="end" fill="var(--ok)" font-size="10" font-weight="600" font-family="var(--font-mono)">PREFILL (${d.prefill_tok_per_sec} tok/s)</text>`
    : `<text x="${PAD.left + PW / 2}" y="${PAD.top + PH / 2}" text-anchor="middle" fill="var(--crit)" font-size="12" font-weight="600" font-family="var(--font-mono)">OOM — ${d.vram_used_gib} / ${d.vram_total_gib} GiB</text>`;

  return `<svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="Log-Log Roofline Ridge-Point Chart" style="display:block">
    ${xTicks}${yTicks}
    <line x1="${PAD.left}" x2="${PAD.left}" y1="${PAD.top}" y2="${PAD.top + PH}" stroke="var(--hairline-strong)" stroke-width="1"/>
    <line x1="${PAD.left}" x2="${PAD.left + PW}" y1="${PAD.top + PH}" y2="${PAD.top + PH}" stroke="var(--hairline-strong)" stroke-width="1"/>
    <polyline fill="none" stroke="var(--ink-1)" stroke-width="2" points="${x0},${y0} ${xR},${yR} ${xEnd},${yR}"/>
    <line x1="${xR}" x2="${xR}" y1="${yR}" y2="${PAD.top + PH}" stroke="var(--hairline-strong)" stroke-width="1" stroke-dasharray="3 3"/>
    <circle cx="${xR}" cy="${yR}" r="3.5" fill="var(--ink-1)"/>
    <text x="${Math.min(xR + 6, PAD.left + PW - 135)}" y="${Math.max(yR - 8, PAD.top + 10)}" fill="var(--ink-1)" font-size="10" font-family="var(--font-mono)">RIDGE ${d.ridge_point_flop_per_byte} FLOP/B · ${d.effective_tflops} TF</text>
    ${markerBlock}
    <text x="${PAD.left + PW / 2}" y="${H - 6}" text-anchor="middle" fill="var(--ink-2)" font-size="10" font-family="var(--font-mono)">ARITHMETIC INTENSITY (FLOP / BYTE · LOG10)</text>
  </svg>`;
}

export function renderTcoSvg(d) {
  const W = 620;
  const H = 230;
  const PAD = { top: 22, right: 92, bottom: 34, left: 60 };
  const PW = W - PAD.left - PAD.right;
  const PH = H - PAD.top - PAD.bottom;

  const maxY = Math.max(d.aws_36m_usd, d.onprem_36m_usd, 1000) * 1.1;
  const xM = (m) => PAD.left + (m / 36) * PW;
  const yU = (u) => PAD.top + PH - (u / maxY) * PH;
  const fmt = (v) => (v >= 1000 ? `$${Math.round(v).toLocaleString('en-US')}` : `$${Math.round(v)}`);

  const awsPts = d.curve.map((p) => `${xM(p.month).toFixed(1)},${yU(p.aws_usd).toFixed(1)}`).join(' ');
  const premPts = d.curve.map((p) => `${xM(p.month).toFixed(1)},${yU(p.onprem_usd).toFixed(1)}`).join(' ');

  const xTicks = [0, 6, 12, 18, 24, 30, 36]
    .map((m) => `<line x1="${xM(m)}" x2="${xM(m)}" y1="${PAD.top}" y2="${PAD.top + PH}" stroke="var(--hairline)" stroke-width="1"/>
      <text x="${xM(m)}" y="${PAD.top + PH + 15}" text-anchor="middle" fill="var(--ink-3)" font-size="10" font-family="var(--font-mono)">M${m}</text>`)
    .join('');

  const yTicks = [0, 0.5, 1]
    .map((f) => {
      const val = maxY * f;
      return `<line x1="${PAD.left}" x2="${PAD.left + PW}" y1="${yU(val)}" y2="${yU(val)}" stroke="var(--hairline)" stroke-width="1"/>
        <text x="${PAD.left - 8}" y="${yU(val) + 3}" text-anchor="end" fill="var(--ink-3)" font-size="10" font-family="var(--font-mono)">${fmt(val)}</text>`;
    })
    .join('');

  let pbBlock = '';
  if (d.payback_months !== null) {
    const px = xM(d.payback_months);
    const py = yU(d.aws_monthly_usd * d.payback_months);
    pbBlock = `<line x1="${px}" x2="${px}" y1="${py}" y2="${PAD.top + PH}" stroke="var(--ok)" stroke-width="1.2" stroke-dasharray="3 3"/>
      <circle cx="${px}" cy="${py}" r="5" fill="var(--ok)" stroke="var(--surface-0)" stroke-width="1.5"/>
      <text x="${Math.min(px + 6, PAD.left + PW - 100)}" y="${Math.max(py - 8, PAD.top + 12)}" fill="var(--ok)" font-size="10" font-weight="600" font-family="var(--font-mono)">PAYBACK M${d.payback_months}</text>`;
  }

  return `<svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="36-Month TCO Break-Even Curve" style="display:block">
    ${xTicks}${yTicks}
    <line x1="${PAD.left}" x2="${PAD.left}" y1="${PAD.top}" y2="${PAD.top + PH}" stroke="var(--hairline-strong)" stroke-width="1"/>
    <line x1="${PAD.left}" x2="${PAD.left + PW}" y1="${PAD.top + PH}" y2="${PAD.top + PH}" stroke="var(--hairline-strong)" stroke-width="1"/>
    <polyline fill="none" stroke="var(--accent)" stroke-width="2.2" points="${awsPts}"/>
    <text x="${PAD.left + PW + 6}" y="${yU(d.aws_36m_usd) + 3}" fill="var(--accent)" font-size="10" font-weight="600" font-family="var(--font-mono)">AWS ${fmt(d.aws_36m_usd)}</text>
    <polyline fill="none" stroke="var(--ink-1)" stroke-width="2.2" points="${premPts}"/>
    <text x="${PAD.left + PW + 6}" y="${yU(d.onprem_36m_usd) + 3}" fill="var(--ink-1)" font-size="10" font-weight="600" font-family="var(--font-mono)">PREM ${fmt(d.onprem_36m_usd)}</text>
    ${pbBlock}
  </svg>`;
}
