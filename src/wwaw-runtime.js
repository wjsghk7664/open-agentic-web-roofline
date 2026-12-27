/**
 * Worldwide Agentic Web (WWAW) MVP Profile v0.3 Browser Runtime
 * - Enforces strict peer_policy ("closed" blocks all cross-origin peer fetches)
 * - Enforces Explicit Consent Card before unconsented external BYOK LLM egress
 * - Keeps user API keys strictly in volatile browser RAM (never persisted to storage)
 * - Sends keys only in provider auth headers (never in URLs or request bodies)
 * - Executes published multi-agent Neuro SAN networks (roofline_frontman -> vram_physicist / gpu_gate_auditor)
 *   with full LLM function-calling tool loops in BYOK mode and zero-key deterministic local execution by default.
 */

import { executeSiteAction, SAMPLE_INPUTS } from './site-actions.js';

export const PROVIDER_PRESETS = {
  'openai-compatible': {
    label: 'OpenAI (/v1/chat/completions)',
    defaultEndpoint: 'https://api.openai.com/v1/chat/completions',
    defaultModel: 'gpt-4o-mini',
    wireFormat: 'openai',
  },
  otari: {
    label: 'Otari (api.otari.ai/api/v1/chat/completions)',
    defaultEndpoint: 'https://api.otari.ai/api/v1/chat/completions',
    defaultModel: 'alibaba/qwen3.8-flash',
    wireFormat: 'openai',
  },
  otari_eu: {
    label: 'Otari EU (eu.api.otari.ai/api/v1/chat/completions)',
    defaultEndpoint: 'https://eu.api.otari.ai/api/v1/chat/completions',
    defaultModel: 'alibaba/qwen3.8-flash',
    wireFormat: 'openai',
  },
  openrouter: {
    label: 'OpenRouter (/api/v1/chat/completions)',
    defaultEndpoint: 'https://openrouter.ai/api/v1/chat/completions',
    defaultModel: 'google/gemma-4-31b-it:free',
    wireFormat: 'openai',
  },
  gemini: {
    label: 'Google Gemini (OpenAI-Compatible Chat Completions)',
    defaultEndpoint: 'https://generativelanguage.googleapis.com/v1beta/openai/chat/completions',
    defaultModel: 'models/gemini-3.8-flash',
    wireFormat: 'openai',
  },
  anthropic: {
    label: 'Anthropic Messages API (/v1/messages)',
    defaultEndpoint: 'https://api.anthropic.com/v1/messages',
    defaultModel: 'claude-sonnet-4-6',
    wireFormat: 'anthropic',
  },
  groq: {
    label: 'Groq (/openai/v1/chat/completions)',
    defaultEndpoint: 'https://api.groq.com/openai/v1/chat/completions',
    defaultModel: 'openai/gpt-oss-120b',
    wireFormat: 'openai',
  },
  huggingface: {
    label: 'Hugging Face Router (/v1/chat/completions)',
    defaultEndpoint: 'https://router.huggingface.co/v1/chat/completions',
    defaultModel: 'Qwen/Qwen2.5-7B-Instruct',
    wireFormat: 'openai',
  },
  'local-ollama': {
    label: 'Local Ollama (http://localhost:11434/v1/chat/completions)',
    defaultEndpoint: 'http://localhost:11434/v1/chat/completions',
    defaultModel: 'qwen2.5:7b',
    wireFormat: 'openai',
  },
};

/**
 * Detect provider preset automatically from standard API key prefixes without modifying the key.
 */
export function detectProviderFromKey(rawKey) {
  const key = String(rawKey || '').trim();
  if (!key) return null;
  if (key.startsWith('otk_v1_eu_')) return 'otari_eu';
  if (key.startsWith('otk_')) return 'otari';
  if (key.startsWith('sk-or-')) return 'openrouter';
  if (key.startsWith('sk-ant-')) return 'anthropic';
  if (key.startsWith('AIza')) return 'gemini';
  if (key.startsWith('hf_')) return 'huggingface';
  if (key.startsWith('gsk_')) return 'groq';
  if (key.startsWith('sk-')) return 'openai-compatible';
  return null;
}

