/* 纯逻辑验证：金额、运费、起订量、库存、表单校验 */
const assert = require('node:assert');
const L = require('../logic.js');

const tests = [];
function test(name, fn) { tests.push({ name, fn }); }

test('金额与总箱数按整箱价格累计', () => {
  const t = L.computeTotals([
    { price: 96, qty: 6 },
    { price: 58, qty: 10 },
    { price: 72, qty: 1 }
  ]);
  assert.strictEqual(t.amount, 1228);
  assert.strictEqual(t.cases, 17);
  assert.strictEqual(t.skuCount, 3);
});

test('未满 2000 元收取 20 元运费，满额免运费', () => {
  assert.strictEqual(L.computeTotals([{ price: 100, qty: 10 }]).freight, 20);
  assert.strictEqual(L.computeTotals([{ price: 100, qty: 20 }]).freight, 0);
  assert.strictEqual(L.computeTotals([{ price: 100, qty: 20 }]).payable, 2000);
  assert.strictEqual(L.computeTotals([]).freight, 0);
});

test('起订金额不足时给出差额', () => {
  const t = L.computeTotals([{ price: 50, qty: 10 }]);
  assert.strictEqual(t.shortfall, 500);
  const errs = L.validateCart([{ id: 'A', name: 'A', price: 50, qty: 10, stock: 99, moq: 1 }]);
  assert.ok(errs.some((e) => e.code === 'BELOW_MIN_AMOUNT'));
});

test('低于起订量与超库存均被拦截', () => {
  const errs = L.validateCart([
    { id: 'A', name: 'A', price: 600, qty: 1, stock: 99, moq: 2 },
    { id: 'B', name: 'B', price: 600, qty: 30, stock: 20, moq: 1 }
  ]);
  assert.ok(errs.some((e) => e.code === 'BELOW_MOQ' && e.skuId === 'A'));
  assert.ok(errs.some((e) => e.code === 'OVER_STOCK' && e.skuId === 'B'));
});

test('空清单不可提交', () => {
  const errs = L.validateCart([]);
  assert.strictEqual(errs.length, 1);
  assert.strictEqual(errs[0].code, 'EMPTY_CART');
});

test('数量被限制在 0..库存', () => {
  const item = { stock: 12 };
  assert.strictEqual(L.clampQty(item, '99'), 12);
  assert.strictEqual(L.clampQty(item, '-3'), 0);
  assert.strictEqual(L.clampQty(item, 'abc'), 0);
  assert.strictEqual(L.clampQty(item, '5'), 5);
});

test('收货信息必填与手机号格式校验', () => {
  assert.ok(L.validateForm({ receiver: '', phone: '123', address: '短' }, '2026-12-02').receiver);
  assert.ok(L.validateForm({ receiver: '张', phone: '1380013800', address: '浙江省某某路 1 号' }, '2026-12-02').phone);
  assert.ok(L.validateForm({ receiver: '张', phone: '13800138000', address: '浙江省某某路 1 号', date: '2026-12-01' }, '2026-12-02').date);
  assert.deepStrictEqual(L.validateForm({ receiver: '张', phone: '13800138000', address: '浙江省某某路 1 号', date: '2026-12-03' }, '2026-12-02'), {});
});

test('订单号按日期 + 序号生成', () => {
  assert.strictEqual(L.makeOrderNo(new Date(2026, 11, 2), 3), 'DO20261202003');
});

test('加一天处理跨月', () => {
  assert.strictEqual(L.addDays('2026-11-30', 1), '2026-12-01');
});

let failed = 0;
for (const t of tests) {
  try {
    t.fn();
    console.log('PASS  ' + t.name);
  } catch (e) {
    failed += 1;
    console.error('FAIL  ' + t.name + '\n      ' + e.message);
  }
}
console.log('---');
console.log('total=' + tests.length + ' failed=' + failed);
process.exit(failed ? 1 : 0);
