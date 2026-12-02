/* 订货规则（纯函数，便于与页面逻辑分别验证） */
(function (root) {
  const RULES = {
    minAmount: 1000,
    freeFreightThreshold: 2000,
    freight: 20
  };

  function round2(n) {
    return Math.round((Number(n) + Number.EPSILON) * 100) / 100;
  }

  function money(n) {
    return '¥' + round2(n).toFixed(2);
  }

  function computeTotals(lines) {
    let amount = 0;
    let cases = 0;
    let skuCount = 0;
    (lines || []).forEach(function (line) {
      if (!line || !(line.qty > 0)) return;
      amount += line.price * line.qty;
      cases += line.qty;
      skuCount += 1;
    });
    amount = round2(amount);
    const freight = skuCount === 0
      ? 0
      : (amount >= RULES.freeFreightThreshold ? 0 : RULES.freight);
    return {
      skuCount: skuCount,
      cases: cases,
      amount: amount,
      freight: freight,
      payable: round2(amount + freight),
      minAmount: RULES.minAmount,
      freeFreightThreshold: RULES.freeFreightThreshold,
      shortfall: Math.max(0, round2(RULES.minAmount - amount))
    };
  }

  function validateCart(lines) {
    const list = lines || [];
    const errors = [];
    if (list.length === 0) {
      errors.push({ code: 'EMPTY_CART', message: '请先选择商品后再提交' });
      return errors;
    }
    list.forEach(function (line) {
      if (line.qty < line.moq) {
        errors.push({
          code: 'BELOW_MOQ',
          skuId: line.id,
          message: line.name + ' 起订量为 ' + line.moq + ' 箱'
        });
      }
      if (line.qty > line.stock) {
        errors.push({
          code: 'OVER_STOCK',
          skuId: line.id,
          message: line.name + ' 可订库存仅剩 ' + line.stock + ' 箱'
        });
      }
    });
    const totals = computeTotals(list);
    if (totals.amount < RULES.minAmount) {
      errors.push({
        code: 'BELOW_MIN_AMOUNT',
        message: '商品金额未达到起订金额 ¥' + RULES.minAmount.toFixed(2) +
          '，还差 ' + money(totals.shortfall)
      });
    }
    return errors;
  }

  function validateForm(form, todayIso) {
    const fieldErrors = {};
    const source = form || {};
    if (!String(source.receiver || '').trim()) {
      fieldErrors.receiver = '请填写收货人';
    }
    if (!/^1\d{10}$/.test(String(source.phone || '').trim())) {
      fieldErrors.phone = '请输入 11 位手机号';
    }
    if (String(source.address || '').trim().length < 6) {
      fieldErrors.address = '请填写完整的收货地址';
    }
    if (source.date && todayIso && source.date < todayIso) {
      fieldErrors.date = '期望到货日期不能早于今天';
    }
    return fieldErrors;
  }

  function clampQty(item, qty) {
    let n = parseInt(qty, 10);
    if (isNaN(n)) n = 0;
    if (n < 0) n = 0;
    if (n > item.stock) n = item.stock;
    return n;
  }

  function makeOrderNo(now, seq) {
    const d = now || new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return 'DO' + y + m + day + String(seq || 1).padStart(3, '0');
  }

  function addDays(iso, days) {
    const d = new Date(iso + 'T00:00:00');
    d.setDate(d.getDate() + days);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return y + '-' + m + '-' + day;
  }

  const api = {
    RULES: RULES,
    round2: round2,
    money: money,
    computeTotals: computeTotals,
    validateCart: validateCart,
    validateForm: validateForm,
    clampQty: clampQty,
    makeOrderNo: makeOrderNo,
    addDays: addDays
  };

  root.OrderLogic = api;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);
