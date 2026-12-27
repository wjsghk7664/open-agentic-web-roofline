# Roofline Web Agent

[English](README.md) | [한국어](README.ko.md) | [简体中文](README.zh-CN.md) | [日本語](README.ja.md)

**A Worldwide Agentic Web (WWAW) MVP Profile v0.3 compliant, pure browser-native static ES-module multi-agent site for GPU VRAM roofline physics, hardware gate auditing, NVRM Xid decoding, and 36-month cloud vs. on-prem TCO modeling.**

Zero server runtime. Zero build step required. Ready to deploy directly to **GitHub Pages ($0/month)**.

## WWAW MVP Profile v0.3 Conformance Artifacts

| Artifact | Path | Purpose |
|---|---|---|
| Root Agent Manifest | `agent-manifest.json` | Declares `front_man` (`roofline_frontman`), network path, `llm_config`, capabilities, and strict `peer_policy` (`mode: "closed"`, `allowed_peers: []`) |
| Discovery Mirror | `.well-known/agent-manifest.json` | Exact synchronized mirror of root `agent-manifest.json` |
| Portable Agent Network | `networks/roofline-advisor.network.json` | Multi-agent graph (`roofline_frontman` -> `vram_physicist`, `gpu_gate_auditor`) with JSON Schema inputs/outputs and 4 declarative Site Actions |
| Static Browser MCP Bridge | `agent-mcp.json` | Browser-first static WebMCP tool schemas matching all 4 Site Actions 1:1 |
| Static Host CORS Headers | `_headers` | `Access-Control-Allow-Origin: *` for Cloudflare Pages / Netlify alongside GitHub Pages CORS compatibility |

## Four Declarative Local Site Actions

1. **`calculate_vram_roofline`** (`vram_physicist`): Exact VRAM breakdown (weights, GQA/MLA KV cache in `FP16`/`INT8`/`INT4`, overhead), hardware roofline ridge point, decode throughput ceiling, prefill TTFT, and inline Tufte Log-Log SVG chart.
2. **`audit_nvidia_smi_snapshot`** (`gpu_gate_auditor`): Deterministic parser for `nvidia-smi` CSV snapshots enforcing TDP power-cap gates, active slowdown flags, idle power checks, thermal thresholds, and PCIe lane-width degradation checks.
3. **`decode_nvrm_xid`** (`gpu_gate_auditor`): Decodes Linux kernel `dmesg` `NVRM: Xid` entries (or numeric Xid codes) into severity classifications (`INFO`, `WARN`, `CRITICAL`, `FATAL`) and concrete CLI remediation runbooks.
4. **`compare_cloud_tco`** (`vram_physicist`): Computes 36-month AWS EC2 vs. on-prem cumulative TCO curves, regional PUE-adjusted electricity tariffs (`US_INDUSTRIAL`, `EU_AVG`, `KR_KEPCO`), analytical break-even month, and inline SVG chart.

## Security & Execution Modes

- **Zero-Key Deterministic Local Tool Mode (Default)**: Judges and visitors can test `roofline_frontman` routing and all 4 Site Actions immediately with zero API keys and zero outbound network calls.
- **BYOK Client-Side LLM Router**: Optional OpenAI-compatible, Google Gemini, Anthropic, or Local Ollama endpoint synthesis. API keys live strictly in volatile browser RAM (never written to `localStorage`, never proxied through the site host).
- **Explicit Consent Card Modal**: Before any external BYOK API request, a modal displays the exact target origin, HTTP method, credential-stripped payload preview, and privacy notice requiring explicit **Approve** or **Deny**.
- **Closed `peer_policy` Enforcement**: Any cross-origin peer fetch is blocked locally before network egress.

## Local Preview & Conformance Self-Tests

Run the built-in Node.js conformance & Site Action test suite:

```bash
node tests/test_wwaw_conformance.mjs
```

Serve locally as a pure static site (any static HTTP server):

```bash
python -m http.server 8080
# Open http://localhost:8080/
```

## Hackathon Submission Kit

- [Devpost Write-Up, Official Conformance Command & <1:50 Demo Script](docs/DEVPOST_SUBMISSION_KIT.md)

## License

Apache License 2.0 — see [LICENSE](LICENSE).