/**
 * Fallback published network structure used only when callers invoke runFrontMan() without
 * passing the fetched networks/roofline-advisor.network.json object.
 */
const DEFAULT_NETWORK = {
  front_man: 'roofline_frontman',
  max_steps: 12,
  tools: [
    {
      name: 'roofline_frontman',
      function: {
        description:
          'Front agent and intent coordinator for Roofline Web Agent. Routes GPU VRAM roofline sizing and 36-month cloud vs. on-prem TCO requests to vram_physicist, and routes nvidia-smi hardware gate audits and NVRM Xid decoding to gpu_gate_auditor.',
        parameters: {
          type: 'object',
          required: ['request'],
          properties: { request: { type: 'string' } },
        },
      },
      instructions:
        'You are roofline_frontman, the front agent of the Roofline Web Agent site. Triage user GPU infrastructure questions and delegate strictly to specialist agents: route VRAM sizing, hardware roofline physics, and 36-month cloud vs. on-prem TCO modeling to vram_physicist; route nvidia-smi CSV audits and Linux dmesg NVRM Xid decoding to gpu_gate_auditor. Report only verified numbers returned by local website_* Site Actions, never fabricate hardware benchmarks, and never contact external peer origins when peer_policy is closed.',
      tools: ['vram_physicist', 'gpu_gate_auditor'],
    },
    {
      name: 'vram_physicist',
      function: {
        description:
          'Computes exact first-principles GPU VRAM allocation (weights, GQA/MLA KV cache, overhead), hardware roofline ridge points, decode/prefill throughput ceilings, and 36-month AWS EC2 vs. on-prem GPU TCO break-even curves.',
        parameters: {
          type: 'object',
          required: ['request'],
          properties: { request: { type: 'string' } },
        },
      },
      instructions:
        'You are vram_physicist, the first-principles GPU VRAM, roofline physics, and TCO specialist. Always call website_calculate_vram_roofline for GPU memory footprints, GQA/MLA KV cache, hardware ridge points, and concurrency scaling, or website_compare_cloud_tco for 36-month AWS EC2 vs. on-prem GPU TCO payback curves. Report exact verified tool outputs and clearly flag OOM conditions without fabricating benchmarks.',
      tools: ['website_calculate_vram_roofline', 'website_compare_cloud_tco'],
    },
    {
      name: 'gpu_gate_auditor',
      function: {
        description:
          'Audits raw nvidia-smi CSV telemetry snapshots against TDP, slowdown, idle power, thermal, and PCIe width gates, and decodes Linux dmesg NVRM Xid kernel error codes into official severity ratings and CLI remediation runbooks.',
        parameters: {
          type: 'object',
          required: ['request'],
          properties: { request: { type: 'string' } },
        },
      },
      instructions:
        'You are gpu_gate_auditor, the hardware gate and NVRM Xid forensics specialist. Always call website_audit_nvidia_smi_snapshot to audit nvidia-smi CSV snapshots for TDP power caps, active clock slowdown flags, idle power anomalies, thermal thresholds, and PCIe lane-width integrity, or website_decode_nvrm_xid to decode Linux dmesg NVRM Xid kernel errors into official severity classifications and actionable CLI remediation commands.',
      tools: ['website_audit_nvidia_smi_snapshot', 'website_decode_nvrm_xid'],
    },
  ],
  site_actions: [
    {
      name: 'calculate_vram_roofline',
      tool_name: 'website_calculate_vram_roofline',
      description: 'Compute exact VRAM allocation, hardware roofline ridge point, decode ceiling, and prefill TTFT.',
      input_schema: {
        type: 'object',
        required: ['hardware_id', 'model_id'],
        properties: {
          hardware_id: { type: 'string', default: 'onprem-rtx-5090' },
          gpu_count: { type: 'integer', default: 1 },
          model_id: { type: 'string', default: 'qwen-2.5-32b' },
          weight_bits: { type: 'number', default: 4.5 },
          kv_precision: { type: 'string', enum: ['FP16', 'INT8', 'INT4'], default: 'FP16' },
          context_length: { type: 'integer', default: 8192 },
          concurrency: { type: 'integer', default: 4 },
        },
      },
    },
    {
      name: 'audit_nvidia_smi_snapshot',
      tool_name: 'website_audit_nvidia_smi_snapshot',
      description: 'Parse nvidia-smi CSV telemetry to enforce hardware gate rules.',
      input_schema: {
        type: 'object',
        required: ['csv_text'],
        properties: {
          csv_text: { type: 'string' },
          host_label: { type: 'string', default: 'unlabeled-host' },
        },
      },
    },
    {
      name: 'decode_nvrm_xid',
      tool_name: 'website_decode_nvrm_xid',
      description: 'Decode Linux dmesg NVRM Xid kernel error lines into severity levels and SRE runbooks.',
      input_schema: {
        type: 'object',
        required: ['log_text'],
        properties: {
          log_text: { type: 'string' },
        },
      },
    },
    {
      name: 'compare_cloud_tco',
      tool_name: 'website_compare_cloud_tco',
      description: 'Simulate 36-month AWS EC2 vs. on-prem GPU TCO and break-even payback month.',
      input_schema: {
        type: 'object',
        required: ['aws_hardware_id', 'onprem_hardware_id'],
        properties: {
          aws_hardware_id: { type: 'string', default: 'aws-g5-xlarge' },
          onprem_hardware_id: { type: 'string', default: 'onprem-rtx-5090' },
          gpu_count: { type: 'integer', default: 4 },
          utilization_pct: { type: 'number', default: 65 },
          tariff_region: { type: 'string', enum: ['US_INDUSTRIAL', 'EU_AVG', 'KR_KEPCO'], default: 'US_INDUSTRIAL' },
          pue: { type: 'number', default: 1.35 },
          aws_savings_discount_pct: { type: 'number', default: 20 },
        },
      },
    },
  ],
};

