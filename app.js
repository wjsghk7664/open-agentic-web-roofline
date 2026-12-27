import {
  HARDWARE_PROFILES,
  MODEL_PROFILES,
  SAMPLE_INPUTS,
  TARIFFS,
} from './src/site-actions.js';
import {
  PROVIDER_PRESETS,
  assertPeerPolicyAllowed,
  detectProviderFromKey,
  requestExternalEgressConsent,
  runFrontMan,
} from './src/wwaw-runtime.js';
import { renderRooflineSvg, renderTcoSvg } from './src/chart-svg.js';

const state = {
  tab: 'agent',
  uiState: 'LOADING',
  theme: 'dark',
  activeAction: 'calculate_vram_roofline',
  manifest: null,
  wellKnownManifest: null,
  network: null,
  mcp: null,
  manifestParity: false,
  lastRun: null,
  chatHistory: [],
  policyTestLog: null,
  errorMessage: 'Failed to fetch WWAW static artifacts (simulated diagnostic recovery state).',
  // BYOK state lives strictly in RAM — never persisted to localStorage/sessionStorage
  byok: {
    mode: 'deterministic_local',
    provider: 'openai-compatible',
    endpoint: PROVIDER_PRESETS['openai-compatible'].defaultEndpoint,
    model: PROVIDER_PRESETS['openai-compatible'].defaultModel,
    apiKey: '',
    consentGrantedForSession: false,
  },
  // Form drafts per Site Action
  forms: {
    calculate_vram_roofline: {
      hardware_id: 'onprem-rtx-5090',
      gpu_count: 1,
      model_id: 'qwen-2.5-32b',
      weight_bits: 4.5,
      kv_precision: 'FP16',
      context_length: 8192,
      concurrency: 4,
    },
    audit_nvidia_smi_snapshot: {
      host_label: 'rented-node-4418',
      csv_text: SAMPLE_INPUTS.smiFail,
    },
    decode_nvrm_xid: {
      log_text: SAMPLE_INPUTS.xidFatal,
    },
    compare_cloud_tco: {
      aws_hardware_id: 'aws-g5-xlarge',
      onprem_hardware_id: 'onprem-rtx-5090',
      gpu_count: 4,
      utilization_pct: 65,
      tariff_region: 'US_INDUSTRIAL',
      pue: 1.35,
      aws_savings_discount_pct: 20,
    },
  },
};

const appRoot = document.getElementById('appRoot');
const policyBadge = document.getElementById('policyBadge');
const modeSummary = document.getElementById('modeSummary');
const themeToggle = document.getElementById('themeToggle');

// Explicit Consent Card Modal controller
function openConsentModal(details) {
  return new Promise((resolve) => {
    const backdrop = document.getElementById('consentBackdrop');
    document.getElementById('consentOrigin').textContent = `${details.method} ${details.origin}`;
    document.getElementById('consentPurpose').textContent = details.purpose;
    document.getElementById('consentPayload').textContent = details.payloadPreview;
    document.getElementById('consentPrivacy').textContent = details.privacyNotice;
    backdrop.classList.remove('hidden');

    const cleanup = (answer) => {
      backdrop.classList.add('hidden');
      approveBtn.removeEventListener('click', onApprove);
      denyBtn.removeEventListener('click', onDeny);
      resolve(answer);
    };
    const onApprove = () => cleanup(true);
    const onDeny = () => cleanup(false);

    const approveBtn = document.getElementById('consentApprove');
    const denyBtn = document.getElementById('consentDeny');
    approveBtn.addEventListener('click', onApprove);
    denyBtn.addEventListener('click', onDeny);
  });
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function updateTopChrome() {
  document.documentElement.setAttribute('data-sig', 'silicon');
  document.documentElement.setAttribute('data-mode', state.theme);
  themeToggle.textContent = state.theme === 'dark' ? 'Stone Light' : 'Carbon Dark';

  document.querySelectorAll('.tab-btn').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.tab === state.tab);
  });
  document.querySelectorAll('.state-pill').forEach((pill) => {
    pill.classList.toggle('active', pill.dataset.state === state.uiState);
  });

  const peerMode = state.manifest?.peer_policy?.mode || 'closed';
  policyBadge.textContent = `PEER_POLICY: ${peerMode.toUpperCase()}`;
  modeSummary.textContent =
    state.byok.mode === 'byok'
      ? `BYOK CLIENT ROUTER (${state.byok.provider.toUpperCase()} · RAM-ONLY KEY · CONSENT GATED)`
      : 'ZERO-KEY DETERMINISTIC LOCAL TOOL MODE (0 EXTERNAL CALLS)';
}

