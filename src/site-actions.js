/**
 * Roofline Web Agent — Pure Browser-Native Declarative Site Actions (WWAW v0.3)
 * Zero server dependencies. Identical deterministic execution in Browser ES Modules and Node.js.
 */

const GIB = 1024 ** 3;
const HOURS_PER_MONTH = 730;

export const HARDWARE_PROFILES = {
  'aws-g5-xlarge': {
    id: 'aws-g5-xlarge',
    label: 'AWS g5.xlarge (1x A10G)',
    gpuModel: 'NVIDIA A10G',
    platform: 'AWS_EC2',
    gpusPerUnit: 1,
    vramGiB: 24,
    bwGBs: 600,
    fp16Tflops: 125.0,
    tdpW: 300,
    interconnect: 'PCIE4',
    awsHourlyUsd: 1.006,
    hostIdleW: 90,
  },
  'aws-g6-xlarge': {
    id: 'aws-g6-xlarge',
    label: 'AWS g6.xlarge (1x L4)',
    gpuModel: 'NVIDIA L4',
    platform: 'AWS_EC2',
    gpusPerUnit: 1,
    vramGiB: 24,
    bwGBs: 300,
    fp16Tflops: 121.0,
    tdpW: 72,
    interconnect: 'PCIE4',
    awsHourlyUsd: 0.805,
    hostIdleW: 75,
  },
  'aws-p4d-24xlarge': {
    id: 'aws-p4d-24xlarge',
    label: 'AWS p4d.24xlarge (8x A100 40GB)',
    gpuModel: 'NVIDIA A100 SXM4 40GB',
    platform: 'AWS_EC2',
    gpusPerUnit: 8,
    vramGiB: 40,
    bwGBs: 1555,
    fp16Tflops: 312.0,
    tdpW: 400,
    interconnect: 'NVLINK',
    awsHourlyUsd: 32.773,
    hostIdleW: 650,
  },
  'aws-p5-48xlarge': {
    id: 'aws-p5-48xlarge',
    label: 'AWS p5.48xlarge (8x H100 80GB)',
    gpuModel: 'NVIDIA H100 SXM5 80GB',
    platform: 'AWS_EC2',
    gpusPerUnit: 8,
    vramGiB: 80,
    bwGBs: 3350,
    fp16Tflops: 989.0,
    tdpW: 700,
    interconnect: 'NVLINK',
    awsHourlyUsd: 55.04,
    hostIdleW: 900,
  },
  'onprem-rtx-5090': {
    id: 'onprem-rtx-5090',
    label: 'On-Prem RTX 5090 (32GB)',
    gpuModel: 'NVIDIA GeForce RTX 5090',
    platform: 'ON_PREM',
    gpusPerUnit: 1,
    vramGiB: 32,
    bwGBs: 1792,
    fp16Tflops: 209.5,
    tdpW: 575,
    interconnect: 'PCIE5',
    capexPerGpuUsd: 2199,
    hostOverheadUsd: 1900,
    hostIdleW: 130,
  },
  'onprem-rtx-4090': {
    id: 'onprem-rtx-4090',
    label: 'On-Prem RTX 4090 (24GB)',
    gpuModel: 'NVIDIA GeForce RTX 4090',
    platform: 'ON_PREM',
    gpusPerUnit: 1,
    vramGiB: 24,
    bwGBs: 1008,
    fp16Tflops: 165.2,
    tdpW: 450,
    interconnect: 'PCIE4',
    capexPerGpuUsd: 1799,
    hostOverheadUsd: 1600,
    hostIdleW: 120,
  },
  'onprem-rtx-3090': {
    id: 'onprem-rtx-3090',
    label: 'On-Prem RTX 3090 (24GB)',
    gpuModel: 'NVIDIA GeForce RTX 3090',
    platform: 'ON_PREM',
    gpusPerUnit: 1,
    vramGiB: 24,
    bwGBs: 936,
    fp16Tflops: 71.0,
    tdpW: 350,
    interconnect: 'PCIE4',
    capexPerGpuUsd: 780,
    hostOverheadUsd: 1200,
    hostIdleW: 120,
  },
  'onprem-v100-sxm2': {
    id: 'onprem-v100-sxm2',
    label: 'On-Prem V100 SXM2 (32GB)',
    gpuModel: 'NVIDIA Tesla V100 SXM2 32GB',
    platform: 'ON_PREM',
    gpusPerUnit: 1,
    vramGiB: 32,
    bwGBs: 900,
    fp16Tflops: 125.0,
    tdpW: 300,
    interconnect: 'NVLINK',
    capexPerGpuUsd: 950,
    hostOverheadUsd: 2400,
    hostIdleW: 260,
  },
  'onprem-b200-sxm': {
    id: 'onprem-b200-sxm',
    label: 'On-Prem B200 SXM (180GB)',
    gpuModel: 'NVIDIA B200 SXM 180GB',
    platform: 'ON_PREM',
    gpusPerUnit: 8,
    vramGiB: 180,
    bwGBs: 8000,
    fp16Tflops: 2250.0,
    tdpW: 1000,
    interconnect: 'NVLINK',
    capexPerGpuUsd: 42000,
    hostOverheadUsd: 45000,
    hostIdleW: 1200,
  },
};

