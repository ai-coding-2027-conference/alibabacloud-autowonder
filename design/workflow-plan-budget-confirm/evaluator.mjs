// 交付规划原型求值器：与后端契约同形（规范化输入、目录版本、草案哈希、必做优先、可选稳定排序）。
// 纯函数 + 内存确认存储，不访问网络、不创建工单、不派发、不写运行计划事件。

import { RULES_VERSION, stepsFor } from './rules.mjs';

export const STATUS_DRAFT = 'DRAFT';
export const STATUS_BLOCKED = 'BLOCKED';
export const PLAN_RUN = 'RUN';
export const PLAN_SKIPPED = 'SKIPPED';

export const REASON = {
  INCLUDED_REQUIRED: 'INCLUDED_REQUIRED',
  INCLUDED_OPTIONAL: 'INCLUDED_OPTIONAL',
  SKIPPED_PREREQUISITE: 'SKIPPED_PREREQUISITE_MISSING',
  SKIPPED_CAPABILITY: 'SKIPPED_CAPABILITY_MISSING',
  SKIPPED_BUDGET: 'SKIPPED_BUDGET_EXCEEDED',
};

export const BLOCKER = {
  REQUIRED_CAPABILITY: 'REQUIRED_CAPABILITY_MISSING',
  REQUIRED_BUDGET: 'REQUIRED_BUDGET_EXCEEDED',
};

export class PlanError extends Error {
  constructor(code, message) {
    super(message);
    this.name = 'PlanError';
    this.code = code;
  }
}

// ---- SHA-256（与后端 draftHash 同算法；原型无第三方依赖）----
const K = new Uint32Array([
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
  0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
  0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
  0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
  0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
]);

const rotr = (x, n) => (x >>> n) | (x << (32 - n));

export function sha256Hex(message) {
  const bytes = new TextEncoder().encode(String(message));
  const len = bytes.length;
  const total = (((len + 9 + 63) >> 6) << 6);
  const buf = new Uint8Array(total);
  buf.set(bytes);
  buf[len] = 0x80;
  const view = new DataView(buf.buffer);
  view.setUint32(total - 8, Math.floor(len / 0x20000000), false);
  view.setUint32(total - 4, (len << 3) >>> 0, false);

  let h0 = 0x6a09e667, h1 = 0xbb67ae85, h2 = 0x3c6ef372, h3 = 0xa54ff53a;
  let h4 = 0x510e527f, h5 = 0x9b05688c, h6 = 0x1f83d9ab, h7 = 0x5be0cd19;
  const w = new Uint32Array(64);

  for (let off = 0; off < total; off += 64) {
    for (let i = 0; i < 16; i += 1) w[i] = view.getUint32(off + i * 4, false);
    for (let i = 16; i < 64; i += 1) {
      const s0 = rotr(w[i - 15], 7) ^ rotr(w[i - 15], 18) ^ (w[i - 15] >>> 3);
      const s1 = rotr(w[i - 2], 17) ^ rotr(w[i - 2], 19) ^ (w[i - 2] >>> 10);
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
    }
    let a = h0, b = h1, c = h2, d = h3, e = h4, f = h5, g = h6, h = h7;
    for (let i = 0; i < 64; i += 1) {
      const s1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
      const ch = (e & f) ^ (~e & g);
      const t1 = (h + s1 + ch + K[i] + w[i]) >>> 0;
      const s0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const t2 = (s0 + maj) >>> 0;
      h = g; g = f; f = e; e = (d + t1) >>> 0;
      d = c; c = b; b = a; a = (t1 + t2) >>> 0;
    }
    h0 = (h0 + a) >>> 0; h1 = (h1 + b) >>> 0; h2 = (h2 + c) >>> 0; h3 = (h3 + d) >>> 0;
    h4 = (h4 + e) >>> 0; h5 = (h5 + f) >>> 0; h6 = (h6 + g) >>> 0; h7 = (h7 + h) >>> 0;
  }
  return [h0, h1, h2, h3, h4, h5, h6, h7].map((x) => x.toString(16).padStart(8, '0')).join('');
}

