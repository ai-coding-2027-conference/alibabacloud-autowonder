// 交付规划规则目录（原型）。键、分钟、优先级与前置关系对齐 spec.md 与已交付的 WorkflowPlanRules VERSION。
// 修改目录内容必须同步提升版本号，否则旧预览会被误判为仍有效。

export let RULES_VERSION = 'workflow-plan-v1';

export function setRulesVersion(version) {
  RULES_VERSION = version;
}

export const CAP = {
  REQ_CLARIFIER: 'AW_REQ_CLARIFIER',
  DESIGNER: 'PRODUCT_DESIGNER',
  DEV: 'AW_FS_DEV',
  CR: 'AW_CR',
  QA: 'AW_QA',
  DBA: 'AW_DBA',
  E2E: 'AW_E2E_MAINTAINER',
  RELEASE: 'AW_MERGE_RELEASE_DEPLOY',
};

const rule = (key, name, required, minutes, priority, capabilities, prerequisites) => ({
  key,
  name,
  required,
  minutes,
  priority,
  capabilities,
  prerequisites,
});

const REQ = [
  rule('analyze', '需求分析', true, 60, 0, [CAP.REQ_CLARIFIER], []),
  rule('design', '交互设计', true, 90, 0, [CAP.DESIGNER], ['analyze']),
  rule('implement', '编码实现', true, 180, 0, [CAP.DEV], ['analyze']),
  rule('review', '代码评审', true, 60, 0, [CAP.CR], ['implement']),
  rule('verify', '定向测试', true, 90, 0, [CAP.QA], ['implement']),
  rule('dba', '数据库影响评估', false, 30, 1, [CAP.DBA], ['implement']),
  rule('integrate', '集成检查', false, 30, 2, [CAP.RELEASE], ['review']),
  rule('smoke', '冒烟检查', false, 45, 2, [CAP.E2E], ['verify']),
  rule('release', '发布准备', false, 20, 3, [CAP.RELEASE], ['integrate']),
];

const TASK = [
  rule('implement', '编码实现', true, 120, 0, [CAP.DEV], []),
  rule('review', '代码评审', true, 45, 0, [CAP.CR], ['implement']),
  rule('verify', '定向测试', true, 60, 0, [CAP.QA], ['implement']),
  rule('dba', '数据库影响评估', false, 30, 1, [CAP.DBA], ['implement']),
  rule('integrate', '集成检查', false, 25, 2, [CAP.RELEASE], ['review']),
  rule('smoke', '冒烟检查', false, 30, 2, [CAP.E2E], ['verify']),
  rule('release', '发布准备', false, 15, 3, [CAP.RELEASE], ['integrate']),
];

const BUG = [
  rule('analyze', '缺陷分析', true, 30, 0, [CAP.REQ_CLARIFIER], []),
  rule('implement', '缺陷修复', true, 90, 0, [CAP.DEV], ['analyze']),
  rule('verify', '定向测试', true, 45, 0, [CAP.QA], ['implement']),
  rule('review', '代码评审', false, 30, 1, [CAP.CR], ['implement']),
  rule('regression', '缺陷回归', false, 40, 2, [CAP.E2E], ['verify']),
  rule('release', '发布准备', false, 15, 3, [CAP.RELEASE], ['review']),
];

export const CATALOG = { REQ, TASK, BUG };

export const WORK_TYPE_LABEL = { REQ: '需求', TASK: '任务', BUG: '缺陷' };

export function stepsFor(workType) {
  return CATALOG[workType] ?? null;
}
