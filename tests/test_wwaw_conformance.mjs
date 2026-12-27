import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  SAMPLE_INPUTS,
  executeSiteAction,
} from '../src/site-actions.js';
import {
  assertPeerPolicyAllowed,
  detectProviderFromKey,
  requestExternalEgressConsent,
  runFrontMan,
} from '../src/wwaw-runtime.js';
import { renderRooflineSvg, renderTcoSvg } from '../src/chart-svg.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

let passed = 0;
let failed = 0;

async function test(name, fn) {
  try {
    await fn();
    console.log(`  PASS  ${name}`);
    passed += 1;
  } catch (err) {
    console.error(`  FAIL  ${name}`);
    console.error(`        ${err instanceof Error ? err.stack || err.message : String(err)}`);
    failed += 1;
  }
}

function readJson(relPath) {
  const full = path.join(ROOT, relPath);
  assert.ok(fs.existsSync(full), `Missing file: ${relPath}`);
  return JSON.parse(fs.readFileSync(full, 'utf8'));
}

console.log('Running WWAW MVP Profile v0.3 Conformance & Runtime Self-Tests...\n');

await test('1. Root agent-manifest.json schema, hocon, llm_router, actions.agentTools, and closed peer_policy', () => {
  const manifest = readJson('agent-manifest.json');
  assert.equal(manifest.spec, 'wwaw-mvp');
  assert.equal(manifest.profile_version, '0.3');
  assert.equal(manifest.front_man, 'roofline_frontman');
  assert.equal(manifest.default_network, 'roofline-advisor');
  assert.ok(Array.isArray(manifest.networks) && manifest.networks.length === 1);
  assert.equal(manifest.networks[0].name, 'roofline-advisor');
  assert.equal(manifest.networks[0].front_man, 'roofline_frontman');
  assert.equal(manifest.networks[0].hocon, 'networks/roofline-advisor.network.json');
  assert.equal(manifest.llm_router.base_url, 'https://api.openai.com/v1');
  assert.equal(manifest.llm_router.mock, false);
  assert.deepEqual(manifest.allowed_peers, []);
  assert.deepEqual(manifest.peer_policy, { mode: 'closed', allowed_peers: [] });
  assert.deepEqual(manifest.actions.agentTools, [
    'calculate_vram_roofline',
    'audit_nvidia_smi_snapshot',
    'decode_nvrm_xid',
    'compare_cloud_tco',
  ]);
  assert.equal(manifest.llm_config.key_storage, 'memory-only');
  assert.equal(manifest.llm_config.require_explicit_consent, true);
  assert.equal(manifest.capabilities.zero_key_local_mode, true);
});

await test('2. Exact parity between /agent-manifest.json and /.well-known/agent-manifest.json', () => {
  const rootRaw = fs.readFileSync(path.join(ROOT, 'agent-manifest.json'), 'utf8');
  const wkRaw = fs.readFileSync(path.join(ROOT, '.well-known/agent-manifest.json'), 'utf8');
  assert.deepEqual(JSON.parse(rootRaw), JSON.parse(wkRaw));
  assert.equal(rootRaw.trim(), wkRaw.trim());
});

await test('3. Cross-file manifest path resolution (hocon network + agent-mcp.json + _headers + LICENSE)', () => {
  const manifest = readJson('agent-manifest.json');
  for (const net of manifest.networks) {
    assert.ok(fs.existsSync(path.join(ROOT, net.hocon)), `Broken network hocon path: ${net.hocon}`);
  }
  assert.ok(fs.existsSync(path.join(ROOT, manifest.mcp.manifest)), `Broken MCP path: ${manifest.mcp.manifest}`);
  const headersRaw = fs.readFileSync(path.join(ROOT, '_headers'), 'utf8');
  assert.match(headersRaw, /Access-Control-Allow-Origin:\s*\*/);
  const licenseRaw = fs.readFileSync(path.join(ROOT, 'LICENSE'), 'utf8');
  assert.match(licenseRaw, /Apache License/);
});