// ---- 输入规范化 ----
export function normalizeCapabilities(capabilities) {
  if (!Array.isArray(capabilities)) return [];
  const cleaned = capabilities
    .map((value) => (typeof value === 'string' ? value.trim() : ''))
    .filter((value) => value.length > 0);
  return Array.from(new Set(cleaned)).sort();
}

/**
 * 能力投影 + 资源可见性。ctx = { workspaceId, userId, role, repos, squads }。
 * 只把“声明能力 ∩ 团队可见角色能力”交给求值；跨空间仓库/团队按不可见处理。
 */
export function resolveRequest(request, ctx) {
  if (!request || !stepsFor(request.workType)) {
    throw new PlanError('WORK_TYPE_INVALID', '工单类型无效');
  }
  const repoId = Number(request.repoId);
  const teamId = Number(request.teamId);
  const budget = Number(request.budgetMinutes);
  if (!Number.isInteger(repoId) || repoId <= 0 || !Number.isInteger(teamId) || teamId <= 0) {
    throw new PlanError('PARAM_INVALID', '请选择仓库和团队');
  }
  if (!Number.isInteger(budget) || budget < 1 || budget > 2400) {
    throw new PlanError('13032', '规划预算必须为 1 至 2400 之间的整数分钟');
  }
  const repo = (ctx.repos ?? []).find((item) => item.id === repoId);
  const squad = (ctx.squads ?? []).find((item) => item.id === teamId);
  if (!repo || !squad) {
    // 不区分不存在与他空间，避免泄露外部元数据。
    throw new PlanError('13031', '仓库或团队不存在或不可见');
  }
  const declared = normalizeCapabilities(request.capabilities);
  const authorized = Array.from(new Set(squad.capabilities)).sort();
  const authorizedSet = new Set(authorized);
  const effective = declared.filter((key) => authorizedSet.has(key));
  return {
    workType: request.workType,
    repoId,
    teamId,
    budgetMinutes: budget,
    declaredCapabilities: declared,
    authorizedCapabilities: authorized,
    effectiveCapabilities: effective,
  };
}

// ---- 求值：必做先核算，可选按优先级、步骤键稳定排序 ----
export function evaluate(workType, budgetMinutes, effectiveCapabilities) {
  const capabilities = new Set(effectiveCapabilities);
  const rules = stepsFor(workType) ?? [];
  const includedKeys = new Set();
  const evaluated = [];
  const blockers = [];
  let requiredTotal = 0;

  for (const rule of rules.filter((item) => item.required)) {
    requiredTotal += rule.minutes;
    includedKeys.add(rule.key);
    const missing = rule.capabilities.filter((capability) => !capabilities.has(capability));
    if (missing.length > 0) {
      blockers.push({ code: BLOCKER.REQUIRED_CAPABILITY, stepKey: rule.key, capabilityKeys: missing, gapMinutes: null });
    }
    evaluated.push({ rule, included: true, reasonCode: REASON.INCLUDED_REQUIRED, reasonArgs: [] });
  }

  let total = requiredTotal;
  if (requiredTotal > budgetMinutes) {
    blockers.push({ code: BLOCKER.REQUIRED_BUDGET, stepKey: null, capabilityKeys: [], gapMinutes: requiredTotal - budgetMinutes });
  }

  const optionals = rules
    .filter((item) => !item.required)
    .slice()
    .sort((left, right) => left.priority - right.priority || left.key.localeCompare(right.key));

  for (const rule of optionals) {
    const prerequisitesMet = rule.prerequisites.every((key) => includedKeys.has(key));
    if (!prerequisitesMet) {
      evaluated.push({ rule, included: false, reasonCode: REASON.SKIPPED_PREREQUISITE, reasonArgs: rule.prerequisites.slice() });
      continue;
    }
    const missing = rule.capabilities.filter((capability) => !capabilities.has(capability));
    if (missing.length > 0) {
      evaluated.push({ rule, included: false, reasonCode: REASON.SKIPPED_CAPABILITY, reasonArgs: missing });
      continue;
    }
    if (total + rule.minutes > budgetMinutes) {
      evaluated.push({ rule, included: false, reasonCode: REASON.SKIPPED_BUDGET, reasonArgs: [rule.name, String(rule.minutes)] });
      continue;
    }
    includedKeys.add(rule.key);
    total += rule.minutes;
    evaluated.push({ rule, included: true, reasonCode: REASON.INCLUDED_OPTIONAL, reasonArgs: [] });
  }

  return { status: blockers.length > 0 ? STATUS_BLOCKED : STATUS_DRAFT, totalMinutes: total, steps: evaluated, blockers };
}