/**
 * Enforces WWAW manifest peer_policy before any peer agent-site fetch.
 * When peer_policy.mode === "closed", ALL external peer origins are blocked immediately.
 */
export function assertPeerPolicyAllowed(targetUrl, manifest) {
  const policy = manifest?.peer_policy ?? { mode: 'closed', allowed_peers: [] };
  let parsed;
  try {
    parsed = new URL(targetUrl);
  } catch {
    throw new Error(`PEER_POLICY_INVALID_URL: "${targetUrl}" is not a valid absolute URL.`);
  }

  const origin = parsed.origin;
  if (policy.mode === 'closed') {
    throw new Error(
      `PEER_POLICY_BLOCKED: peer_policy.mode is "closed" (allowed_peers: []). Cross-origin peer request to ${origin} was denied before network egress.`
    );
  }

  const allowed = Array.isArray(policy.allowed_peers) ? policy.allowed_peers : [];
  if (policy.mode !== 'open' && !allowed.includes(origin)) {
    throw new Error(
      `PEER_POLICY_BLOCKED: Origin ${origin} is not in allowed_peers [${allowed.join(', ')}].`
    );
  }
  return { allowed: true, origin };
}

/**
 * Explicit Consent Gate: strips credentials from payload preview and awaits user approval.
 */
export async function requestExternalEgressConsent({
  targetUrl,
  method = 'POST',
  purpose,
  provider,
  payload,
  consentHandler,
}) {
  if (typeof consentHandler !== 'function') {
    throw new Error('CONSENT_HANDLER_REQUIRED: External network egress requires an interactive Consent Gate.');
  }

  let origin = targetUrl;
  try {
    origin = new URL(targetUrl).origin;
  } catch {
    // keep raw string if malformed
  }

  const sanitizedPreview = JSON.stringify(payload, null, 2).slice(0, 900);
  const approved = await consentHandler({
    origin,
    targetUrl,
    method,
    provider,
    purpose,
    payloadPreview: sanitizedPreview,
    privacyNotice:
      'Your BYOK API key is held in volatile browser memory only, never persisted to localStorage, never proxied through this static site host, and omitted from this preview.',
  });

  if (!approved) {
    throw new Error(`CONSENT_DENIED: User denied outbound ${method} request to ${origin}.`);
  }
  return { approved: true, origin };
}

/**
 * Infer Site Action from a free-text user prompt for zero-key deterministic frontman routing.
 */