export const MODEL_PROFILES = {
  'llama-3.1-8b': {
    id: 'llama-3.1-8b',
    name: 'Llama-3.1-8B (Dense)',
    architecture: 'DENSE',
    totalParamsB: 8.03,
    activeParamsB: 8.03,
    layers: 32,
    qHeads: 32,
    kvHeads: 8,
    headDim: 128,
    hidden: 4096,
  },
  'qwen-2.5-32b': {
    id: 'qwen-2.5-32b',
    name: 'Qwen2.5-32B (Dense)',
    architecture: 'DENSE',
    totalParamsB: 32.5,
    activeParamsB: 32.5,
    layers: 64,
    qHeads: 40,
    kvHeads: 8,
    headDim: 128,
    hidden: 5120,
  },
  'llama-3.3-70b': {
    id: 'llama-3.3-70b',
    name: 'Llama-3.3-70B (Dense)',
    architecture: 'DENSE',
    totalParamsB: 70.6,
    activeParamsB: 70.6,
    layers: 80,
    qHeads: 64,
    kvHeads: 8,
    headDim: 128,
    hidden: 8192,
  },
  'qwen3-30b-a3b': {
    id: 'qwen3-30b-a3b',
    name: 'Qwen3-30B-A3B (MoE)',
    architecture: 'MOE',
    totalParamsB: 30.5,
    activeParamsB: 3.3,
    layers: 48,
    qHeads: 32,
    kvHeads: 4,
    headDim: 128,
    hidden: 2048,
  },
  'mixtral-8x22b': {
    id: 'mixtral-8x22b',
    name: 'Mixtral-8x22B (MoE)',
    architecture: 'MOE',
    totalParamsB: 141.0,
    activeParamsB: 39.0,
    layers: 56,
    qHeads: 48,
    kvHeads: 8,
    headDim: 128,
    hidden: 6144,
  },
  'deepseek-r1-671b': {
    id: 'deepseek-r1-671b',
    name: 'DeepSeek-R1 671B-A37B (MoE+MLA)',
    architecture: 'MOE',
    totalParamsB: 671.0,
    activeParamsB: 37.0,
    layers: 61,
    qHeads: 128,
    kvHeads: 128,
    headDim: 128,
    hidden: 7168,
    mlaKvDim: 576,
  },
};

export const TARIFFS = {
  US_INDUSTRIAL: { label: 'US Industrial ($0.085/kWh)', usdPerKwh: 0.085 },
  EU_AVG: { label: 'EU Commercial ($0.215/kWh)', usdPerKwh: 0.215 },
  KR_KEPCO: { label: 'KR KEPCO HV ($0.118/kWh)', usdPerKwh: 0.118 },
};