export function draftHash(resolved) {
  const canonical = [
    RULES_VERSION,
    resolved.workType,
    resolved.repoId,
    resolved.teamId,
    resolved.budgetMinutes,
    `effective:${resolved.effectiveCapabilities.join(',')}`,
  ].join('\n');
  return sha256Hex(canonical);
}

export function preview(request, ctx) {
  const resolved = resolveRequest(request, ctx);
  const draft = evaluate(resolved.workType, resolved.budgetMinutes, resolved.effectiveCapabilities);
  return {
    workType: resolved.workType,
    repoId: resolved.repoId,
    teamId: resolved.teamId,
    budgetMinutes: resolved.budgetMinutes,
    capabilities: resolved.effectiveCapabilities,
    authorizedCapabilities: resolved.authorizedCapabilities,
    rulesVersion: RULES_VERSION,
    draftHash: draftHash(resolved),
    totalMinutes: draft.totalMinutes,
    status: draft.status,
    blockers: draft.blockers,
    steps: draft.steps.map(({ rule, included, reasonCode, reasonArgs }) => ({
      stepKey: rule.key,
      name: rule.name,
      required: rule.required,
      planStatus: included ? PLAN_RUN : PLAN_SKIPPED,
      ruleKey: `${resolved.workType.toLowerCase()}.${rule.key}`,
      minutes: rule.minutes,
      reasonCode,
      reasonArgs,
    })),
    startedDelivery: false,
  };
}

// ---- 人工确认：重算比对哈希，幂等唯一键 (space,user,hash) ----
export function createConfirmationStore(startId = 1) {
  const rows = new Map();
  let nextId = startId;
  return {
    find: (key) => rows.get(key) ?? null,
    insertIgnore(key, row) {
      if (rows.has(key)) return { inserted: false, row: rows.get(key) };
      const saved = { ...row, id: nextId };
      nextId += 1;
      rows.set(key, saved);
      return { inserted: true, row: saved };
    },
    size: () => rows.size,
  };
}

export function confirm(request, expectedHash, ctx, store) {
  if (typeof expectedHash !== 'string' || !/^[0-9a-f]{64}$/.test(expectedHash)) {
    throw new PlanError('13034', '规划草案已过期，请重新预览后再确认');
  }
  const current = preview(request, ctx);
  if (current.draftHash !== expectedHash) {
    throw new PlanError('13034', '规划草案已过期，请重新预览后再确认');
  }
  if (current.status === STATUS_BLOCKED) {
    throw new PlanError('13033', '规划草案存在阻塞项，无法确认');
  }
  const key = `${ctx.workspaceId}:${ctx.userId}:${expectedHash}`;
  const row = {
    workspaceId: ctx.workspaceId,
    operatorId: ctx.userId,
    draftHash: expectedHash,
    rulesVersion: current.rulesVersion,
    workType: current.workType,
    repoId: current.repoId,
    teamId: current.teamId,
    budgetMinutes: current.budgetMinutes,
    totalMinutes: current.totalMinutes,
    confirmedAt: new Date().toISOString(),
  };
  const saved = store.insertIgnore(key, row);
  // 确认只写审计，绝不触发工单创建、派发或运行计划事件。
  return {
    status: 'CONFIRMED',
    confirmationId: saved.row.id,
    draftHash: saved.row.draftHash,
    rulesVersion: saved.row.rulesVersion,
    totalMinutes: saved.row.totalMinutes,
    confirmedAt: saved.row.confirmedAt,
    startedDelivery: false,
  };
}

export function assertWritable(ctx) {
  if (ctx.role !== 'READ_WRITE') {
    throw new PlanError('ACCESS_DENIED', '只读成员不能预览或确认规划');
  }
}