function renderActionForm() {
  const act = state.activeAction;
  const f = state.forms[act];

  if (act === 'calculate_vram_roofline') {
    const hwOptions = Object.values(HARDWARE_PROFILES)
      .map(
        (h) =>
          `<option value="${h.id}" ${h.id === f.hardware_id ? 'selected' : ''}>${escapeHtml(h.label)} (${h.vramGiB}G · ${h.bwGBs} GB/s)</option>`
      )
      .join('');
    const modelOptions = Object.values(MODEL_PROFILES)
      .map(
        (m) =>
          `<option value="${m.id}" ${m.id === f.model_id ? 'selected' : ''}>${escapeHtml(m.name)}</option>`
      )
      .join('');

    return `<div class="form-grid">
      <label class="field full"><span class="field-label">Hardware Target</span>
        <select id="f_hardware_id" class="select">${hwOptions}</select>
      </label>
      <label class="field full"><span class="field-label">Model Architecture (Dense / MoE)</span>
        <select id="f_model_id" class="select">${modelOptions}</select>
      </label>
      <label class="field"><span class="field-label">GPU Count</span>
        <input id="f_gpu_count" class="input tabular" type="number" min="1" max="16" value="${f.gpu_count}"/>
      </label>
      <label class="field"><span class="field-label">Weight Bits (bpw)</span>
        <input id="f_weight_bits" class="input tabular" type="number" step="0.5" min="2" max="16" value="${f.weight_bits}"/>
      </label>
      <label class="field"><span class="field-label">KV Cache Precision</span>
        <select id="f_kv_precision" class="select">
          ${['FP16', 'INT8', 'INT4'].map((p) => `<option value="${p}" ${p === f.kv_precision ? 'selected' : ''}>${p}</option>`).join('')}
        </select>
      </label>
      <label class="field"><span class="field-label">Concurrency (C)</span>
        <input id="f_concurrency" class="input tabular" type="number" min="1" max="128" value="${f.concurrency}"/>
      </label>
      <label class="field full"><span class="field-label">Context Length (tokens)</span>
        <select id="f_context_length" class="select">
          ${[2048, 4096, 8192, 16384, 32768, 65536].map((c) => `<option value="${c}" ${c === f.context_length ? 'selected' : ''}>${c.toLocaleString('en-US')} tokens</option>`).join('')}
        </select>
      </label>
    </div>`;
  }

  if (act === 'audit_nvidia_smi_snapshot') {
    return `<div class="form-grid">
      <label class="field full"><span class="field-label">Host Label</span>
        <input id="f_host_label" class="input tabular" value="${escapeHtml(f.host_label)}"/>
      </label>
      <div class="field full" style="flex-direction:row; gap:6px; flex-wrap:wrap">
        <button type="button" class="btn" id="loadSmiPass">Load Healthy H100 CSV</button>
        <button type="button" class="btn" id="loadSmiFail">Load Capped RTX 5090 CSV</button>
      </div>
      <label class="field full"><span class="field-label">nvidia-smi CSV Payload</span>
        <textarea id="f_csv_text" class="textarea">${escapeHtml(f.csv_text)}</textarea>
      </label>
    </div>`;
  }

  if (act === 'decode_nvrm_xid') {
    return `<div class="form-grid">
      <div class="field full" style="flex-direction:row; gap:6px">
        <button type="button" class="btn" id="loadXidSample">Load Fatal Xid 48/64/79 dmesg</button>
      </div>
      <label class="field full"><span class="field-label">Linux dmesg NVRM Log or Xid Codes</span>
        <textarea id="f_log_text" class="textarea">${escapeHtml(f.log_text)}</textarea>
      </label>
    </div>`;
  }

  // compare_cloud_tco
  const awsOpts = Object.values(HARDWARE_PROFILES)
    .filter((h) => h.platform === 'AWS_EC2')
    .map((h) => `<option value="${h.id}" ${h.id === f.aws_hardware_id ? 'selected' : ''}>${escapeHtml(h.label)}</option>`)
    .join('');
  const premOpts = Object.values(HARDWARE_PROFILES)
    .filter((h) => h.platform === 'ON_PREM')
    .map((h) => `<option value="${h.id}" ${h.id === f.onprem_hardware_id ? 'selected' : ''}>${escapeHtml(h.label)}</option>`)
    .join('');
  const tariffOpts = Object.entries(TARIFFS)
    .map(([k, v]) => `<option value="${k}" ${k === f.tariff_region ? 'selected' : ''}>${escapeHtml(v.label)}</option>`)
    .join('');

  return `<div class="form-grid">
    <label class="field full"><span class="field-label">AWS EC2 Baseline</span>
      <select id="f_aws_hardware_id" class="select">${awsOpts}</select>
    </label>
    <label class="field full"><span class="field-label">On-Prem GPU Baseline</span>
      <select id="f_onprem_hardware_id" class="select">${premOpts}</select>
    </label>
    <label class="field"><span class="field-label">Fleet GPUs</span>
      <input id="f_tco_gpus" class="input tabular" type="number" min="1" max="16" value="${f.gpu_count}"/>
    </label>
    <label class="field"><span class="field-label">Utilization (%)</span>
      <input id="f_util_pct" class="input tabular" type="number" min="10" max="100" value="${f.utilization_pct}"/>
    </label>
    <label class="field full"><span class="field-label">Regional Power Tariff</span>
      <select id="f_tariff_region" class="select">${tariffOpts}</select>
    </label>
    <label class="field"><span class="field-label">Facility PUE</span>
      <input id="f_pue" class="input tabular" type="number" step="0.05" min="1.05" max="2.2" value="${f.pue}"/>
    </label>
    <label class="field"><span class="field-label">AWS Savings (%)</span>
      <input id="f_discount" class="input tabular" type="number" min="0" max="60" value="${f.aws_savings_discount_pct}"/>
    </label>
  </div>`;
}