export const XID_TABLE = {
  13: {
    severity: 'WARN',
    title: 'Graphics Engine Exception (Xid 13)',
    meaning: 'Illegal instruction or out-of-bounds memory access inside a CUDA kernel.',
    runbook: 'Run workload under `compute-sanitizer --tool memcheck` and check driver/CUDA ABI.',
  },
  31: {
    severity: 'WARN',
    title: 'GPU Memory Page Fault (Xid 31)',
    meaning: 'Kernel dereferenced an unmapped GPU virtual memory address.',
    runbook: 'Audit kernel bounds with `compute-sanitizer`; escalate only if accompanied by Xid 48/79.',
  },
  43: {
    severity: 'INFO',
    title: 'GPU Stopped Processing (Xid 43)',
    meaning: 'Channel reset secondary to an earlier kernel exception or hang.',
    runbook: 'Inspect the preceding Xid entry in `dmesg -T` to find the primary cause.',
  },
  45: {
    severity: 'INFO',
    title: 'Preemptive Cleanup (Xid 45)',
    meaning: 'Driver terminated a hung user process following a prior channel fault.',
    runbook: 'Verify clean context recovery via `nvidia-smi`.',
  },
  48: {
    severity: 'FATAL',
    title: 'Double-Bit ECC Error (Xid 48)',
    meaning: 'Uncorrectable double-bit ECC fault detected in HBM/GDDR memory.',
    runbook: 'Drain node (`kubectl cordon` / `scontrol update State=DRAIN`); inspect `nvidia-smi -q -d ECC,ROW_REMAPPER`; cold-reset or replace node.',
  },
  63: {
    severity: 'WARN',
    title: 'ECC Page Retirement / Row Remapping Pending (Xid 63)',
    meaning: 'Bad memory page recorded; GPU reset required to activate remapping.',
    runbook: 'Schedule drain and run `nvidia-smi --gpu-reset`; confirm zero remapping failure flags.',
  },
  64: {
    severity: 'FATAL',
    title: 'ECC Page Retirement / Row Remapping Failure (Xid 64)',
    meaning: 'Hardware ran out of spare rows or failed to isolate a defective memory bank.',
    runbook: 'Disqualify host immediately, capture `nvidia-bug-report.sh`, and initiate RMA / instance replacement.',
  },
  74: {
    severity: 'CRITICAL',
    title: 'NVLink Error (Xid 74)',
    meaning: 'Uncorrectable NVLink fabric packet or link-training failure.',
    runbook: 'Run `nvidia-smi nvlink -e` and `dcgmi diag -r 2`; drain multi-GPU collective jobs.',
  },
  79: {
    severity: 'FATAL',
    title: 'GPU Has Fallen Off the Bus (Xid 79)',
    meaning: 'GPU lost PCIe bus connectivity due to power collapse, thermal trip, riser fault, or silicon failure.',
    runbook: 'Immediate FAIL. Disqualify instance, inspect BMC/IPMI power rails and PCIe riser, replace host.',
  },
  92: {
    severity: 'CRITICAL',
    title: 'High Single-Bit ECC Rate (Xid 92)',
    meaning: 'Elevated correctable ECC rate predicting impending uncorrectable HBM failure.',
    runbook: 'Proactively drain node and run `dcgmi diag -r 3` memory diagnostics.',
  },
  94: {
    severity: 'CRITICAL',
    title: 'Contained ECC Error (Xid 94)',
    meaning: 'Uncorrectable ECC error contained to the active tenant context.',
    runbook: 'Evict affected job, check `nvidia-smi -q -d ROW_REMAPPER`, schedule reset.',
  },
  95: {
    severity: 'FATAL',
    title: 'Uncontained ECC Error (Xid 95)',
    meaning: 'Uncorrectable ECC error propagated beyond process isolation.',
    runbook: 'Immediate node drain and cold reset; open vendor RMA if recurring.',
  },
  119: {
    severity: 'FATAL',
    title: 'GSP RPC Timeout (Xid 119)',
    meaning: 'GPU System Processor firmware stopped responding to host driver RPCs.',
    runbook: 'Drain and cold-reboot node; attach `nvidia-bug-report.sh` to driver/firmware ticket.',
  },
  120: {
    severity: 'FATAL',
    title: 'GSP Firmware Error (Xid 120)',
    meaning: 'Unrecoverable internal firmware exception reported by the GSP.',
    runbook: 'Drain node immediately; update driver/VBIOS or replace instance.',
  },
};

export const SAMPLE_INPUTS = {
  smiPass: `name, power.limit [W], power.default_limit [W], power.draw [W], utilization.gpu [%], memory.used [MiB], memory.total [MiB], temperature.gpu, clocks_event_reasons.sw_power_cap, clocks_event_reasons.hw_slowdown, clocks_event_reasons.hw_thermal_slowdown, clocks_event_reasons.hw_power_brake_slowdown, pcie.link.gen.current, pcie.link.gen.max, pcie.link.width.current, pcie.link.width.max
NVIDIA H100 80GB HBM3, 700.00 W, 700.00 W, 67.80 W, 0 %, 4 MiB, 81559 MiB, 34, Not Active, Not Active, Not Active, Not Active, 5, 5, 16, 16`,
  smiFail: `name, power.limit [W], power.default_limit [W], power.draw [W], utilization.gpu [%], memory.used [MiB], memory.total [MiB], temperature.gpu, clocks_event_reasons.sw_power_cap, clocks_event_reasons.hw_slowdown, clocks_event_reasons.hw_thermal_slowdown, clocks_event_reasons.hw_power_brake_slowdown, pcie.link.gen.current, pcie.link.gen.max, pcie.link.width.current, pcie.link.width.max
NVIDIA GeForce RTX 5090, 420.00 W, 575.00 W, 419.10 W, 96 %, 29100 MiB, 32607 MiB, 87, Active, Active, Active, Not Active, 4, 5, 8, 16`,
  xidFatal: `[90124.112] NVRM: Xid (PCI:0000:3b:00): 48, pid=22104, name=rank0, An uncorrectable double bit error (DBE) has been detected
[90124.510] NVRM: Xid (PCI:0000:3b:00): 64, pid=22104, name=rank0, Row remapping failure
[90128.004] NVRM: Xid (PCI:0000:3b:00): 79, pid='<unknown>', name=<unknown>, GPU has fallen off the bus.`,
};