await test('4. Neuro SAN network graph (tools) & MCP bridge 1:1 Site Action schema alignment', () => {
  const net = readJson('networks/roofline-advisor.network.json');
  const mcp = readJson('agent-mcp.json');

  assert.equal(net.front_man, 'roofline_frontman');
  assert.deepEqual(net.peer_policy, { mode: 'closed', allowed_peers: [] });
  assert.ok(Array.isArray(net.tools) && net.tools.length === 7);

  const agents = net.tools.filter((entry) => !entry.toolbox && !entry.class);
  const toolboxes = net.tools.filter((entry) => Boolean(entry.toolbox));

  assert.deepEqual(
    agents.map((a) => a.name),
    ['roofline_frontman', 'vram_physicist', 'gpu_gate_auditor']
  );
  for (const agent of agents) {
    assert.ok(agent.function?.description?.length > 20);
    assert.ok(agent.instructions.length > 100);
    assert.ok(Array.isArray(agent.tools) && agent.tools.length === 2);
  }
  assert.deepEqual(
    toolboxes.map((t) => t.name).sort(),
    [
      'website_audit_nvidia_smi_snapshot',
      'website_calculate_vram_roofline',
      'website_compare_cloud_tco',
      'website_decode_nvrm_xid',
    ]
  );

  const netActions = net.site_actions.map((a) => a.name).sort();
  const mcpTools = mcp.tools.map((t) => t.name).sort();
  assert.deepEqual(netActions, [
    'audit_nvidia_smi_snapshot',
    'calculate_vram_roofline',
    'compare_cloud_tco',
    'decode_nvrm_xid',
  ]);
  assert.deepEqual(netActions, mcpTools);
});

await test('5. Zero broken relative href/src links in index.html', () => {
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  const attrRegex = /(?:href|src)=["'](\.\/[^"']+)["']/g;
  const refs = [];
  let m;
  while ((m = attrRegex.exec(html)) !== null) refs.push(m[1]);
  assert.ok(refs.length >= 3, 'Expected relative local links in index.html');
  for (const rel of refs) {
    const resolved = path.join(ROOT, rel);
    assert.ok(fs.existsSync(resolved), `Broken relative asset link in index.html: ${rel}`);
  }
});

await test('6. Site Action: calculate_vram_roofline (Dense, MoE+MLA, OOM, SVG)', () => {
  const dense = executeSiteAction('calculate_vram_roofline', {
    hardware_id: 'onprem-rtx-5090',
    gpu_count: 1,
    model_id: 'qwen-2.5-32b',
    weight_bits: 4.5,
    kv_precision: 'FP16',
    context_length: 8192,
    concurrency: 4,
  });
  assert.equal(dense.ok, true);
  assert.equal(dense.owner_agent, 'vram_physicist');
  assert.equal(dense.data.fits_in_vram, true);
  assert.ok(dense.data.ridge_point_flop_per_byte > 100);
  assert.ok(dense.data.decode_total_tok_per_sec > 50);
  assert.match(renderRooflineSvg(dense.data), /^<svg /);

  const ds = executeSiteAction('calculate_vram_roofline', {
    hardware_id: 'aws-p5-48xlarge',
    gpu_count: 8,
    model_id: 'deepseek-r1-671b',
    weight_bits: 4.0,
    kv_precision: 'FP16',
    context_length: 16384,
    concurrency: 16,
  });
  assert.equal(ds.data.kv_bytes_per_token, 70272);
  assert.equal(ds.data.fits_in_vram, true);

  const oom = executeSiteAction('calculate_vram_roofline', {
    hardware_id: 'aws-g5-xlarge',
    gpu_count: 1,
    model_id: 'llama-3.3-70b',
    weight_bits: 16.0,
    kv_precision: 'FP16',
    context_length: 8192,
    concurrency: 1,
  });
  assert.equal(oom.data.fits_in_vram, false);
  assert.equal(oom.data.decode_bottleneck, 'OOM');
});