function renderResultPanel(run) {
  if (!run) {
    return `<div class="well">
      <span class="coord">READY //</span>
      <p style="margin:6px 0 0; color:var(--ink-2)">Submit a prompt to <code>roofline_frontman</code> or run any of the four declarative Site Actions on the right.</p>
    </div>`;
  }

  const d = run.result;
  let kpis = '';
  let visual = '';

  if (run.action === 'calculate_vram_roofline') {
    kpis = `<div class="kpi-grid">
      <div class="kpi-cell"><div class="kpi-label">VRAM Used</div><div class="kpi-val">${d.vram_used_gib} / ${d.vram_total_gib}G</div><div class="kpi-sub">${d.fits_in_vram ? `Headroom +${d.vram_headroom_gib}G` : 'OOM EXCEEDED'}</div></div>
      <div class="kpi-cell"><div class="kpi-label">Decode Ceiling</div><div class="kpi-val">${d.fits_in_vram ? d.decode_total_tok_per_sec : 'OOM'}</div><div class="kpi-sub">${d.decode_per_user_tok_per_sec} tok/s/user · ${d.decode_bottleneck}</div></div>
      <div class="kpi-cell"><div class="kpi-label">Prefill / TTFT</div><div class="kpi-val">${d.fits_in_vram ? d.prefill_tok_per_sec : 'OOM'}</div><div class="kpi-sub">tok/s · ${d.ttft_ms} ms TTFT</div></div>
      <div class="kpi-cell"><div class="kpi-label">Ridge Point</div><div class="kpi-val">${d.ridge_point_flop_per_byte}</div><div class="kpi-sub">FLOP/B · ${d.effective_bw_gbs} GB/s</div></div>
    </div>`;
    visual = `<div class="well">${renderRooflineSvg(d)}</div>`;
  } else if (run.action === 'compare_cloud_tco') {
    kpis = `<div class="kpi-grid">
      <div class="kpi-cell"><div class="kpi-label">AWS 36M TCO</div><div class="kpi-val">$${d.aws_36m_usd.toLocaleString('en-US')}</div><div class="kpi-sub">$${d.aws_monthly_usd.toLocaleString('en-US')}/mo</div></div>
      <div class="kpi-cell"><div class="kpi-label">On-Prem 36M</div><div class="kpi-val">$${d.onprem_36m_usd.toLocaleString('en-US')}</div><div class="kpi-sub">CapEx $${d.onprem_capex_usd.toLocaleString('en-US')}</div></div>
      <div class="kpi-cell"><div class="kpi-label">Payback Month</div><div class="kpi-val">${d.payback_months !== null ? `M${d.payback_months}` : '>36M'}</div><div class="kpi-sub">Power $${d.onprem_monthly_power_usd}/mo</div></div>
      <div class="kpi-cell"><div class="kpi-label">36M Net Delta</div><div class="kpi-val">${d.delta_36m_usd >= 0 ? `+$${d.delta_36m_usd.toLocaleString('en-US')}` : `-$${Math.abs(d.delta_36m_usd).toLocaleString('en-US')}`}</div><div class="kpi-sub">${d.delta_36m_usd >= 0 ? 'On-prem savings' : 'AWS savings'}</div></div>
    </div>`;
    visual = `<div class="well">${renderTcoSvg(d)}</div>`;
  } else if (run.action === 'audit_nvidia_smi_snapshot' || run.action === 'decode_nvrm_xid') {
    const items = run.action === 'audit_nvidia_smi_snapshot' ? d.findings : d.events;
    const verdictCls = d.verdict === 'PASS' ? 'badge-ok' : d.verdict === 'WARN' ? 'badge-warn' : 'badge-crit';
    kpis = `<div class="well" style="display:flex; justify-content:space-between; align-items:center; gap:10px">
      <span style="font-weight:600">${escapeHtml(d.summary)}</span>
      <span class="badge ${verdictCls}">${d.verdict}</span>
    </div>`;
    visual = items.length
      ? items
          .map(
            (it) => `<div class="well" style="border-left:3px solid ${
              it.severity === 'FATAL' || it.severity === 'CRITICAL'
                ? 'var(--crit)'
                : it.severity === 'WARN'
                  ? 'var(--warn)'
                  : 'var(--blue-side)'
            }">
              <div style="display:flex; justify-content:space-between; gap:8px; margin-bottom:4px">
                <strong>${escapeHtml(it.title)}</strong>
                <span class="badge ${it.severity === 'FATAL' || it.severity === 'CRITICAL' ? 'badge-crit' : 'badge-warn'}">${escapeHtml(it.severity)}</span>
              </div>
              <div style="font-size:12px; color:var(--ink-2); margin-bottom:6px">${escapeHtml(it.detail || it.meaning || '')}</div>
              <div class="tabular" style="font-size:11px; background:var(--surface-0); padding:6px 8px; border:1px solid var(--hairline)">ACTION: ${escapeHtml(it.runbook)}</div>
            </div>`
          )
          .join('')
      : `<div class="well" style="border-left:3px solid var(--ok)">All deterministic hardware gate checks passed cleanly.</div>`;
  }

  const traceHtml = run.trace
    .map(
      (t) => `<div class="trace-step"><strong>STEP 0${t.step} · ${escapeHtml(t.agent)}</strong> — ${escapeHtml(t.detail)}</div>`
    )
    .join('');

  const historyHtml = state.chatHistory.length
    ? `<div class="chat-log" aria-label="Agent Conversation Log">
        ${state.chatHistory
          .map(
            (turn) => `<div class="chat-turn">
              <div class="chat-user"><span class="coord">VISITOR //</span> ${escapeHtml(turn.query)}</div>
              <div class="chat-reply"><span class="coord">${escapeHtml(turn.routed_agent.toUpperCase())} //</span> ${escapeHtml(turn.summary)}</div>
            </div>`
          )
          .join('')}
      </div>`
    : '';

  return `
    ${historyHtml}
    <div class="well" style="border-left:3px solid var(--accent)">
      <div style="display:flex; justify-content:space-between; gap:8px; margin-bottom:6px; flex-wrap:wrap">
        <span class="coord">ROOFLINE_FRONTMAN // RESPONSE</span>
        <span class="badge badge-muted">${escapeHtml(run.llm_status)} · ${escapeHtml(run.routed_agent)}</span>
      </div>
      <div style="font-size:13px">${escapeHtml(run.summary)}</div>
    </div>
    ${kpis}
    ${visual}
    <div class="kpi-label" style="margin-bottom:6px">MULTI-AGENT DELEGATION TRACE</div>
    <div class="trace-list">${traceHtml}</div>
    <div class="kpi-label" style="margin-bottom:6px">STRUCTURED SITE ACTION JSON OUTPUT</div>
    <pre class="pre-json">${escapeHtml(JSON.stringify(d, null, 2))}</pre>
  `;
}