function interconnectEfficiency(gpuCount, interconnect) {
  if (gpuCount <= 1) return 1.0;
  if (interconnect === 'NVLINK') return gpuCount <= 2 ? 0.96 : gpuCount <= 4 ? 0.93 : 0.9;
  if (interconnect === 'PCIE5') return gpuCount <= 2 ? 0.86 : gpuCount <= 4 ? 0.8 : 0.74;
  return gpuCount <= 2 ? 0.82 : gpuCount <= 4 ? 0.75 : 0.68;
}

export function calculateVramRoofline(rawParams = {}) {
  const hw = HARDWARE_PROFILES[rawParams.hardware_id] || HARDWARE_PROFILES['onprem-rtx-5090'];
  const model = MODEL_PROFILES[rawParams.model_id] || MODEL_PROFILES['qwen-2.5-32b'];

  const gpuCount = Math.max(1, Math.min(16, Math.round(Number(rawParams.gpu_count ?? hw.gpusPerUnit) || 1)));
  const weightBits = Math.max(2.0, Math.min(16.0, Number(rawParams.weight_bits ?? 4.5) || 4.5));
  const kvPrecision = ['FP16', 'INT8', 'INT4'].includes(rawParams.kv_precision)
    ? rawParams.kv_precision
    : 'FP16';
  const contextLength = Math.max(256, Math.min(131072, Math.round(Number(rawParams.context_length ?? 8192) || 8192)));
  const concurrency = Math.max(1, Math.min(128, Math.round(Number(rawParams.concurrency ?? 4) || 4)));

  const kvBpe = kvPrecision === 'FP16' ? 2.0 : kvPrecision === 'INT8' ? 1.0 : 0.5;
  const kvBytesPerToken = model.mlaKvDim
    ? model.layers * model.mlaKvDim * kvBpe
    : 2 * model.layers * model.kvHeads * model.headDim * kvBpe;

  const totalWeightBytes = model.totalParamsB * 1e9 * (weightBits / 8);
  const activeWeightBytes = model.activeParamsB * 1e9 * (weightBits / 8);
  const kvBytesTotal = kvBytesPerToken * contextLength * concurrency;
  const overheadBytes =
    gpuCount * 0.65 * GIB + model.hidden * 4 * Math.min(contextLength, 8192) * Math.min(concurrency, 16) * 2;

  const weightsGiB = totalWeightBytes / GIB;
  const kvCacheGiB = kvBytesTotal / GIB;
  const overheadGiB = overheadBytes / GIB;
  const vramTotalGiB = gpuCount * hw.vramGiB;
  const vramUsedGiB = weightsGiB + kvCacheGiB + overheadGiB;
  const fitsInVram = vramUsedGiB <= vramTotalGiB;

  const eff = interconnectEfficiency(gpuCount, hw.interconnect);
  const effectiveBwGBs = gpuCount * hw.bwGBs * eff;
  const effectiveTflops = gpuCount * hw.fp16Tflops * eff;
  const ridgePoint = (effectiveTflops * 1000) / effectiveBwGBs;

  const stepBytes = activeWeightBytes + kvBytesTotal;
  const stepFlops =
    2 * model.activeParamsB * 1e9 * concurrency +
    4 * model.layers * model.qHeads * model.headDim * contextLength * concurrency;
  const decodeAi = stepFlops / stepBytes;
  const decodeAchievableTf = fitsInVram
    ? Math.min(effectiveTflops, (effectiveBwGBs * decodeAi) / 1000)
    : 0;
  const decodeMemTok = (concurrency * (effectiveBwGBs * 1e9)) / stepBytes;
  const decodeCmpTok = (concurrency * (effectiveTflops * 1e12)) / stepFlops;
  const decodeTotalTokPerSec = fitsInVram ? Math.min(decodeMemTok, decodeCmpTok) : 0;
  const decodeBottleneck = !fitsInVram ? 'OOM' : decodeAi < ridgePoint ? 'MEMORY' : 'COMPUTE';

  const prefillFlops =
    2 * model.activeParamsB * 1e9 * contextLength +
    2 * model.layers * model.qHeads * model.headDim * contextLength * contextLength;
  const prefillBytes = activeWeightBytes + kvBytesPerToken * contextLength;
  const prefillAi = prefillFlops / prefillBytes;
  const prefillAchievableTf = fitsInVram
    ? Math.min(effectiveTflops, (effectiveBwGBs * prefillAi) / 1000)
    : 0;
  const prefillTimeSec = fitsInVram && prefillAchievableTf > 0 ? prefillFlops / (prefillAchievableTf * 1e12) : Infinity;
  const prefillTokPerSec = fitsInVram && Number.isFinite(prefillTimeSec) ? contextLength / prefillTimeSec : 0;
  const ttftMs = fitsInVram && Number.isFinite(prefillTimeSec) ? prefillTimeSec * 1000 : 0;

  return {
    hardware_label: `${gpuCount}x ${hw.gpuModel}`,
    hardware_id: hw.id,
    model_name: model.name,
    architecture: model.architecture,
    gpu_count: gpuCount,
    weight_bits: weightBits,
    kv_precision: kvPrecision,
    context_length: contextLength,
    concurrency,
    fits_in_vram: fitsInVram,
    weights_gib: Number(weightsGiB.toFixed(2)),
    kv_cache_gib: Number(kvCacheGiB.toFixed(2)),
    overhead_gib: Number(overheadGiB.toFixed(2)),
    vram_used_gib: Number(vramUsedGiB.toFixed(2)),
    vram_total_gib: Number(vramTotalGiB.toFixed(2)),
    vram_headroom_gib: Number((vramTotalGiB - vramUsedGiB).toFixed(2)),
    kv_bytes_per_token: kvBytesPerToken,
    interconnect: hw.interconnect,
    interconnect_efficiency: eff,
    effective_bw_gbs: Number(effectiveBwGBs.toFixed(1)),
    effective_tflops: Number(effectiveTflops.toFixed(1)),
    ridge_point_flop_per_byte: Number(ridgePoint.toFixed(2)),
    decode_ai_flop_per_byte: Number(decodeAi.toFixed(2)),
    decode_achievable_tflops: Number(decodeAchievableTf.toFixed(2)),
    decode_total_tok_per_sec: Number(decodeTotalTokPerSec.toFixed(1)),
    decode_per_user_tok_per_sec: Number((decodeTotalTokPerSec / concurrency).toFixed(1)),
    decode_bottleneck: decodeBottleneck,
    prefill_ai_flop_per_byte: Number(prefillAi.toFixed(1)),
    prefill_achievable_tflops: Number(prefillAchievableTf.toFixed(1)),
    prefill_tok_per_sec: Number(prefillTokPerSec.toFixed(0)),
    ttft_ms: Number(ttftMs.toFixed(1)),
  };
}

