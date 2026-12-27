# Roofline Web Agent

[English](README.md) | [한국어](README.ko.md) | [简体中文](README.zh-CN.md) | [日本語](README.ja.md)

**Worldwide Agentic Web (WWAW) MVP Profile v0.3 に準拠した、純ブラウザネイティブの静的 ES モジュール・マルチエージェントサイトです。サーバーランタイムなしで GPU VRAM Roofline 物理計算、ハードウェアゲート監査、NVRM Xid デコード、36 か月クラウド対オンプレミス TCO 分析を実行します。**

サーバーランタイム不要。ビルド手順不要。**GitHub Pages（月額 $0）** へそのまま配備できます。

## WWAW MVP Profile v0.3 準拠アーティファクト

| アーティファクト | パス | 役割 |
|---|---|---|
| ルートエージェントマニフェスト | `agent-manifest.json` | `front_man`（`roofline_frontman`）、ネットワークパス、`llm_config`、機能一覧、および厳格な `peer_policy`（`mode: "closed"`, `allowed_peers: []`）を宣言 |
| ディスカバリーミラー | `.well-known/agent-manifest.json` | ルートの `agent-manifest.json` と完全に同期されたミラー |
| ポータブルエージェントネットワーク | `networks/roofline-advisor.network.json` | マルチエージェントグラフ（`roofline_frontman` -> `vram_physicist`, `gpu_gate_auditor`）、JSON Schema 入出力、4 つの宣言型 Site Action を定義 |
| 静的ブラウザ MCP ブリッジ | `agent-mcp.json` | 全 4 Site Action と 1:1 で一致するブラウザファースト WebMCP ツールスキーマ |
| 静的ホスト CORS ヘッダー | `_headers` | GitHub Pages の CORS 互換性に加え、Cloudflare Pages / Netlify 向けに `Access-Control-Allow-Origin: *` を設定 |

## 4 つの宣言型ローカル Site Action

1. **`calculate_vram_roofline`**（`vram_physicist`）：VRAM 内訳（重み、`FP16`/`INT8`/`INT4` の GQA/MLA KV キャッシュ、オーバーヘッド）、ハードウェア Roofline リッジポイント、デコード上限、プリフィル TTFT、および Tufte 対数 SVG チャートを算出。
2. **`audit_nvidia_smi_snapshot`**（`gpu_gate_auditor`）：`nvidia-smi` CSV スナップショットを決定論的に解析し、TDP 制限、有効な減速フラグ、アイドル消費電力異常、温度しきい値、PCIe レーン幅低下を判定。
3. **`decode_nvrm_xid`**（`gpu_gate_auditor`）：Linux カーネルの `dmesg` `NVRM: Xid` ログ（または数値 Xid コード）を重大度（`INFO`, `WARN`, `CRITICAL`, `FATAL`）と具体的な CLI 復旧ランブックへデコード。
4. **`compare_cloud_tco`**（`vram_physicist`）：36 か月の AWS EC2 対オンプレミス累積 TCO 曲線、PUE を反映した地域別電力単価（`US_INDUSTRIAL`, `EU_AVG`, `KR_KEPCO`）、損益分岐月、およびインライン SVG チャートを生成。

## セキュリティと実行モード

- **ゼロキー決定論的ローカルツールモード（既定）**：審査員や訪問者は API キーを一切入力せず、外部通信 0 件で `roofline_frontman` のルーティングと全 4 Site Action を即座に検証できます。
- **BYOK クライアントサイド LLM ルーター**：OpenAI 互換、Google Gemini、Anthropic、ローカル Ollama エンドポイントを任意選択可能。API キーは揮発性のブラウザ RAM 上のみに保持され、`localStorage` 保存やサイトホスト経由のプロキシは行いません。
- **明示的同意カードモーダル（Explicit Consent Card）**：外部 BYOK API 呼び出しの前に、送信先オリジン・HTTP メソッド・認証情報を除去したペイロードプレビュー・プライバシー通知を提示し、ユーザーの明示的な **Approve** または **Deny** を必須とします。
- **クローズド `peer_policy` 強制**：`peer_policy.mode === "closed"` に従い、未許可のクロスオリジン・ピア通信を送信前にローカルで遮断します。

## ローカル検証と適合性セルフテスト

付属の Node.js WWAW 適合性・Site Action テストを実行：

```bash
node tests/test_wwaw_conformance.mjs
```

純静的サイトとしてローカル確認（任意の静的 HTTP サーバーを使用）：

```bash
python -m http.server 8080
# http://localhost:8080/ をブラウザで開く
```

## ハッカソン提出キット

- [Devpost 提出テキスト、公式適合性チェックコマンド、<1:50 デモスクリプト](docs/DEVPOST_SUBMISSION_KIT.md)

## ライセンス

Apache License 2.0 — [LICENSE](LICENSE) を参照してください。
