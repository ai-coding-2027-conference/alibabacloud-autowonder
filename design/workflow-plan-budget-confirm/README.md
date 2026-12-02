# 交付规划原型 · 预算约束与人工确认

工单 10233 / SDLC 步骤 10031（交互设计）的可运行前端原型。仅桌面 Web（≥1280px），使用模拟数据，不连接后端。

## 运行

```bash
cd design/workflow-plan-budget-confirm
python3 -m http.server 4173
# 打开 http://127.0.0.1:4173/
```

无需安装依赖。`app.js` 通过 ES Module 加载 `rules.mjs` 与 `evaluator.mjs`，因此必须经 HTTP 访问，不能直接双击 `index.html`。

## 原型逻辑自检

```bash
node design/workflow-plan-budget-confirm/verify.mjs
```

在 Node 中直接执行求值/确认契约，覆盖 spec 的 S1–S6 关键断言（非浏览器 E2E）。

## 演示场景

页面右侧“演示场景”用于评审各状态：

| 场景 | 预期 |
| --- | --- |
| 可行草案 | 需求类型，预算 480 = 必做合计，草案可确认；可选步骤给出跳过原因 |
| 缺少能力 | 精简小队缺 PRODUCT_DESIGNER → 必做步骤阻塞，确认不可用 |
| 预算不足 | 预算 479 → 必做合计缺口 1 分钟，必做步骤不被删除 |
| 可选决胜 | 同优先级 integrate/smoke 仅够一项，integrate 按步骤键胜出 |
| 只读成员 | 输入与操作禁用，仅可查看能力说明与规则目录 |
| 规则过期 | 预览后模拟目录升级到 v2，确认报 13034，需重新预览 |
| 跨空间仓库 | 引用 #90099 返回 13031，且不泄露外部元数据 |
| 能力换序（S1） | 能力顺序置换后草案哈希不变 |

## 文件

- `index.html` / `styles.css`：创建页占位 + 右侧独立规划面板
- `rules.mjs`：版本化规则目录（workflow-plan-v1，与后端目录同构）
- `evaluator.mjs`：输入规范化、能力投影、必做优先、可选稳定排序、草案哈希、确认幂等
- `app.js`：面板交互与状态（草案 / 阻塞 / 已确认 / 过期 / 只读）
- `verify.mjs`：S1–S6 关键断言

原型哈希使用 SHA-256，与后端 `draftHash` 的规范串一致；确认存储是内存模拟，不代表真实审计表。