export function inferActionFromPrompt(queryText) {
  const q = String(queryText || '').toLowerCase();
  if (/xid\b|fallen off the bus|double bit|dbe\b|dmesg|nvrm/i.test(q)) {
    return {
      action: 'decode_nvrm_xid',
      params: { log_text: /xid|\d{2,3}/i.test(queryText) ? queryText : SAMPLE_INPUTS.xidFatal },
    };
  }
  if (/nvidia-smi|power\.limit|slowdown|pcie\.link|throttle|csv/i.test(q)) {
    return {
      action: 'audit_nvidia_smi_snapshot',
      params: {
        host_label: 'frontman-prompt-audit',
        csv_text: queryText.includes(',') ? queryText : SAMPLE_INPUTS.smiFail,
      },
    };
  }
  if (/tco|payback|break-even|36-month|36m|tariff|kepco|cost|aws vs/i.test(q)) {
    const region = /kepco|korea|kr\b/i.test(q)
      ? 'KR_KEPCO'
      : /eu\b|europe/i.test(q)
        ? 'EU_AVG'
        : 'US_INDUSTRIAL';
    return {
      action: 'compare_cloud_tco',
      params: {
        aws_hardware_id: /h100|p5/i.test(q) ? 'aws-p5-48xlarge' : 'aws-g5-xlarge',
        onprem_hardware_id: /4090/i.test(q) ? 'onprem-rtx-4090' : 'onprem-rtx-5090',
        gpu_count: /8x|8 gpu/i.test(q) ? 8 : 4,
        utilization_pct: 65,
        tariff_region: region,
        pue: 1.35,
        aws_savings_discount_pct: 20,
      },
    };
  }

  // Default: VRAM & Roofline physics
  const model_id = /deepseek|671b/i.test(q)
    ? 'deepseek-r1-671b'
    : /70b/i.test(q)
      ? 'llama-3.3-70b'
      : /mixtral|8x22/i.test(q)
        ? 'mixtral-8x22b'
        : /30b|a3b|moe/i.test(q)
          ? 'qwen3-30b-a3b'
          : /8b/i.test(q)
            ? 'llama-3.1-8b'
            : 'qwen-2.5-32b';

  const hardware_id = /h100|p5/i.test(q)
    ? 'aws-p5-48xlarge'
    : /a100|p4d/i.test(q)
      ? 'aws-p4d-24xlarge'
      : /b200/i.test(q)
        ? 'onprem-b200-sxm'
        : /g5|a10g/i.test(q)
          ? 'aws-g5-xlarge'
          : /g6|\bl4\b/i.test(q)
            ? 'aws-g6-xlarge'
            : /4090/i.test(q)
              ? 'onprem-rtx-4090'
              : /3090/i.test(q)
                ? 'onprem-rtx-3090'
                : 'onprem-rtx-5090';

  const gpu_count = hardware_id === 'aws-p5-48xlarge' || hardware_id === 'aws-p4d-24xlarge' ? 8 : 1;

  return {
    action: 'calculate_vram_roofline',
    params: {
      hardware_id,
      gpu_count,
      model_id,
      weight_bits: model_id === 'deepseek-r1-671b' ? 4.0 : 4.5,
      kv_precision: /int4/i.test(q) ? 'INT4' : /int8/i.test(q) ? 'INT8' : 'FP16',
      context_length: /32k/i.test(q) ? 32768 : /16k/i.test(q) ? 16384 : 8192,
      concurrency: 4,
    },
  };
}