await test('7. Site Action: audit_nvidia_smi_snapshot (PASS & FAIL verdicts)', () => {
  const ok = executeSiteAction('audit_nvidia_smi_snapshot', {
    host_label: 'p5-clean',
    csv_text: SAMPLE_INPUTS.smiPass,
  });
  assert.equal(ok.data.verdict, 'PASS');
  assert.equal(ok.data.findings.length, 0);

  const fail = executeSiteAction('audit_nvidia_smi_snapshot', {
    host_label: 'rented-bad',
    csv_text: SAMPLE_INPUTS.smiFail,
  });
  assert.equal(fail.data.verdict, 'FAIL');
  const codes = fail.data.findings.map((f) => f.code);
  assert.ok(codes.includes('POWER_LIMIT_CAPPED'));
  assert.ok(codes.includes('ACTIVE_THROTTLE_FLAG'));
  assert.ok(codes.includes('PCIE_WIDTH_DEGRADED'));
});

await test('8. Site Action: decode_nvrm_xid (dmesg Xid 48, 64, 79)', () => {
  const res = executeSiteAction('decode_nvrm_xid', {
    log_text: SAMPLE_INPUTS.xidFatal,
  });
  assert.equal(res.owner_agent, 'gpu_gate_auditor');
  assert.equal(res.data.verdict, 'FAIL');
  assert.deepEqual(
    res.data.events.map((e) => e.xid),
    [48, 64, 79]
  );
});

await test('9. Site Action: compare_cloud_tco (36-month curves, payback, SVG)', () => {
  const res = executeSiteAction('compare_cloud_tco', {
    aws_hardware_id: 'aws-g5-xlarge',
    onprem_hardware_id: 'onprem-rtx-5090',
    gpu_count: 4,
    utilization_pct: 70,
    tariff_region: 'KR_KEPCO',
    pue: 1.35,
    aws_savings_discount_pct: 15,
  });
  assert.equal(res.data.curve.length, 37);
  assert.ok(res.data.payback_months !== null && res.data.payback_months < 24);
  assert.match(renderTcoSvg(res.data), /^<svg /);
});

await test('10. Security: closed peer_policy blocks cross-origin peer fetches', () => {
  const manifest = readJson('agent-manifest.json');
  assert.throws(
    () => assertPeerPolicyAllowed('https://peer.example.com/agent-manifest.json', manifest),
    /PEER_POLICY_BLOCKED/
  );
});

await test('11. Security: Explicit Consent Gate enforces Deny & Approve cleanly', async () => {
  await assert.rejects(
    () =>
      requestExternalEgressConsent({
        targetUrl: 'https://api.openai.com/v1/chat/completions',
        method: 'POST',
        provider: 'openai-compatible',
        purpose: 'Test deny',
        payload: { model: 'gpt-4o-mini' },
        consentHandler: async () => false,
      }),
    /CONSENT_DENIED/
  );

  const ok = await requestExternalEgressConsent({
    targetUrl: 'https://api.openai.com/v1/chat/completions',
    method: 'POST',
    provider: 'openai-compatible',
    purpose: 'Test approve',
    payload: { model: 'gpt-4o-mini' },
    consentHandler: async (details) => {
      assert.equal(details.origin, 'https://api.openai.com');
      assert.match(details.privacyNotice, /memory only/i);
      return true;
    },
  });
  assert.equal(ok.approved, true);
});

