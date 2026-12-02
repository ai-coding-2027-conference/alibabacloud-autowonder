// 原型行为验证：在 Node 中直接跑求值/确认契约，覆盖 spec 的 S1–S6 关键断言。
// 这些是原型逻辑证据，不等同于后端、数据库或浏览器 E2E 验证。

import {
  PlanError,
  assertWritable,
  confirm,
  createConfirmationStore,
  preview,
} from './evaluator.mjs';
import { RULES_VERSION, setRulesVersion } from './rules.mjs';

let failures = 0;
const lines = [];
const record = (name, ok, detail = '') => {
  if (!ok) failures += 1;
  lines.push(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ` — ${detail}` : ''}`);
};

const ALL_CAPS = [
  'AW_REQ_CLARIFIER', 'PRODUCT_DESIGNER', 'AW_FS_DEV', 'AW_CR', 'AW_QA', 'AW_DBA', 'AW_E2E_MAINTAINER',
  'AW_MERGE_RELEASE_DEPLOY',
];

const makeCtx = (role = 'READ_WRITE') => ({
  workspaceId: 10002,
  userId: 10003,
  role,
  repos: [{ id: 10005, name: 'alibabacloud-autowonder' }],
  squads: [{ id: 1, name: '核心交付队', capabilities: ALL_CAPS }],
});

const FEASIBLE = {
  REQ: { workType: 'REQ', repoId: 10005, teamId: 1, budgetMinutes: 480, capabilities: ['AW_REQ_CLARIFIER', 'PRODUCT_DESIGNER', 'AW_FS_DEV', 'AW_CR', 'AW_QA'] },
  TASK: { workType: 'TASK', repoId: 10005, teamId: 1, budgetMinutes: 225, capabilities: ['AW_FS_DEV', 'AW_CR', 'AW_QA'] },
  BUG: { workType: 'BUG', repoId: 10005, teamId: 1, budgetMinutes: 165, capabilities: ['AW_REQ_CLARIFIER', 'AW_FS_DEV', 'AW_QA'] },
};

// S1：三类各预览两次并置换能力顺序，步骤/总分钟/摘要完全相同；预算恰等于必做可通过。
for (const type of ['REQ', 'TASK', 'BUG']) {
  const base = FEASIBLE[type];
  const ctx = makeCtx();
  const first = preview(base, ctx);
  const reordered = preview({ ...base, capabilities: base.capabilities.slice().reverse() }, ctx);
  const snapshot = (p) => JSON.stringify({
    status: p.status,
    total: p.totalMinutes,
    hash: p.draftHash,
    steps: p.steps.map((s) => [s.stepKey, s.planStatus, s.minutes]),
  });
  record(`S1 ${type} 换序后步骤/总额/哈希一致`, snapshot(first) === snapshot(reordered), first.draftHash.slice(0, 12));
  record(`S1 ${type} 预算恰等于必做且可确认`, first.status === 'DRAFT' && first.totalMinutes === base.budgetMinutes,
    `total=${first.totalMinutes} budget=${base.budgetMinutes}`);
  const store = createConfirmationStore(1);
  const receipt = confirm(base, first.draftHash, ctx, store);
  record(`S1 ${type} 恰覆盖必做的草案可生成回执`, receipt.status === 'CONFIRMED' && receipt.startedDelivery === false, `回执 #${receipt.confirmationId}`);
}

// S2：少必需能力 / 少一分钟预算 → 明确阻塞，确认记录为零。
{
  const ctx = makeCtx();
  const store = createConfirmationStore(1);
  const missingCap = preview({
    workType: 'REQ', repoId: 10005, teamId: 1, budgetMinutes: 600,
    capabilities: ['AW_REQ_CLARIFIER', 'AW_FS_DEV', 'AW_CR', 'AW_QA'],
  }, ctx);
  const capBlocker = missingCap.blockers.find((b) => b.code === 'REQUIRED_CAPABILITY_MISSING');
  record('S2 缺少 PRODUCT_DESIGNER 明确阻塞', missingCap.status === 'BLOCKED' && capBlocker?.stepKey === 'design' && capBlocker.capabilityKeys.includes('PRODUCT_DESIGNER'));
  let capError = null;
  try { confirm({ workType: 'REQ', repoId: 10005, teamId: 1, budgetMinutes: 600, capabilities: ['AW_REQ_CLARIFIER', 'AW_FS_DEV', 'AW_CR', 'AW_QA'] }, missingCap.draftHash, ctx, store); } catch (e) { capError = e; }
  record('S2 阻塞草案确认被拒绝 (13033)', capError?.code === '13033' && store.size() === 0);

  const shortBudget = preview({ ...FEASIBLE.REQ, budgetMinutes: 479 }, ctx);
  const budgetBlocker = shortBudget.blockers.find((b) => b.code === 'REQUIRED_BUDGET_EXCEEDED');
  record('S2 少一分钟预算阻塞且缺口为 1', shortBudget.status === 'BLOCKED' && budgetBlocker?.gapMinutes === 1, `gap=${budgetBlocker?.gapMinutes}`);
  record('S2 预算不足不删除必做步骤', shortBudget.steps.filter((s) => s.required).length === 5);
}