function renderAgentTab() {
  const actionsMeta = [
    { id: 'calculate_vram_roofline', agent: 'vram_physicist', desc: 'VRAM + Ridge Point + Tok/s' },
    { id: 'audit_nvidia_smi_snapshot', agent: 'gpu_gate_auditor', desc: 'TDP + Slowdown + PCIe Gate' },
    { id: 'decode_nvrm_xid', agent: 'gpu_gate_auditor', desc: 'dmesg Xid Severity & Runbook' },
    { id: 'compare_cloud_tco', agent: 'vram_physicist', desc: '36M AWS vs On-Prem Payback' },
  ];

  return `<div class="matrix">
    <section class="pane">
      <div class="pane-head">
        <h2 class="pane-title"><span class="coord">01 //</span> Front-Man Router &amp; Live Output</h2>
        <span class="badge badge-accent">AGENT: ROOFLINE_FRONTMAN</span>
      </div>
      <div class="key-bar">
        <span class="coord">BYOK KEY //</span>
        <input
          id="inlineByokKey"
          class="input tabular"
          type="password"
          data-agent-check="key"
          value="${escapeHtml(state.byok.apiKey)}"
          placeholder="Optional BYOK API key (OpenAI / Otari / Gemini / Anthropic — RAM only)"
          aria-label="BYOK API Key"
        />
        <button type="button" id="inlineByokSave" class="btn" data-agent-check="key-save">Apply Key</button>
      </div>
      <form id="frontmanForm" class="prompt-bar">
        <input
          id="promptInput"
          class="input"
          data-agent-check="input"
          placeholder="Ask roofline_frontman (e.g. 'DeepSeek-R1 671B on p5.48xlarge', 'Decode Xid 79 and 48', 'Compare 36m TCO KEPCO')..."
          aria-label="Message roofline_frontman"
        />
        <button type="submit" id="promptSendBtn" class="btn btn-accent" data-agent-check="send">Route Prompt</button>
      </form>
      <div id="resultMount">${renderResultPanel(state.lastRun)}</div>
    </section>

    <aside class="pane recessed">
      <div class="pane-head">
        <h3 class="pane-title"><span class="coord">ACTIONS //</span> 4 Declarative Site Actions</h3>
        <span class="badge badge-ok">ZERO-KEY READY</span>
      </div>
      <div class="action-tabs">
        ${actionsMeta
          .map(
            (a) => `<button type="button" class="action-pill ${state.activeAction === a.id ? 'active' : ''}" data-action="${a.id}">
              <code>${a.id}</code>
              <span>${a.agent} · ${a.desc}</span>
            </button>`
          )
          .join('')}
      </div>
      <div id="actionFormMount">${renderActionForm()}</div>
      <div style="margin-top:12px; display:flex; gap:8px">
        <button type="button" id="runActionBtn" class="btn btn-accent">Execute Site Action</button>
      </div>
    </aside>
  </div>`;
}