function parseNum(raw) {
  if (!raw) return null;
  const cleaned = String(raw).trim();
  if (!cleaned || /\[N\/A\]|N\/A/i.test(cleaned)) return null;
  const m = cleaned.match(/-?\d+(?:\.\d+)?/);
  return m ? Number.parseFloat(m[0]) : null;
}

function isActive(raw) {
  const v = String(raw || '').trim().toLowerCase();
  return v === 'active' || v === 'true' || v === '1';
}

function normCol(h) {
  const s = h.toLowerCase().replace(/\s*\[[^\]]*\]/g, '').trim();
  if (s === 'name' || s.includes('gpu_name')) return 'name';
  if (s.includes('default_limit')) return 'power.default_limit';
  if (s.includes('power.limit')) return 'power.limit';
  if (s.includes('power.draw')) return 'power.draw';
  if (s.includes('utilization.gpu')) return 'utilization.gpu';
  if (s.includes('memory.used')) return 'memory.used';
  if (s.includes('memory.total')) return 'memory.total';
  if (s.includes('temperature.gpu')) return 'temperature.gpu';
  if (s.includes('sw_power_cap')) return 'sw_power_cap';
  if (s.includes('hw_thermal_slowdown')) return 'hw_thermal_slowdown';
  if (s.includes('hw_power_brake_slowdown')) return 'hw_power_brake_slowdown';
  if (s.includes('hw_slowdown')) return 'hw_slowdown';
  if (s.includes('pcie.link.gen.max')) return 'pcie.gen.max';
  if (s.includes('pcie.link.gen.current')) return 'pcie.gen.current';
  if (s.includes('pcie.link.width.max')) return 'pcie.width.max';
  if (s.includes('pcie.link.width.current')) return 'pcie.width.current';
  return s;
}