function summarizeDeterministicResult(action, data) {
  if (action === 'calculate_vram_roofline') {
    if (!data.fits_in_vram) {
      return `OOM on ${data.hardware_label} for ${data.model_name}: needs ${data.vram_used_gib} GiB vs ${data.vram_total_gib} GiB available (headroom ${data.vram_headroom_gib} GiB).`;
    }
    return `${data.hardware_label} running ${data.model_name} (${data.weight_bits} bpw, KV ${data.kv_precision}, C=${data.concurrency}, ctx=${data.context_length}): ${data.vram_used_gib}/${data.vram_total_gib} GiB VRAM used, ridge ${data.ridge_point_flop_per_byte} FLOP/B, decode ceiling ${data.decode_total_tok_per_sec} tok/s (${data.decode_per_user_tok_per_sec} tok/s/user, ${data.decode_bottleneck}-bound), prefill ${data.prefill_tok_per_sec} tok/s (TTFT ${data.ttft_ms} ms).`;
  }
  if (action === 'audit_nvidia_smi_snapshot') {
    return `${data.summary} Findings: ${data.findings.length}.`;
  }
  if (action === 'decode_nvrm_xid') {
    return data.summary;
  }
  if (action === 'compare_cloud_tco') {
    const pb = data.payback_months !== null ? `${data.payback_months} months` : '> 36 months';
    return `36-month TCO (${data.utilization_pct}% util, ${data.tariff_label}): AWS ${data.aws_label} = $${data.aws_36m_usd.toLocaleString('en-US')} vs On-Prem ${data.onprem_label} = $${data.onprem_36m_usd.toLocaleString('en-US')}. Break-even payback: ${pb}.`;
  }
  return 'Site Action completed.';
}

function stripActionPrefix(toolName) {
  return String(toolName || '').replace(/^(?:website_|action:|site_action:|site_action_)/, '');
}

function indexNetwork(rawNetwork) {
  const net = rawNetwork && Array.isArray(rawNetwork.tools) ? rawNetwork : DEFAULT_NETWORK;
  const agents = new Map();
  for (const entry of net.tools) {
    if (entry && typeof entry.name === 'string' && !entry.toolbox && !entry.class) {
      agents.set(entry.name, entry);
    }
  }
  const actionsByTool = new Map();
  const siteActions = Array.isArray(net.site_actions) ? net.site_actions : DEFAULT_NETWORK.site_actions;
  for (const act of siteActions) {
    actionsByTool.set(act.name, act);
    actionsByTool.set(`website_${act.name}`, act);
    if (act.tool_name) actionsByTool.set(act.tool_name, act);
  }
  return {
    frontMan: net.front_man || 'roofline_frontman',
    maxSteps: Number(net.max_steps) > 0 ? Number(net.max_steps) : 12,
    agents,
    actionsByTool,
  };
}

function buildToolSchemasForAgent(agentSpec, indexed) {
  const schemas = [];
  for (const ref of Array.isArray(agentSpec.tools) ? agentSpec.tools : []) {
    if (typeof ref !== 'string') continue;
    if (indexed.agents.has(ref)) {
      const child = indexed.agents.get(ref);
      schemas.push({
        name: child.name,
        description: child.function?.description || child.role || `Delegate to ${child.name}.`,
        parameters: child.function?.parameters || {
          type: 'object',
          properties: { request: { type: 'string', description: 'Delegated request.' } },
          required: ['request'],
        },
      });
    } else if (indexed.actionsByTool.has(ref)) {
      const act = indexed.actionsByTool.get(ref);
      schemas.push({
        name: ref,
        description: act.description || `Execute local Site Action ${act.name}.`,
        parameters: act.input_schema || { type: 'object', properties: {} },
      });
    }
  }
  return schemas;
}

function resolveProviderConfig(byokConfig) {
  const apiKey = String(byokConfig?.apiKey || '');
  const detected = detectProviderFromKey(apiKey);
  const provider = detected || byokConfig?.provider || 'openai-compatible';
  const preset = PROVIDER_PRESETS[provider] || PROVIDER_PRESETS['openai-compatible'];

  // When a key prefix identifies a specific provider (e.g. otk_, sk-ant-, AIza, sk-proj-),
  // prefer that provider's canonical endpoint & model unless the user explicitly customized a matching host.
  const endpoint =
    detected && (!byokConfig?.endpoint || byokConfig.provider !== detected)
      ? preset.defaultEndpoint
      : (byokConfig?.endpoint || preset.defaultEndpoint).trim();
  const model =
    detected && (!byokConfig?.model || byokConfig.provider !== detected)
      ? preset.defaultModel
      : (byokConfig?.model || preset.defaultModel).trim();

  return {
    provider,
    endpoint,
    model,
    apiKey,
    wireFormat: preset.wireFormat || 'openai',
  };
}