function renderByokTab() {
  const providerOpts = Object.entries(PROVIDER_PRESETS)
    .map(
      ([k, v]) => `<option value="${k}" ${k === state.byok.provider ? 'selected' : ''}>${escapeHtml(v.label)}</option>`
    )
    .join('');

  return `<div class="matrix">
    <section class="pane">
      <div class="pane-head">
        <h2 class="pane-title"><span class="coord">02 //</span> BYOK Client-Side LLM Router</h2>
        <span class="badge badge-ok">KEY IN RAM ONLY</span>
      </div>
      <p style="margin-top:0; color:var(--ink-2)">
        This static WWAW site runs with zero backend server. By default, <strong>Zero-Key Deterministic Local Tool Mode</strong> executes every Site Action locally without any external network call. Switch to BYOK mode below to synthesize responses with your own API key held strictly in browser memory.
      </p>
      <div class="form-grid" style="margin-top:14px">
        <label class="field full"><span class="field-label">Execution Mode</span>
          <select id="byokMode" class="select">
            <option value="deterministic_local" ${state.byok.mode === 'deterministic_local' ? 'selected' : ''}>Zero-Key Deterministic Local Mode (Recommended Default)</option>
            <option value="byok" ${state.byok.mode === 'byok' ? 'selected' : ''}>BYOK Client-Side LLM Synthesis (Consent-Gated)</option>
          </select>
        </label>
        <label class="field full"><span class="field-label">LLM Provider</span>
          <select id="byokProvider" class="select">${providerOpts}</select>
        </label>
        <label class="field full"><span class="field-label">Endpoint URL</span>
          <input id="byokEndpoint" class="input tabular" value="${escapeHtml(state.byok.endpoint)}"/>
        </label>
        <label class="field"><span class="field-label">Model Identifier</span>
          <input id="byokModel" class="input tabular" value="${escapeHtml(state.byok.model)}"/>
        </label>
        <label class="field"><span class="field-label">API Key (Volatile Browser RAM Only)</span>
          <input id="byokKey" class="input tabular" type="password" value="${escapeHtml(state.byok.apiKey)}" placeholder="Never persisted to storage"/>
        </label>
      </div>
      <div style="display:flex; gap:8px; margin-top:14px; flex-wrap:wrap">
        <button type="button" id="saveByokBtn" class="btn btn-accent">Apply In-Memory Settings</button>
        <button type="button" id="clearByokKeyBtn" class="btn">Wipe Key from RAM</button>
      </div>
    </section>

    <aside class="pane recessed">
      <div class="pane-head">
        <h3 class="pane-title"><span class="coord">SECURITY //</span> Live Policy &amp; Consent Tests</h3>
      </div>
      <p style="margin-top:0; font-size:12.5px; color:var(--ink-2)">
        Verify both WWAW v0.3 browser security invariants interactively without needing external credentials:
      </p>
      <div style="display:flex; flex-direction:column; gap:8px; margin-bottom:14px">
        <button type="button" id="testConsentModalBtn" class="btn btn-accent">
          1. Preview Explicit Consent Card Modal
        </button>
        <button type="button" id="testClosedPeerBtn" class="btn">
          2. Test Closed peer_policy Origin Block
        </button>
      </div>
      <div class="kpi-label" style="margin-bottom:6px">SECURITY VERIFICATION LOG</div>
      <pre class="pre-json">${escapeHtml(
        state.policyTestLog ||
          'Click either security test above to verify Consent Gate approval/denial and closed peer_policy enforcement.'
      )}</pre>
    </aside>
  </div>`;
}

function renderArtifactsTab() {
  return `<div class="matrix">
    <section class="pane">
      <div class="pane-head">
        <h2 class="pane-title"><span class="coord">03 //</span> WWAW v0.3 Manifest &amp; Network Graph</h2>
        <span class="badge ${state.manifestParity ? 'badge-ok' : 'badge-crit'}">
          .WELL-KNOWN PARITY: ${state.manifestParity ? 'VERIFIED' : 'MISMATCH'}
        </span>
      </div>
      <div class="kpi-label" style="margin-bottom:6px">ROOT /agent-manifest.json</div>
      <pre class="pre-json" style="margin-bottom:14px">${escapeHtml(JSON.stringify(state.manifest, null, 2))}</pre>
      <div class="kpi-label" style="margin-bottom:6px">NETWORK /networks/roofline-advisor.network.json</div>
      <pre class="pre-json">${escapeHtml(JSON.stringify(state.network, null, 2))}</pre>
    </section>

    <aside class="pane recessed">
      <div class="pane-head">
        <h3 class="pane-title"><span class="coord">MCP //</span> Static Browser MCP Bridge</h3>
        <span class="badge badge-ok">NO SERVER</span>
      </div>
      <div class="kpi-label" style="margin-bottom:6px">/agent-mcp.json</div>
      <pre class="pre-json" style="max-height:540px">${escapeHtml(JSON.stringify(state.mcp, null, 2))}</pre>
    </aside>
  </div>`;
}

