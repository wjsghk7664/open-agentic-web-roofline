# Open Agentic Web Challenge (Cognizant / Devpost) — Submission Kit

Target Hackathon: **Open Agentic Web Challenge (Cognizant / Devpost)**
Deadline: **2027-01-11 08:00 PST** (`2027-01-12 01:00 KST`)
License: **Apache-2.0** (included at repository root)

---

## 1. Official WWAW Conformance Verification Steps (Before Submitting)

1. Run the built-in local self-test suite first:

```bash
cd d:\UserData\Desktop\earn\hackathons\open-agentic-web-roofline
node tests/test_wwaw_conformance.mjs
```

2. Publish the folder to a public GitHub repository and enable **GitHub Pages** (`Settings -> Pages -> Deploy from branch: main / root`). No build pipeline or backend server is required ($0/month).
3. Clone the official Cognizant reference conformance checker and validate your live GitHub Pages URL:

```bash
git clone https://github.com/cognizant-ai-labs/agentic-web.git
cd agentic-web
npm install
node conformance/check_site.mjs https://<your-github-username>.github.io/<your-repo-name>/
```

Confirm:
- `/agent-manifest.json` and `/.well-known/agent-manifest.json` both return HTTP 200 JSON with identical content.
- `/networks/roofline-advisor.network.json` and `/agent-mcp.json` return HTTP 200 JSON with valid schemas.
- `peer_policy` reports `{ "mode": "closed", "allowed_peers": [] }`.
- CORS headers permit browser-native manifest inspection.

---

## 2. Copy-Paste Devpost Project Write-Up

### Project Title
**Roofline Web Agent — Decentralized Browser-Native GPU Roofline & Hardware Gate Network (WWAW v0.3)**

### Short Pitch (Tagline)
A zero-server WWAW v0.3 static multi-agent site that runs deterministic GPU VRAM roofline physics, `nvidia-smi` hardware gate audits, NVRM Xid decoding, and 36-month TCO curves right in the browser.

### Inspiration
AI infrastructure engineers frequently paste sensitive server logs (`nvidia-smi` telemetry and Linux `dmesg` NVRM Xid kernel errors) and private capacity planning assumptions into hosted web calculators or centralized chat apps. The Worldwide Agentic Web (WWAW) MVP Profile v0.3 unlocks a cleaner architecture: publish a portable, inspectable multi-agent network on an ordinary static HTTPS page where deterministic tools run locally in the browser, external peer access stays closed by default, and any optional LLM call requires explicit user consent with a memory-only BYOK key.

### What It Does
Roofline Web Agent publishes a three-agent WWAW v0.3 network (`networks/roofline-advisor.network.json`) fronted by `roofline_frontman`, which routes requests to two domain specialists (`vram_physicist` and `gpu_gate_auditor`) across four declarative local Site Actions mirrored in `agent-mcp.json`:

1. **`calculate_vram_roofline`** (`vram_physicist`): Calculates exact VRAM footprints across weights (`bpw`), GQA and DeepSeek MLA KV caches (`FP16`/`INT8`/`INT4`), and runtime overhead, then computes the log-log hardware roofline ridge point, decode throughput ceiling, and prefill TTFT with an inline Tufte SVG chart.
2. **`audit_nvidia_smi_snapshot`** (`gpu_gate_auditor`): Deterministically audits pasted `nvidia-smi` CSV telemetry for power-limit caps below default TDP, active hardware/software clock slowdown bits, abnormal idle power draw, thermal limits, and PCIe lane-width degradation (`x8` vs `x16`).
3. **`decode_nvrm_xid`** (`gpu_gate_auditor`): Parses Linux `dmesg` `NVRM: Xid` kernel errors (`13`, `31`, `43`, `45`, `48`, `63`, `64`, `74`, `79`, `92`, `94`, `95`, `119`, `120`) into hardware severity levels and copyable CLI remediation runbooks.
4. **`compare_cloud_tco`** (`vram_physicist`): Simulates 36-month cumulative AWS EC2 vs. on-prem GPU TCO with facility PUE, regional electricity tariffs (US Industrial, EU Commercial, KR KEPCO HV), and an inline SVG break-even curve.

### How We Built It
- **Pure Static ES Modules (`index.html`, `app.js`, `src/site-actions.js`, `src/wwaw-runtime.js`, `src/chart-svg.js`)**: Zero framework bundler and zero server runtime; deploys directly to GitHub Pages for `$0/month`.
- **Full WWAW v0.3 Artifact Parity**: Root `agent-manifest.json`, synchronized `.well-known/agent-manifest.json`, `networks/roofline-advisor.network.json`, `agent-mcp.json`, and `_headers` CORS rules.
- **Zero-Key Deterministic Local Mode + Consent-Gated BYOK Router**: Works immediately with zero API keys; when BYOK mode is enabled (OpenAI-compatible, Gemini, Anthropic, or Local Ollama), keys remain strictly in browser RAM and every outbound request is intercepted by an Explicit Consent Card Modal showing target origin, method, credential-stripped payload preview, and Approve/Deny buttons.
- **Closed `peer_policy` Enforcement**: Manifest sets `peer_policy: { "mode": "closed", "allowed_peers": [] }` and runtime `assertPeerPolicyAllowed()` rejects any cross-origin peer fetch locally before network egress.
- **Automated Conformance Self-Test Suite**: `node tests/test_wwaw_conformance.mjs` verifies manifest schemas, `.well-known` parity, cross-file asset links, all four Site Actions, closed `peer_policy` blocking, and Consent Gate approve/deny flows.

