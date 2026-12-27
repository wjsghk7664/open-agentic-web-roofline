# Roofline Web Agent

[English](README.md) | [한국어](README.ko.md) | [简体中文](README.zh-CN.md) | [日本語](README.ja.md)

**符合 Worldwide Agentic Web (WWAW) MVP Profile v0.3 规范的纯浏览器原生静态 ES 模块多智能体网站，无需后端运行时即可完成 GPU VRAM Roofline 物理建模、硬件门禁审计、NVRM Xid 故障解码与 36 个月云/本地 TCO 对比。**

零后端运行时。零构建步骤。可直接免费部署至 **GitHub Pages（$0/月）**。

## WWAW MVP Profile v0.3 规范产物

| 产物 | 路径 | 用途 |
|---|---|---|
| 根智能体清单 | `agent-manifest.json` | 声明 `front_man`（`roofline_frontman`）、网络路径、`llm_config`、能力列表及严格的 `peer_policy`（`mode: "closed"`, `allowed_peers: []`） |
| 发现镜像 | `.well-known/agent-manifest.json` | 与根目录 `agent-manifest.json` 严格同步的镜像文件 |
| 可移植智能体网络 | `networks/roofline-advisor.network.json` | 定义多智能体图（`roofline_frontman` -> `vram_physicist`, `gpu_gate_auditor`）、JSON Schema 输入输出及 4 个声明式 Site Action |
| 静态浏览器 MCP 桥 | `agent-mcp.json` | 与全部 4 个 Site Action 1:1 对应的浏览器优先静态 WebMCP 工具 Schema |
| 静态托管 CORS 头 | `_headers` | 在兼容 GitHub Pages CORS 的同时，为 Cloudflare Pages / Netlify 提供 `Access-Control-Allow-Origin: *` |

## 4 个声明式本地 Site Action

1. **`calculate_vram_roofline`**（`vram_physicist`）：精确计算显存占用（权重、`FP16`/`INT8`/`INT4` 下的 GQA/MLA KV 缓存、运行时开销）、硬件 Roofline 脊点、解码吞吐上限、预填充 TTFT 与 Tufte 对数 SVG 图表。
2. **`audit_nvidia_smi_snapshot`**（`gpu_gate_auditor`）：确定性解析 `nvidia-smi` CSV 快照，校验 TDP 功耗限制、活动降频标志、空载高功耗异常、温度阈值及 PCIe 通道宽度降级。
3. **`decode_nvrm_xid`**（`gpu_gate_auditor`）：将 Linux 内核 `dmesg` `NVRM: Xid` 日志（或纯数字 Xid 代码）解码为严重级别（`INFO`、`WARN`、`CRITICAL`、`FATAL`）与可执行的 CLI 处置手册。
4. **`compare_cloud_tco`**（`vram_physicist`）：模拟 36 个月 AWS EC2 与本地 GPU 的累计 TCO 曲线、含 PUE 的区域电价（`US_INDUSTRIAL`、`EU_AVG`、`KR_KEPCO`）、精确回本月份与内联 SVG 图表。

## 安全机制与运行模式

- **零密钥确定性本地工具模式（默认）**：评委与访客无需输入任何 API Key，在零外部网络调用下即可立即测试 `roofline_frontman` 路由与全部 4 个 Site Action。
- **BYOK 客户端 LLM 路由器**：支持 OpenAI 兼容、Google Gemini、Anthropic 与本地 Ollama 端点。API Key 仅保存在易失性浏览器内存中（绝不写入 `localStorage`，绝不经由站点主机中转）。
- **显式授权确认弹窗（Explicit Consent Card）**：在发起任何外部 BYOK API 请求前，弹窗展示目标源站、HTTP 方法、已脱敏载荷预览与隐私说明，必须经用户显式点击 **Approve** 或 **Deny**。
- **封闭式 `peer_policy` 强制拦截**：遵循 `peer_policy.mode === "closed"`，在发出任何跨源对等请求之前于本地直接阻断。

## 本地预览与规范自检

运行内置 Node.js WWAW 规范与 Site Action 测试套件：

```bash
node tests/test_wwaw_conformance.mjs
```

作为纯静态站点在本地启动预览（任意静态 HTTP 服务器）：

```bash
python -m http.server 8080
# 打开 http://localhost:8080/
```

## 黑客松提交资料包

- [Devpost 提交文案、官方合规检查命令与 <1:50 演示脚本](docs/DEVPOST_SUBMISSION_KIT.md)

## 许可证

Apache License 2.0 — 详见 [LICENSE](LICENSE)。
