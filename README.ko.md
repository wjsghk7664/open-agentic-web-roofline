# Roofline Web Agent

[English](README.md) | [한국어](README.ko.md) | [简体中文](README.zh-CN.md) | [日本語](README.ja.md)

**Worldwide Agentic Web (WWAW) MVP Profile v0.3 표준을 준수하는 순수 브라우저 네이티브 정적 ES 모듈 멀티에이전트 웹 사이트입니다. GPU VRAM Roofline 물리 모델, 하드웨어 게이트 감사, NVRM Xid 디코딩, 36개월 클라우드 대 온프레미스 TCO 분석을 서버 런타임 없이 실행합니다.**

서버 런타임 불필요. 별도 빌드 단계 불필요. **GitHub Pages(월 $0)**에 즉시 배포 가능합니다.

## WWAW MVP Profile v0.3 표준 아티팩트

| 아티팩트 | 경로 | 역할 |
|---|---|---|
| 루트 에이전트 매니페스트 | `agent-manifest.json` | `front_man`(`roofline_frontman`), 네트워크 경로, `llm_config`, 기능 목록 및 엄격한 `peer_policy`(`mode: "closed"`, `allowed_peers: []`) 선언 |
| 디스커버리 미러 | `.well-known/agent-manifest.json` | 루트 `agent-manifest.json`과 정확히 동기화된 미러 |
| 이식형 에이전트 네트워크 | `networks/roofline-advisor.network.json` | 멀티에이전트 그래프(`roofline_frontman` -> `vram_physicist`, `gpu_gate_auditor`), JSON Schema 입출력 및 4개 선언형 Site Action 정의 |
| 정적 브라우저 MCP 브리지 | `agent-mcp.json` | 4개 Site Action과 1:1로 일치하는 브라우저 우선 정적 WebMCP 도구 스키마 |
| 정적 호스트 CORS 헤더 | `_headers` | GitHub Pages CORS 호환과 함께 Cloudflare Pages / Netlify용 `Access-Control-Allow-Origin: *` 제공 |

## 4개의 선언형 로컬 Site Action

1. **`calculate_vram_roofline`** (`vram_physicist`): 정확한 VRAM 내역(가중치, `FP16`/`INT8`/`INT4` GQA/MLA KV 캐시, 오버헤드), 하드웨어 Roofline 리지 포인트, 디코드 처리량 상한, 프리필 TTFT 및 Tufte Log-Log SVG 차트 생성.
2. **`audit_nvidia_smi_snapshot`** (`gpu_gate_auditor`): `nvidia-smi` CSV 스냅샷을 결정론적으로 파싱해 TDP 전력 제한, 활성 클럭 스로틀 플래그, 유휴 전력 이상, 온도 한계, PCIe 레인 폭 저하 여부를 판정.
3. **`decode_nvrm_xid`** (`gpu_gate_auditor`): Linux 커널 `dmesg` `NVRM: Xid` 로그(또는 숫자 Xid 코드)를 심각도(`INFO`, `WARN`, `CRITICAL`, `FATAL`) 및 구체적인 CLI 조치 런북으로 해독.
4. **`compare_cloud_tco`** (`vram_physicist`): 36개월 AWS EC2 대 온프레미스 누적 TCO 곡선, PUE 반영 지역별 산업용 전기요금(`US_INDUSTRIAL`, `EU_AVG`, `KR_KEPCO`), 손익분기 개월 수 및 인라인 SVG 차트 산출.

## 보안 및 실행 모드

- **제로 키 결정론적 로컬 툴 모드(기본값)**: 심사위원과 방문자가 API 키 입력 없이, 외부 네트워크 호출 0건으로 `roofline_frontman` 라우팅과 4개 Site Action 전체를 즉시 테스트할 수 있습니다.
- **BYOK 클라이언트 LLM 라우터**: OpenAI 호환, Google Gemini, Anthropic, 로컬 Ollama 엔드포인트 선택 지원. API 키는 휘발성 브라우저 RAM에만 유지되며(`localStorage` 미저장, 호스트 프록시 미경유) 외부로 유출되지 않습니다.
- **명시적 동의 카드 모달(Explicit Consent Card)**: 모든 외부 BYOK API 요청 직전에 대상 오리진, HTTP 메서드, 자격 증명이 제거된 페이로드 미리보기 및 프라이버시 안내를 표시해 사용자의 명시적 승인(**Approve**) 또는 거부(**Deny**)를 요구합니다.
- **폐쇄형 `peer_policy` 강제**: `peer_policy.mode === "closed"` 설정에 따라 비인가 외부 피어 오리진 호출을 네트워크 송신 전에 로컬에서 차단합니다.

## 로컬 실행 및 적합성 자가 검증

내장 Node.js WWAW 적합성 및 Site Action 테스트 실행:

```bash
node tests/test_wwaw_conformance.mjs
```

순수 정적 사이트로 로컬 미리보기(임의의 정적 HTTP 서버 사용):

```bash
python -m http.server 8080
# 브라우저에서 http://localhost:8080/ 열기
```

## 해커톤 제출 키트

- [Devpost 작성문, 공식 적합성 검증 명령 및 <1:50 데모 스크립트](docs/DEVPOST_SUBMISSION_KIT.md)

## 라이선스

Apache License 2.0 — [LICENSE](LICENSE) 참조.