function render() {
  updateTopChrome();

  if (state.uiState === 'LOADING') {
    appRoot.innerHTML = `<div class="state-panel">
      <span class="coord">STATE // LOADING</span>
      <p style="color:var(--ink-2)">Fetching WWAW v0.3 manifests and validating agent graph...</p>
      <div class="skeleton-block"></div>
      <div class="skeleton-line" style="width:82%"></div>
      <div class="skeleton-line" style="width:64%"></div>
    </div>`;
    return;
  }

  if (state.uiState === 'EMPTY') {
    appRoot.innerHTML = `<div class="state-panel">
      <span class="coord">STATE // EMPTY SESSION</span>
      <h2 class="pane-title" style="margin:8px 0">No Site Actions Executed Yet</h2>
      <p style="color:var(--ink-2); max-width:540px">Run any declarative local Site Action or submit a prompt to <code>roofline_frontman</code> with zero API keys required.</p>
      <button type="button" id="emptyStartBtn" class="btn btn-accent">Run Reference Roofline Action</button>
    </div>`;
    document.getElementById('emptyStartBtn').addEventListener('click', () => {
      state.uiState = 'LIVE';
      executeCurrentAction();
    });
    return;
  }

  if (state.uiState === 'ERROR') {
    appRoot.innerHTML = `<div class="state-panel" role="alert">
      <span class="coord" style="color:var(--crit)">STATE // DIAGNOSTIC FAULT</span>
      <h2 class="pane-title" style="margin:8px 0">Runtime Fault Detected</h2>
      <pre class="pre-json" style="border-left:3px solid var(--crit); margin-bottom:14px">${escapeHtml(state.errorMessage)}</pre>
      <button type="button" id="recoverBtn" class="btn btn-accent">Recover &amp; Resume Live Agent</button>
    </div>`;
    document.getElementById('recoverBtn').addEventListener('click', () => {
      state.uiState = 'LIVE';
      render();
    });
    return;
  }

  if (state.tab === 'agent') {
    appRoot.innerHTML = renderAgentTab();
    bindAgentEvents();
  } else if (state.tab === 'byok') {
    appRoot.innerHTML = renderByokTab();
    bindByokEvents();
  } else {
    appRoot.innerHTML = renderArtifactsTab();
  }
}

function syncActiveActionFormToState() {
  const act = state.activeAction;
  const f = state.forms[act];
  if (act === 'calculate_vram_roofline') {
    f.hardware_id = document.getElementById('f_hardware_id')?.value || f.hardware_id;
    f.model_id = document.getElementById('f_model_id')?.value || f.model_id;
    f.gpu_count = Number(document.getElementById('f_gpu_count')?.value || f.gpu_count);
    f.weight_bits = Number(document.getElementById('f_weight_bits')?.value || f.weight_bits);
    f.kv_precision = document.getElementById('f_kv_precision')?.value || f.kv_precision;
    f.context_length = Number(document.getElementById('f_context_length')?.value || f.context_length);
    f.concurrency = Number(document.getElementById('f_concurrency')?.value || f.concurrency);
  } else if (act === 'audit_nvidia_smi_snapshot') {
    f.host_label = document.getElementById('f_host_label')?.value || f.host_label;
    f.csv_text = document.getElementById('f_csv_text')?.value || '';
  } else if (act === 'decode_nvrm_xid') {
    f.log_text = document.getElementById('f_log_text')?.value || '';
  } else if (act === 'compare_cloud_tco') {
    f.aws_hardware_id = document.getElementById('f_aws_hardware_id')?.value || f.aws_hardware_id;
    f.onprem_hardware_id = document.getElementById('f_onprem_hardware_id')?.value || f.onprem_hardware_id;
    f.gpu_count = Number(document.getElementById('f_tco_gpus')?.value || f.gpu_count);
    f.utilization_pct = Number(document.getElementById('f_util_pct')?.value || f.utilization_pct);
    f.tariff_region = document.getElementById('f_tariff_region')?.value || f.tariff_region;
    f.pue = Number(document.getElementById('f_pue')?.value || f.pue);
    f.aws_savings_discount_pct = Number(document.getElementById('f_discount')?.value || f.aws_savings_discount_pct);
  }
}

async function executeCurrentAction() {
  state.lastRun = await runFrontMan({
    action: state.activeAction,
    params: state.forms[state.activeAction],
    network: state.network,
    byokConfig: state.byok,
    consentHandler: openConsentModal,
  });
  state.uiState = 'LIVE';
  render();
}

function applyInlineByokKey(rawKey) {
  const key = String(rawKey || '').trim();
  state.byok.apiKey = key;
  if (key) {
    const detected = detectProviderFromKey(key);
    const provider = detected || state.byok.provider || 'openai-compatible';
    const preset = PROVIDER_PRESETS[provider] || PROVIDER_PRESETS['openai-compatible'];
    state.byok.provider = provider;
    state.byok.endpoint = preset.defaultEndpoint;
    state.byok.model = preset.defaultModel;
    state.byok.mode = 'byok';
    state.byok.consentGrantedForSession = true;
  } else {
    state.byok.mode = 'deterministic_local';
    state.byok.consentGrantedForSession = false;
  }
  updateTopChrome();
}