const DEFAULT_COLS = [
  'name',
  'power.limit',
  'power.default_limit',
  'power.draw',
  'utilization.gpu',
  'memory.used',
  'memory.total',
  'temperature.gpu',
  'sw_power_cap',
  'hw_slowdown',
  'hw_thermal_slowdown',
  'hw_power_brake_slowdown',
  'pcie.gen.current',
  'pcie.gen.max',
  'pcie.width.current',
  'pcie.width.max',
];

export function auditNvidiaSmiSnapshot(rawParams = {}) {
  const csvText = String(rawParams.csv_text || '').trim();
  const hostLabel = String(rawParams.host_label || 'unlabeled-host').trim();
  if (!csvText) {
    return {
      host_label: hostLabel,
      verdict: 'WARN',
      gpu_count: 0,
      gpus: [],
      findings: [
        {
          severity: 'WARN',
          code: 'EMPTY_CSV',
          title: 'No nvidia-smi CSV supplied',
          detail: 'Provide output from `nvidia-smi --query-gpu=... --format=csv`.',
          runbook: 'Load a sample or paste live telemetry.',
        },
      ],
      summary: 'WARN — Empty CSV input.',
    };
  }

  const lines = csvText.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const firstCells = lines[0].split(',').map((s) => s.trim());
  const hasHeader = firstCells.some((c) => /power\.limit|temperature\.gpu|pcie\.link|^name$/i.test(c));
  const cols = hasHeader ? firstCells.map(normCol) : DEFAULT_COLS;
  const dataLines = hasHeader ? lines.slice(1) : lines;

  const gpus = [];
  const findings = [];

  dataLines.forEach((line, idx) => {
    const cells = line.split(',').map((s) => s.trim());
    if (cells.length < 3) return;
    const row = {};
    for (let i = 0; i < Math.min(cols.length, cells.length); i++) row[cols[i]] = cells[i];

    const gpu = {
      index: idx,
      name: row.name || `GPU ${idx}`,
      power_limit_w: parseNum(row['power.limit']),
      power_default_w: parseNum(row['power.default_limit']),
      power_draw_w: parseNum(row['power.draw']),
      util_pct: parseNum(row['utilization.gpu']),
      temp_c: parseNum(row['temperature.gpu']),
      pcie_gen_current: parseNum(row['pcie.gen.current']),
      pcie_gen_max: parseNum(row['pcie.gen.max']),
      pcie_width_current: parseNum(row['pcie.width.current']),
      pcie_width_max: parseNum(row['pcie.width.max']),
      slowdown_flags: [
        isActive(row.sw_power_cap) ? 'sw_power_cap' : null,
        isActive(row.hw_slowdown) ? 'hw_slowdown' : null,
        isActive(row.hw_thermal_slowdown) ? 'hw_thermal_slowdown' : null,
        isActive(row.hw_power_brake_slowdown) ? 'hw_power_brake_slowdown' : null,
      ].filter(Boolean),
    };
    gpus.push(gpu);

    if (gpu.power_limit_w !== null && gpu.power_default_w !== null && gpu.power_limit_w < gpu.power_default_w - 1) {
      findings.push({
        severity: 'FATAL',
        code: 'POWER_LIMIT_CAPPED',
        title: `GPU ${idx} (${gpu.name}): Power Limit Capped`,
        detail: `${gpu.power_limit_w} W configured vs ${gpu.power_default_w} W default TDP.`,
        runbook: `Restore via \`sudo nvidia-smi -i ${idx} -pl ${Math.round(gpu.power_default_w)}\` or disqualify host.`,
      });
    }
    if (gpu.slowdown_flags.length > 0) {
      findings.push({
        severity: 'FATAL',
        code: 'ACTIVE_THROTTLE_FLAG',
        title: `GPU ${idx} (${gpu.name}): Active Slowdown (${gpu.slowdown_flags.join(', ')})`,
        detail: `Clock slowdown flags active at ${gpu.temp_c ?? 'N/A'} C / ${gpu.power_draw_w ?? 'N/A'} W.`,
        runbook: 'Inspect thermals, PSU rails, and `nvidia-smi -q -d PERFORMANCE`.',
      });
    }
    if (gpu.util_pct !== null && gpu.util_pct <= 5 && gpu.power_draw_w !== null && gpu.power_draw_w >= 100) {
      findings.push({
        severity: 'CRITICAL',
        code: 'IDLE_POWER_ANOMALY',
        title: `GPU ${idx}: Abnormal Idle Power (${gpu.power_draw_w} W at ${gpu.util_pct}% util)`,
        detail: 'Idle GPU exceeds 100 W gate threshold.',
        runbook: 'Run `nvidia-smi --query-compute-apps=pid,used_memory --format=csv`.',
      });
    }
    if (gpu.temp_c !== null && gpu.temp_c >= 85) {
      findings.push({
        severity: 'CRITICAL',
        code: 'THERMAL_CRITICAL',
        title: `GPU ${idx}: Critical Temperature (${gpu.temp_c} C)`,
        detail: 'At or above thermal throttle envelope (>= 85 C).',
        runbook: 'Check rack cooling loop and fan curves immediately.',
      });
    }
    if (gpu.pcie_width_current !== null && gpu.pcie_width_max !== null && gpu.pcie_width_current < gpu.pcie_width_max) {
      findings.push({
        severity: 'FATAL',
        code: 'PCIE_WIDTH_DEGRADED',
        title: `GPU ${idx}: PCIe Lane Width Degraded (x${gpu.pcie_width_current} vs x${gpu.pcie_width_max})`,
        detail: 'Host-to-device PCIe bandwidth is cut due to reduced lane count.',
        runbook: 'Inspect riser seating / BIOS bifurcation or replace node.',
      });
    }
  });

  const hasFail = findings.some((f) => f.severity === 'FATAL' || f.severity === 'CRITICAL');
  const hasWarn = findings.some((f) => f.severity === 'WARN');
  const verdict = hasFail ? 'FAIL' : hasWarn ? 'WARN' : 'PASS';

  return {
    host_label: hostLabel,
    verdict,
    gpu_count: gpus.length,
    gpus,
    findings,
    summary:
      verdict === 'PASS'
        ? `PASS — ${gpus.length} GPU(s) cleared TDP, slowdown, thermal, and PCIe width gates.`
        : `${verdict} — ${findings.length} hardware gate finding(s) detected on ${hostLabel}.`,
  };
}