async function callModelTurn({ cfg, systemPrompt, messages, tools, fetchImpl }) {
  if (cfg.wireFormat === 'anthropic') {
    const headers = {
      'Content-Type': 'application/json',
      'anthropic-version': '2023-06-01',
      'anthropic-dangerous-direct-browser-access': 'true',
    };
    if (cfg.apiKey) headers['x-api-key'] = cfg.apiKey;

    const body = {
      model: cfg.model,
      max_tokens: 512,
      system: systemPrompt,
      messages,
      ...(tools.length
        ? {
            tools: tools.map((t) => ({
              name: t.name,
              description: t.description,
              input_schema: t.parameters,
            })),
          }
        : {}),
    };
    const res = await fetchImpl(cfg.endpoint, {
      method: 'POST',
      headers,
      body: JSON.stringify(body),
    });
    if (!res.ok) {
      throw new Error(`BYOK provider returned HTTP ${res.status} (${res.statusText}).`);
    }
    const json = await res.json();
    const blocks = Array.isArray(json?.content) ? json.content : [];
    const textParts = blocks.filter((b) => b.type === 'text').map((b) => b.text || '');
    const toolCalls = blocks
      .filter((b) => b.type === 'tool_use')
      .map((b) => ({
        id: b.id || `call_${Date.now()}`,
        name: b.name,
        args: b.input && typeof b.input === 'object' ? b.input : {},
      }));
    return {
      text: textParts.join('\n').trim(),
      toolCalls,
      rawAssistantMessage: { role: 'assistant', content: blocks },
    };
  }

  // OpenAI Chat Completions wire format (used by OpenAI, Otari, OpenRouter, Gemini OpenAI endpoint, Groq, HF, Ollama)
  const headers = { 'Content-Type': 'application/json' };
  if (cfg.apiKey) headers.Authorization = `Bearer ${cfg.apiKey}`;

  const body = {
    model: cfg.model,
    messages: [{ role: 'system', content: systemPrompt }, ...messages],
    ...(tools.length
      ? {
          tools: tools.map((t) => ({
            type: 'function',
            function: {
              name: t.name,
              description: t.description,
              parameters: t.parameters,
            },
          })),
          tool_choice: 'auto',
        }
      : {}),
  };

  const res = await fetchImpl(cfg.endpoint, {
    method: 'POST',
    headers,
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    throw new Error(`BYOK provider returned HTTP ${res.status} (${res.statusText}).`);
  }
  const json = await res.json();
  const msg = json?.choices?.[0]?.message || {};
  const rawCalls = Array.isArray(msg.tool_calls) ? msg.tool_calls : [];
  const toolCalls = rawCalls.map((tc) => {
    let parsedArgs = {};
    const rawArgs = tc?.function?.arguments;
    if (typeof rawArgs === 'string' && rawArgs.trim()) {
      try {
        parsedArgs = JSON.parse(rawArgs);
      } catch {
        parsedArgs = { request: rawArgs };
      }
    } else if (rawArgs && typeof rawArgs === 'object') {
      parsedArgs = rawArgs;
    }
    return {
      id: tc.id || `call_${Date.now()}`,
      name: tc?.function?.name || '',
      args: parsedArgs,
    };
  });

  return {
    text: typeof msg.content === 'string' ? msg.content.trim() : '',
    toolCalls,
    rawAssistantMessage: {
      role: 'assistant',
      content: msg.content ?? null,
      ...(rawCalls.length ? { tool_calls: rawCalls } : {}),
    },
  };
}

/**
 * Execute a published agent from the Neuro SAN network graph using the visitor's BYOK router,
 * including real recursive hand-offs to specialist agents and local deterministic Site Action calls.
 */
async function executePublishedAgentLoop({
  agentName,
  userMessage,
  indexed,
  cfg,
  fetchImpl,
  trace,
  stateRef,
  depth = 0,
}) {
  const agentSpec = indexed.agents.get(agentName);
  if (!agentSpec) {
    return `Unknown agent "${agentName}".`;
  }
  const systemPrompt = String(agentSpec.instructions || '').trim();
  const tools = buildToolSchemasForAgent(agentSpec, indexed);
  const messages = [{ role: 'user', content: userMessage }];
  const maxSteps = Math.min(indexed.maxSteps, 12);

  for (let step = 0; step < maxSteps; step += 1) {
    const turn = await callModelTurn({ cfg, systemPrompt, messages, tools, fetchImpl });

    if (!turn.toolCalls.length) {
      return turn.text || 'Completed.';
    }

    messages.push(turn.rawAssistantMessage);
    const anthropicResults = [];

    for (const tc of turn.toolCalls) {
      let toolOutputText = '';
      if (indexed.agents.has(tc.name) && depth < 3) {
        const delegatedQuery =
          typeof tc.args?.request === 'string' && tc.args.request.trim()
            ? tc.args.request.trim()
            : userMessage;
        trace.push({
          step: trace.length + 1,
          agent: agentName,
          detail: `Delegated to specialist agent \`${tc.name}\` via LLM tool call.`,
        });
        stateRef.routedAgent = tc.name;
        const childReply = await executePublishedAgentLoop({
          agentName: tc.name,
          userMessage: delegatedQuery,
          indexed,
          cfg,
          fetchImpl,
          trace,
          stateRef,
          depth: depth + 1,
        });
        toolOutputText = childReply;
      } else {
        const bareAction = stripActionPrefix(tc.name);
        try {
          const exec = executeSiteAction(bareAction, tc.args || {});
          stateRef.action = bareAction;
          stateRef.params = tc.args || {};
          stateRef.result = exec.data;
          stateRef.routedAgent = exec.owner_agent;
          trace.push({
            step: trace.length + 1,
            agent: agentName,
            detail: `Executed grounded local Site Action \`${tc.name}\` -> \`${bareAction}\` in browser memory.`,
          });
          toolOutputText = JSON.stringify({
            status: 'succeeded',
            action: bareAction,
            owner_agent: exec.owner_agent,
            result: exec.data,
          });
        } catch (err) {
          toolOutputText = `Error from tool ${tc.name}: ${err instanceof Error ? err.message : String(err)}`;
        }
      }

      if (cfg.wireFormat === 'anthropic') {
        anthropicResults.push({
          type: 'tool_result',
          tool_use_id: tc.id,
          content: toolOutputText,
        });
      } else {
        messages.push({
          role: 'tool',
          tool_call_id: tc.id,
          content: toolOutputText,
        });
      }
    }

    if (cfg.wireFormat === 'anthropic') {
      messages.push({ role: 'user', content: anthropicResults });
    }
  }

  return 'Reached max_steps limit for agent turn.';
}

/**
 * Full front-man multi-agent orchestration entry point.
 */
export async function runFrontMan({
  query = '',
  action = null,
  params = null,
  network = null,
  byokConfig = { mode: 'deterministic_local' },
  consentHandler = null,
  fetchImpl = globalThis.fetch,
}) {
  const indexed = indexNetwork(network);

  // BYOK Mode: run the genuine published multi-agent Neuro SAN network over the visitor's LLM router.
  if (byokConfig && byokConfig.mode === 'byok' && !action) {
    const cfg = resolveProviderConfig(byokConfig);
    const trace = [
      {
        step: 1,
        agent: indexed.frontMan,
        detail: `Running published Neuro SAN agent network via BYOK router (${cfg.provider} / ${cfg.model}).`,
      },
    ];
    const stateRef = {
      routedAgent: indexed.frontMan,
      action: null,
      params: null,
      result: null,
    };

    try {
      // Programmatic calls without pre-granted session consent still go through Explicit Consent Gate.
      if (!byokConfig.consentGrantedForSession) {
        await requestExternalEgressConsent({
          targetUrl: cfg.endpoint,
          method: 'POST',
          purpose: `Run published ${indexed.frontMan} multi-agent network via BYOK (${cfg.provider} / ${cfg.model})`,
          provider: cfg.provider,
          payload: {
            model: cfg.model,
            front_man: indexed.frontMan,
            prompt_excerpt: String(query || '').slice(0, 140),
          },
          consentHandler,
        });
      }

      const reply = await executePublishedAgentLoop({
        agentName: indexed.frontMan,
        userMessage: query || 'Use one of your tools to help me.',
        indexed,
        cfg,
        fetchImpl,
        trace,
        stateRef,
      });

      const fallbackResolved = stateRef.action ? null : inferActionFromPrompt(query);
      const finalAction = stateRef.action || fallbackResolved.action;
      const finalResult =
        stateRef.result || executeSiteAction(fallbackResolved.action, fallbackResolved.params).data;

      return {
        routed_agent: stateRef.routedAgent || indexed.frontMan,
        action: finalAction,
        params: stateRef.params || fallbackResolved?.params || {},
        result: finalResult,
        summary: reply,
        llm_status: `BYOK_LIVE (${cfg.provider})`,
        trace,
      };
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      const resolved = inferActionFromPrompt(query);
      const exec = executeSiteAction(resolved.action, resolved.params);
      const llmStatus = msg.startsWith('CONSENT_DENIED') ? 'BYOK_CONSENT_DENIED' : 'BYOK_FALLBACK_LOCAL';
      trace.push({
        step: trace.length + 1,
        agent: indexed.frontMan,
        detail: `${msg} Fell back cleanly to deterministic local Site Action \`${resolved.action}\`.`,
      });
      return {
        routed_agent: exec.owner_agent,
        action: resolved.action,
        params: resolved.params,
        result: exec.data,
        summary: summarizeDeterministicResult(resolved.action, exec.data),
        llm_status: llmStatus,
        trace,
      };
    }
  }

  // Zero-Key Deterministic Local Mode (or direct Site Action form execution)
  const resolved = action ? { action, params: params || {} } : inferActionFromPrompt(query);
  const exec = executeSiteAction(resolved.action, resolved.params);

  const trace = [
    {
      step: 1,
      agent: indexed.frontMan,
      detail: `Classified intent -> delegating \`${resolved.action}\` to \`${exec.owner_agent}\`.`,
    },
    {
      step: 2,
      agent: exec.owner_agent,
      detail: `Executed deterministic local Site Action \`${resolved.action}\` in browser memory (0 external requests).`,
    },
  ];

  let summary = summarizeDeterministicResult(resolved.action, exec.data);
  let llmStatus = 'ZERO_KEY_LOCAL';

  if (byokConfig && byokConfig.mode === 'byok' && action) {
    const cfg = resolveProviderConfig(byokConfig);
    try {
      if (!byokConfig.consentGrantedForSession) {
        await requestExternalEgressConsent({
          targetUrl: cfg.endpoint,
          method: 'POST',
          purpose: `Synthesize verified ${resolved.action} result via BYOK (${cfg.provider} / ${cfg.model})`,
          provider: cfg.provider,
          payload: { model: cfg.model, action: resolved.action, tool_output_keys: Object.keys(exec.data) },
          consentHandler,
        });
      }
      const frontSpec = indexed.agents.get(indexed.frontMan);
      const turn = await callModelTurn({
        cfg,
        systemPrompt: frontSpec?.instructions || DEFAULT_NETWORK.tools[0].instructions,
        messages: [
          {
            role: 'user',
            content: `Summarize these verified local Site Action results for ${resolved.action} in 2 concise sentences:\n${JSON.stringify(exec.data)}`,
          },
        ],
        tools: [],
        fetchImpl,
      });
      if (turn.text) summary = turn.text;
      llmStatus = `BYOK_APPROVED (${cfg.provider})`;
      trace.push({
        step: 3,
        agent: indexed.frontMan,
        detail: `Synthesized verified summary via BYOK (${cfg.provider}).`,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      llmStatus = msg.startsWith('CONSENT_DENIED') ? 'BYOK_CONSENT_DENIED' : 'BYOK_FALLBACK_LOCAL';
      trace.push({
        step: 3,
        agent: indexed.frontMan,
        detail: `${msg} Fell back cleanly to deterministic local summary.`,
      });
    }
  }

  return {
    routed_agent: exec.owner_agent,
    action: resolved.action,
    params: resolved.params,
    result: exec.data,
    summary,
    llm_status: llmStatus,
    trace,
  };
}