### Challenges & What We Learned
Designing a genuinely useful agentic site that requires zero API keys for initial judging while still supporting real BYOK synthesis forced a strict separation between deterministic domain computation (`src/site-actions.js`) and optional natural-language narration (`src/wwaw-runtime.js`). That boundary keeps hardware math reproducible and ensures user privacy holds even when a BYOK request is denied at the Consent Gate.

### Built With
JavaScript (ES Modules), HTML5, CSS3 (OKLCH Design Tokens), Inline SVG, WWAW MVP Profile v0.3, WebMCP (`agent-mcp.json`), Node.js Test Runner, GitHub Pages.

---

## 3. YouTube Demo Video Script (< 1:50)

> **IMPORTANT COGNIZANT HACKATHON RULE REMINDER**:
> **Record the narration in YOUR OWN REAL VOICE** (do NOT use AI text-to-speech voiceovers). Keep the entire video strictly under `1:50` (target `1:35–1:42`).

### Shot 1 (0:00 – 0:20) — Live Static WWAW Site & Zero-Key Roofline Action
- **On Screen**: Open live GitHub Pages URL (`https://<user>.github.io/<repo>/`). Highlight `01 // WWAW v0.3`, `PEER_POLICY: CLOSED`, and `ZERO-KEY DETERMINISTIC LOCAL TOOL MODE` at the top. Show the initial `calculate_vram_roofline` result and inline Log-Log Roofline SVG chart.
- **Your Voice Narration**:
  > "Hi, this is Roofline Web Agent, a WWAW MVP Profile v0.3 multi-agent site running entirely as static ES modules on GitHub Pages with zero backend server. Out of the box, judges can test every agent action immediately in zero-key deterministic local mode."

### Shot 2 (0:20 – 0:55) — Multi-Agent Delegation Across All 4 Site Actions
- **On Screen**:
  1. Type `DeepSeek-R1 671B on p5.48xlarge` in the `roofline_frontman` prompt bar -> press Enter -> show delegation trace `roofline_frontman -> vram_physicist` and MLA KV cache result.
  2. Click `audit_nvidia_smi_snapshot` -> click `Execute Site Action` -> show `gpu_gate_auditor` flagging `POWER_LIMIT_CAPPED`, `ACTIVE_THROTTLE_FLAG`, and `PCIE_WIDTH_DEGRADED` (`FAIL`).
  3. Click `decode_nvrm_xid` -> click `Execute Site Action` -> show `Xid 48`, `Xid 64`, `Xid 79` severity badges and CLI runbooks.
  4. Click `compare_cloud_tco` -> click `Execute Site Action` -> show 36-month break-even SVG curve.
- **Your Voice Narration**:
  > "When I ask the front-man agent about DeepSeek-R1 on an 8-GPU p5 instance, `roofline_frontman` delegates to `vram_physicist` and computes exact MLA KV memory and the hardware ridge point right in browser memory. Switching to `gpu_gate_auditor` catches power-capped or x8-degraded `nvidia-smi` snapshots and decodes fatal Linux `dmesg` Xid 48 and 79 faults with remediation commands. The fourth Site Action simulates 36-month cloud versus on-prem TCO."

### Shot 3 (0:55 – 1:25) — Security: BYOK RAM-Only Key, Consent Card Modal & Closed `peer_policy`
- **On Screen**:
  1. Click `02 BYOK & Consent`. Show that API keys are held in volatile browser RAM only.
  2. Click `1. Preview Explicit Consent Card Modal` -> pause 3 seconds on the modal showing exact Target Origin, sanitized credential-stripped payload preview, and Privacy Notice -> click `Deny Request` to show fail-closed denial in the security log.
  3. Click `2. Test Closed peer_policy Origin Block` -> show `PEER_POLICY_BLOCKED` in the security log.
- **Your Voice Narration**:
  > "For security, optional BYOK keys stay in volatile RAM and never touch storage or any host server. Every outbound call is blocked behind an Explicit Consent Card showing the exact origin and a credential-stripped payload preview. And because our manifest sets `peer_policy` to closed, any cross-origin peer request is rejected locally."

### Shot 4 (1:25 – 1:42) — Live WWAW Artifacts & Official Conformance Pass
- **On Screen**: Click `03 WWAW Artifacts` showing `.WELL-KNOWN PARITY: VERIFIED`, `agent-manifest.json`, `networks/roofline-advisor.network.json`, and `agent-mcp.json`. Cut briefly to terminal showing `node tests/test_wwaw_conformance.mjs` (12/12 PASS) and `node conformance/check_site.mjs` passing against the live URL.
- **Your Voice Narration**:
  > "Finally, all WWAW v0.3 artifacts including the `.well-known` mirror and static MCP bridge are live, inspectable, and verified by both our local conformance tests and Cognizant's official `check_site.mjs` runner. Thanks for watching."