export function decodeNvrmXid(rawParams = {}) {
  const logText = String(rawParams.log_text || '').trim();
  if (!logText) {
    return { verdict: 'WARN', events: [], summary: 'WARN — Empty log_text provided.' };
  }

  const events = [];
  const xidRegex = /(?:NVRM:\s*)?Xid\s*\(PCI:([^)]+)\):\s*(\d+)(?:,\s*(.*))?/gi;
  let match;
  while ((match = xidRegex.exec(logText)) !== null) {
    const code = Number.parseInt(match[2], 10);
    const rule = XID_TABLE[code];
    events.push({
      pci: match[1].trim(),
      xid: code,
      severity: rule ? rule.severity : 'WARN',
      title: rule ? rule.title : `NVRM Xid ${code}`,
      meaning: rule ? rule.meaning : 'Unclassified NVIDIA kernel Xid event.',
      runbook: rule ? rule.runbook : 'Run `dcgmi diag -r 2` and inspect full `dmesg -T`.',
      raw_detail: (match[3] || '').trim(),
    });
  }

  // Fallback: allow direct numeric Xid input like "48, 79" or "Xid 79"
  if (events.length === 0) {
    const numMatches = logText.match(/\b(\d{1,3})\b/g) || [];
    for (const numStr of numMatches) {
      const code = Number.parseInt(numStr, 10);
      const rule = XID_TABLE[code];
      if (rule) {
        events.push({
          pci: 'manual-query',
          xid: code,
          severity: rule.severity,
          title: rule.title,
          meaning: rule.meaning,
          runbook: rule.runbook,
          raw_detail: '',
        });
      }
    }
  }

  const hasFail = events.some((e) => e.severity === 'FATAL' || e.severity === 'CRITICAL');
  const hasWarn = events.some((e) => e.severity === 'WARN');
  const verdict = events.length === 0 ? 'PASS' : hasFail ? 'FAIL' : hasWarn ? 'WARN' : 'PASS';

  return {
    verdict,
    events,
    summary:
      events.length === 0
        ? 'PASS — Zero NVRM Xid fault lines detected in supplied log.'
        : `${verdict} — Decoded ${events.length} NVRM Xid event(s): ${events.map((e) => `Xid ${e.xid}`).join(', ')}.`,
  };
}