function bindAgentEvents() {
  document.getElementById('inlineByokSave')?.addEventListener('click', () => {
    const val = document.getElementById('inlineByokKey')?.value || '';
    applyInlineByokKey(val);
    state.policyTestLog = state.byok.apiKey
      ? `BYOK router enabled in volatile RAM: provider=${state.byok.provider}, endpoint=${state.byok.endpoint}, model=${state.byok.model}.`
      : 'Cleared BYOK key; reverted to Zero-Key Deterministic Local Mode.';
  });

  document.getElementById('inlineByokKey')?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      applyInlineByokKey(e.target.value);
    }
  });

  document.getElementById('frontmanForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const inputEl = document.getElementById('promptInput');
    const q = inputEl?.value?.trim();
    if (!q) return;
    if (inputEl) inputEl.value = '';
    const inlineKey = document.getElementById('inlineByokKey')?.value?.trim() || '';
    if (inlineKey && inlineKey !== state.byok.apiKey) {
      applyInlineByokKey(inlineKey);
    }
    state.lastRun = await runFrontMan({
      query: q,
      network: state.network,
      byokConfig: state.byok,
      consentHandler: openConsentModal,
    });
    state.chatHistory.push({
      query: q,
      routed_agent: state.lastRun.routed_agent,
      action: state.lastRun.action,
      summary: state.lastRun.summary,
      llm_status: state.lastRun.llm_status,
    });
    state.activeAction = state.lastRun.action;
    render();
  });

  document.querySelectorAll('.action-pill').forEach((btn) => {
    btn.addEventListener('click', () => {
      syncActiveActionFormToState();
      state.activeAction = btn.dataset.action;
      render();
    });
  });

  document.getElementById('runActionBtn')?.addEventListener('click', () => {
    syncActiveActionFormToState();
    void executeCurrentAction();
  });

  document.getElementById('loadSmiPass')?.addEventListener('click', () => {
    state.forms.audit_nvidia_smi_snapshot.host_label = 'p5-prod-us-east-01';
    state.forms.audit_nvidia_smi_snapshot.csv_text = SAMPLE_INPUTS.smiPass;
    render();
  });
  document.getElementById('loadSmiFail')?.addEventListener('click', () => {
    state.forms.audit_nvidia_smi_snapshot.host_label = 'rented-node-4418';
    state.forms.audit_nvidia_smi_snapshot.csv_text = SAMPLE_INPUTS.smiFail;
    render();
  });
  document.getElementById('loadXidSample')?.addEventListener('click', () => {
    state.forms.decode_nvrm_xid.log_text = SAMPLE_INPUTS.xidFatal;
    render();
  });
}

function bindByokEvents() {
  document.getElementById('byokProvider')?.addEventListener('change', (e) => {
    const p = e.target.value;
    const preset = PROVIDER_PRESETS[p];
    state.byok.provider = p;
    state.byok.endpoint = preset.defaultEndpoint;
    state.byok.model = preset.defaultModel;
    render();
  });

  document.getElementById('saveByokBtn')?.addEventListener('click', () => {
    state.byok.mode = document.getElementById('byokMode').value;
    state.byok.provider = document.getElementById('byokProvider').value;
    state.byok.endpoint = document.getElementById('byokEndpoint').value.trim();
    state.byok.model = document.getElementById('byokModel').value.trim();
    state.byok.apiKey = document.getElementById('byokKey').value;
    state.byok.consentGrantedForSession = Boolean(state.byok.apiKey && state.byok.mode === 'byok');
    state.policyTestLog = `Updated client router in browser RAM: mode=${state.byok.mode}, provider=${state.byok.provider}, key_present=${Boolean(state.byok.apiKey)}. Zero keys written to storage.`;
    render();
  });

  document.getElementById('clearByokKeyBtn')?.addEventListener('click', () => {
    state.byok.apiKey = '';
    state.byok.mode = 'deterministic_local';
    state.byok.consentGrantedForSession = false;
    state.policyTestLog = 'Wiped API key from browser memory and reverted to Zero-Key Deterministic Local Mode.';
    render();
  });

  document.getElementById('testConsentModalBtn')?.addEventListener('click', async () => {
    try {
      const res = await requestExternalEgressConsent({
        targetUrl: state.byok.endpoint,
        method: 'POST',
        provider: state.byok.provider,
        purpose: 'Dry-run verification of WWAW Explicit Consent Gate (no actual fetch sent in preview).',
        payload: { model: state.byok.model, sample: 'calculate_vram_roofline summary', api_key: '[REDACTED]' },
        consentHandler: openConsentModal,
      });
      state.policyTestLog = `CONSENT APPROVED for ${res.origin} (dry-run preview complete — no external request transmitted).`;
    } catch (err) {
      state.policyTestLog = String(err.message || err);
    }
    render();
  });

  document.getElementById('testClosedPeerBtn')?.addEventListener('click', () => {
    try {
      assertPeerPolicyAllowed('https://untrusted-peer.example.org/agent-manifest.json', state.manifest);
      state.policyTestLog = 'Unexpected allow.';
    } catch (err) {
      state.policyTestLog = `ENFORCED CLEANLY:\n${err.message}`;
    }
    render();
  });
}