await test('12. Multi-agent orchestration (Zero-Key local, BYOK Consent Denied, and live BYOK hand-off loop)', async () => {
  assert.equal(detectProviderFromKey('sk-proj-test123'), 'openai-compatible');
  assert.equal(detectProviderFromKey('otk_test123'), 'otari');
  assert.equal(detectProviderFromKey('AIzaSyTest123'), 'gemini');
  assert.equal(detectProviderFromKey('sk-ant-api03-test'), 'anthropic');

  const localRun = await runFrontMan({
    query: 'Compare 36m TCO in Korea KEPCO for 4x g5 vs RTX 5090',
    byokConfig: { mode: 'deterministic_local' },
  });
  assert.equal(localRun.routed_agent, 'vram_physicist');
  assert.equal(localRun.action, 'compare_cloud_tco');
  assert.equal(localRun.llm_status, 'ZERO_KEY_LOCAL');
  assert.equal(localRun.trace.length, 2);

  const deniedByok = await runFrontMan({
    query: 'Decode Xid 79 and Xid 48',
    byokConfig: {
      mode: 'byok',
      provider: 'openai-compatible',
      endpoint: 'https://api.openai.com/v1/chat/completions',
      model: 'gpt-4o-mini',
      apiKey: 'sk-test-never-persisted',
    },
    consentHandler: async () => false,
  });
  assert.equal(deniedByok.routed_agent, 'gpu_gate_auditor');
  assert.equal(deniedByok.action, 'decode_nvrm_xid');
  assert.equal(deniedByok.llm_status, 'BYOK_CONSENT_DENIED');
  assert.equal(deniedByok.result.verdict, 'FAIL');

  // Verify genuine multi-agent handoff loop (frontman -> vram_physicist -> website_calculate_vram_roofline)
  const net = readJson('networks/roofline-advisor.network.json');
  let callNum = 0;
  const mockFetch = async (_url, opts) => {
    callNum += 1;
    const req = JSON.parse(opts.body);
    assert.equal(opts.headers.Authorization, 'Bearer sk-proj-mock');
    if (callNum === 1) {
      assert.match(req.messages[0].content, /roofline_frontman/);
      return {
        ok: true,
        json: async () => ({
          choices: [
            {
              message: {
                role: 'assistant',
                content: null,
                tool_calls: [
                  {
                    id: 'call_1',
                    type: 'function',
                    function: {
                      name: 'vram_physicist',
                      arguments: JSON.stringify({ request: 'Size Qwen2.5-32B on RTX 5090' }),
                    },
                  },
                ],
              },
            },
          ],
        }),
      };
    }
    if (callNum === 2) {
      assert.match(req.messages[0].content, /vram_physicist/);
      return {
        ok: true,
        json: async () => ({
          choices: [
            {
              message: {
                role: 'assistant',
                content: null,
                tool_calls: [
                  {
                    id: 'call_2',
                    type: 'function',
                    function: {
                      name: 'website_calculate_vram_roofline',
                      arguments: JSON.stringify({ hardware_id: 'onprem-rtx-5090', model_id: 'qwen-2.5-32b' }),
                    },
                  },
                ],
              },
            },
          ],
        }),
      };
    }
    if (callNum === 3) {
      const toolMsg = req.messages.find((m) => m.role === 'tool');
      assert.ok(toolMsg && JSON.parse(toolMsg.content).status === 'succeeded');
      return {
        ok: true,
        json: async () => ({
          choices: [{ message: { role: 'assistant', content: 'Verified VRAM fits on RTX 5090.' } }],
        }),
      };
    }
    return {
      ok: true,
      json: async () => ({
        choices: [{ message: { role: 'assistant', content: 'Final Stage 1 check reply.' } }],
      }),
    };
  };

  const liveByok = await runFrontMan({
    query: 'Size Qwen2.5-32B on RTX 5090',
    network: net,
    byokConfig: {
      mode: 'byok',
      provider: 'openai-compatible',
      apiKey: 'sk-proj-mock',
      consentGrantedForSession: true,
    },
    fetchImpl: mockFetch,
  });
  assert.equal(liveByok.action, 'calculate_vram_roofline');
  assert.equal(liveByok.routed_agent, 'vram_physicist');
  assert.equal(liveByok.summary, 'Final Stage 1 check reply.');
  assert.equal(callNum, 4);
});

console.log(`\nConformance Summary: ${passed} passed, ${failed} failed.`);
if (failed > 0) process.exit(1);