export function compareCloudTco(rawParams = {}) {
  const awsHw = HARDWARE_PROFILES[rawParams.aws_hardware_id] || HARDWARE_PROFILES['aws-g5-xlarge'];
  const premHw = HARDWARE_PROFILES[rawParams.onprem_hardware_id] || HARDWARE_PROFILES['onprem-rtx-5090'];
  const tariff = TARIFFS[rawParams.tariff_region] || TARIFFS.US_INDUSTRIAL;

  const gpuCount = Math.max(1, Math.min(16, Math.round(Number(rawParams.gpu_count ?? 4) || 4)));
  const utilPct = Math.max(10, Math.min(100, Number(rawParams.utilization_pct ?? 65) || 65));
  const pue = Math.max(1.05, Math.min(2.2, Number(rawParams.pue ?? 1.35) || 1.35));
  const discountPct = Math.max(0, Math.min(60, Number(rawParams.aws_savings_discount_pct ?? 20) || 0));

  const awsInstances = Math.ceil(gpuCount / awsHw.gpusPerUnit);
  const activeHours = HOURS_PER_MONTH * (utilPct / 100);
  const awsMonthlyUsd =
    awsInstances * (awsHw.awsHourlyUsd || 1.006) * activeHours * (1 - discountPct / 100) + 120;

  const nodeCount = Math.ceil(gpuCount / (premHw.gpusPerUnit === 8 ? 8 : 4));
  const onPremCapexUsd = gpuCount * (premHw.capexPerGpuUsd || 2199) + nodeCount * (premHw.hostOverheadUsd || 1800);
  const loadFactor = 0.18 + 0.72 * (utilPct / 100);
  const avgWatts = gpuCount * premHw.tdpW * loadFactor + nodeCount * premHw.hostIdleW;
  const monthlyPowerUsd = (avgWatts / 1000) * pue * HOURS_PER_MONTH * tariff.usdPerKwh;
  const onPremMonthlyOpexUsd = monthlyPowerUsd + 150;

  const curve = [];
  for (let m = 0; m <= 36; m++) {
    curve.push({
      month: m,
      aws_usd: Math.round(awsMonthlyUsd * m),
      onprem_usd: Math.round(onPremCapexUsd + onPremMonthlyOpexUsd * m),
    });
  }

  const aws36mUsd = awsMonthlyUsd * 36;
  const onPrem36mUsd = onPremCapexUsd + onPremMonthlyOpexUsd * 36;
  const monthlyDelta = awsMonthlyUsd - onPremMonthlyOpexUsd;
  let paybackMonths = null;
  if (monthlyDelta > 0) {
    const exact = onPremCapexUsd / monthlyDelta;
    if (exact <= 36) paybackMonths = Number(exact.toFixed(1));
  }

  return {
    aws_label: `${awsInstances}x ${awsHw.label}`,
    onprem_label: `${gpuCount}x ${premHw.gpuModel}`,
    tariff_label: tariff.label,
    utilization_pct: utilPct,
    pue,
    aws_monthly_usd: Math.round(awsMonthlyUsd),
    aws_36m_usd: Math.round(aws36mUsd),
    onprem_capex_usd: Math.round(onPremCapexUsd),
    onprem_monthly_power_usd: Math.round(monthlyPowerUsd),
    onprem_monthly_opex_usd: Math.round(onPremMonthlyOpexUsd),
    onprem_36m_usd: Math.round(onPrem36mUsd),
    delta_36m_usd: Math.round(aws36mUsd - onPrem36mUsd),
    payback_months: paybackMonths,
    curve,
  };
}

export const SITE_ACTIONS = {
  calculate_vram_roofline: {
    ownerAgent: 'vram_physicist',
    run: calculateVramRoofline,
  },
  audit_nvidia_smi_snapshot: {
    ownerAgent: 'gpu_gate_auditor',
    run: auditNvidiaSmiSnapshot,
  },
  decode_nvrm_xid: {
    ownerAgent: 'gpu_gate_auditor',
    run: decodeNvrmXid,
  },
  compare_cloud_tco: {
    ownerAgent: 'vram_physicist',
    run: compareCloudTco,
  },
};

export function executeSiteAction(actionName, params = {}) {
  const entry = SITE_ACTIONS[actionName];
  if (!entry) {
    throw new Error(`Unknown Site Action: ${actionName}`);
  }
  return {
    ok: true,
    action: actionName,
    owner_agent: entry.ownerAgent,
    execution_mode: 'local-browser-deterministic',
    data: entry.run(params),
  };
}