// Command Palette
const cmdkBackdrop = document.getElementById('cmdkBackdrop');
const cmdkInput = document.getElementById('cmdkInput');
const cmdkList = document.getElementById('cmdkList');

const PALETTE_ITEMS = [
  { label: 'Run Site Action: calculate_vram_roofline', run: () => { state.tab = 'agent'; state.activeAction = 'calculate_vram_roofline'; void executeCurrentAction(); } },
  { label: 'Run Site Action: audit_nvidia_smi_snapshot', run: () => { state.tab = 'agent'; state.activeAction = 'audit_nvidia_smi_snapshot'; void executeCurrentAction(); } },
  { label: 'Run Site Action: decode_nvrm_xid', run: () => { state.tab = 'agent'; state.activeAction = 'decode_nvrm_xid'; void executeCurrentAction(); } },
  { label: 'Run Site Action: compare_cloud_tco', run: () => { state.tab = 'agent'; state.activeAction = 'compare_cloud_tco'; void executeCurrentAction(); } },
  { label: 'Open 02 // BYOK Router & Consent Security Tests', run: () => { state.tab = 'byok'; state.uiState = 'LIVE'; render(); } },
  { label: 'Open 03 // Inspect WWAW Manifest, Network & MCP JSON', run: () => { state.tab = 'artifacts'; state.uiState = 'LIVE'; render(); } },
  { label: 'Toggle ATELIER SILICON Carbon Dark / Stone Light', run: () => { state.theme = state.theme === 'dark' ? 'light' : 'dark'; render(); } },
];

function renderCmdk(filter = '') {
  const q = filter.trim().toLowerCase();
  const list = PALETTE_ITEMS.filter((i) => !q || i.label.toLowerCase().includes(q));
  cmdkList.innerHTML = list
    .map((item, idx) => `<button type="button" class="cmdk-item" data-idx="${idx}"><span>${escapeHtml(item.label)}</span></button>`)
    .join('');
  cmdkList.querySelectorAll('.cmdk-item').forEach((el) => {
    el.addEventListener('click', () => {
      const target = list[Number(el.dataset.idx)];
      cmdkBackdrop.classList.add('hidden');
      target?.run();
    });
  });
}

function openCmdk() {
  cmdkBackdrop.classList.remove('hidden');
  cmdkInput.value = '';
  renderCmdk('');
  setTimeout(() => cmdkInput.focus(), 10);
}

document.getElementById('cmdkOpen').addEventListener('click', openCmdk);
cmdkBackdrop.addEventListener('click', (e) => { if (e.target === cmdkBackdrop) cmdkBackdrop.classList.add('hidden'); });
cmdkInput.addEventListener('input', (e) => renderCmdk(e.target.value));

themeToggle.addEventListener('click', () => {
  state.theme = state.theme === 'dark' ? 'light' : 'dark';
  render();
});

document.querySelectorAll('.tab-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    state.tab = btn.dataset.tab;
    state.uiState = 'LIVE';
    render();
  });
});

document.querySelectorAll('.state-pill').forEach((pill) => {
  pill.addEventListener('click', () => {
    state.uiState = pill.dataset.state;
    render();
  });
});

window.addEventListener('keydown', (e) => {
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
    e.preventDefault();
    if (cmdkBackdrop.classList.contains('hidden')) openCmdk();
    else cmdkBackdrop.classList.add('hidden');
  } else if (e.key === 'Escape' && !cmdkBackdrop.classList.contains('hidden')) {
    cmdkBackdrop.classList.add('hidden');
  }
});

// Bootstrap static WWAW v0.3 artifacts
async function bootstrap() {
  render();
  try {
    const [mRes, wkRes, nRes, mcpRes] = await Promise.all([
      fetch('./agent-manifest.json'),
      fetch('./.well-known/agent-manifest.json'),
      fetch('./networks/roofline-advisor.network.json'),
      fetch('./agent-mcp.json'),
    ]);
    if (!mRes.ok || !nRes.ok || !mcpRes.ok) {
      throw new Error('Could not load static WWAW JSON artifacts over HTTP.');
    }
    state.manifest = await mRes.json();
    state.wellKnownManifest = wkRes.ok ? await wkRes.json() : null;
    state.network = await nRes.json();
    state.mcp = await mcpRes.json();
    state.manifestParity =
      JSON.stringify(state.manifest) === JSON.stringify(state.wellKnownManifest);

    await executeCurrentAction();
  } catch (err) {
    state.errorMessage = err instanceof Error ? err.message : String(err);
    state.uiState = 'ERROR';
    render();
  }
}

void bootstrap();