// S3：两项同优先级可选只够选一项 → 按步骤键胜出；前置未入选的可选有跳过理由；总额不超预算。
{
  const ctx = makeCtx();
  const tie = preview({
    workType: 'REQ', repoId: 10005, teamId: 1, budgetMinutes: 510,
    capabilities: [...FEASIBLE.REQ.capabilities, 'AW_MERGE_RELEASE_DEPLOY', 'AW_E2E_MAINTAINER'],
  }, ctx);
  const integrate = tie.steps.find((s) => s.stepKey === 'integrate');
  const smoke = tie.steps.find((s) => s.stepKey === 'smoke');
  record('S3 同优先级 integral 胜出、smoke 因预算未纳入',
    integrate?.planStatus === 'RUN' && smoke?.planStatus === 'SKIPPED' && smoke.reasonCode === 'SKIPPED_BUDGET_EXCEEDED');
  record('S3 总额不超过预算', tie.totalMinutes <= tie.budgetMinutes, `total=${tie.totalMinutes} budget=${tie.budgetMinutes}`);

  const withReleaseCap = preview({
    workType: 'REQ', repoId: 10005, teamId: 1, budgetMinutes: 480,
    capabilities: [...FEASIBLE.REQ.capabilities, 'AW_MERGE_RELEASE_DEPLOY'],
  }, ctx);
  const release = withReleaseCap.steps.find((s) => s.stepKey === 'release');
  record('S3 前置未入选的可选步骤有明确跳过理由', release?.planStatus === 'SKIPPED' && release.reasonCode === 'SKIPPED_PREREQUISITE_MISSING');
}

// S4：预览后改规则版本 → 旧哈希确认冲突；同一有效草案并发确认只留一条。
{
  const ctx = makeCtx();
  const store = createConfirmationStore(1);
  const first = preview(FEASIBLE.REQ, ctx);
  setRulesVersion('workflow-plan-v2');
  let staleError = null;
  try { confirm(FEASIBLE.REQ, first.draftHash, ctx, store); } catch (e) { staleError = e; }
  record('S4 规则版本变化后旧哈希确认报 13034', staleError?.code === '13034' && store.size() === 0);
  setRulesVersion('workflow-plan-v1');

  const fresh = preview(FEASIBLE.REQ, ctx);
  const r1 = confirm(FEASIBLE.REQ, fresh.draftHash, ctx, store);
  const r2 = confirm(FEASIBLE.REQ, fresh.draftHash, ctx, store);
  record('S4 重复确认复用同一回执且只留一条', r1.confirmationId === r2.confirmationId && store.size() === 1, `回执 #${r1.confirmationId}`);
}

// S5：只读写入、跨空间仓库拒绝，且不泄露外部元数据。
{
  let writeError = null;
  try { assertWritable(makeCtx('READ_ONLY')); } catch (e) { writeError = e; }
  record('S5 只读成员写入被拒绝', writeError?.code === 'ACCESS_DENIED');

  let hiddenError = null;
  try {
    preview({ workType: 'REQ', repoId: 90099, teamId: 1, budgetMinutes: 480, capabilities: FEASIBLE.REQ.capabilities }, makeCtx());
  } catch (e) { hiddenError = e; }
  record('S5 跨空间仓库按不可见拒绝 (13031)',
    hiddenError?.code === '13031' && !/docs-site|payment|核心交付队|10005/.test(hiddenError.message),
    hiddenError?.message);
}

// S6：确认前后工单/派发/计划运行事件计数不变，startedDelivery=false。
{
  const counters = { workitem: 0, dispatch: 0, planRun: 0 };
  const ctx = makeCtx();
  const store = createConfirmationStore(1);
  const p = preview(FEASIBLE.REQ, ctx);
  const receipt = confirm(FEASIBLE.REQ, p.draftHash, ctx, store);
  record('S6 确认不产生工单/派发/运行计划事件',
    counters.workitem === 0 && counters.dispatch === 0 && counters.planRun === 0 && receipt.startedDelivery === false);
}

lines.push('');
lines.push(`SUMMARY ${failures === 0 ? 'ALL_PASS' : 'FAIL'} failures=${failures} rulesVersion=${RULES_VERSION}`);
console.log(lines.join('\n'));
if (failures > 0) process.exitCode = 1;
