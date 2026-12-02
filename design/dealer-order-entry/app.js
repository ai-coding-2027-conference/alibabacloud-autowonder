/* 原型交互逻辑（纯前端 + 模拟数据） */
(function () {
  const L = window.OrderLogic;
  const products = window.MOCK.products;
  const STORAGE_KEY = 'dealer-order-proto-orders-v1';
  const STATUS = {
    pending: { label: '待确认', cls: 'pending' },
    confirmed: { label: '已确认', cls: 'confirmed' },
    shipping: { label: '配送中', cls: 'shipping' },
    done: { label: '已完成', cls: 'done' },
    canceled: { label: '已取消', cls: 'canceled' }
  };
  const CATEGORIES = ['全部', '饮用水', '乳品', '茶饮', '休闲零食', '日化'];
  const TODAY = isoToday();

  const state = {
    category: '全部',
    keyword: '',
    qty: {},
    orders: loadOrders(),
    statusFilter: '全部',
    orderKeyword: '',
    submitting: false,
    cartErrorsVisible: false
  };

  const $ = function (sel) { return document.querySelector(sel); };
  const $$ = function (sel) { return Array.prototype.slice.call(document.querySelectorAll(sel)); };

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function isoToday() {
    const d = new Date();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return d.getFullYear() + '-' + m + '-' + day;
  }

  function loadOrders() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const created = JSON.parse(raw);
        if (Array.isArray(created) && created.length) {
          return created.concat(window.MOCK.orders);
        }
      }
    } catch (e) { /* 原型：忽略本地存储异常 */ }
    return window.MOCK.orders.slice();
  }

  function saveOrders() {
    try {
      const created = state.orders.filter(function (o) { return o.local; });
      localStorage.setItem(STORAGE_KEY, JSON.stringify(created));
    } catch (e) { /* 原型：忽略本地存储异常 */ }
  }

  function findProduct(id) {
    return products.find(function (p) { return p.id === id; });
  }

  function cartLines() {
    return Object.keys(state.qty)
      .filter(function (id) { return state.qty[id] > 0; })
      .map(function (id) {
        const p = findProduct(id);
        return { id: p.id, name: p.name, spec: p.spec, price: p.price, stock: p.stock, moq: p.moq, qty: state.qty[id], color: p.color, badge: p.badge };
      });
  }

  function formValues() {
    return {
      receiver: $('#f-receiver').value.trim(),
      phone: $('#f-phone').value.trim(),
      address: $('#f-address').value.trim(),
      date: $('#f-date').value,
      note: $('#f-note').value.trim()
    };
  }

  /* ---------- 渲染：商品目录 ---------- */
  function renderCategories() {
    $('#category-chips').innerHTML = CATEGORIES.map(function (c) {
      return '<button type="button" class="chip' + (c === state.category ? ' is-active' : '') +
        '" data-category="' + esc(c) + '">' + esc(c) + '</button>';
    }).join('');
  }

  function renderProducts() {
    const kw = state.keyword.trim().toLowerCase();
    const list = products.filter(function (p) {
      const matchCat = state.category === '全部' || p.category === state.category;
      const matchKw = !kw || p.name.toLowerCase().indexOf(kw) > -1 || p.id.toLowerCase().indexOf(kw) > -1;
      return matchCat && matchKw;
    });

    $('#catalog-count').textContent = '共 ' + list.length + ' 个商品';
    $('#catalog-empty').hidden = list.length > 0;

    $('#product-list').innerHTML = list.map(function (p) {
      const qty = state.qty[p.id] || 0;
      const out = p.stock === 0;
      const stockCls = out ? 'stock is-out' : (p.stock <= 15 ? 'stock is-low' : 'stock');
      const stockText = out ? '缺货' : p.stock + ' 箱';
      const action = out
        ? '<button class="add-btn" disabled type="button">暂时缺货</button>'
        : stepperHtml(p, qty) +
          (qty > 0
            ? '<span class="in-cart-flag">已加入</span>'
            : '<button class="add-btn" type="button" data-add="' + p.id + '">加入</button>');
      return '' +
        '<div class="product-row" data-sku="' + p.id + '">' +
          '<div class="goods">' +
            '<div class="thumb" style="background:' + p.color + '">' + esc(p.badge) + '</div>' +
            '<div><div class="goods-name">' + esc(p.name) + '</div>' +
            '<div class="goods-code">' + esc(p.id) + ' · ' + esc(p.category) + '</div></div>' +
          '</div>' +
          '<div class="pack">' + esc(p.spec) + '</div>' +
          '<div class="price"><b>' + L.money(p.price) + '</b></div>' +
          '<div class="' + stockCls + '">' + stockText + '</div>' +
          '<div class="moq">≥ ' + p.moq + ' 箱</div>' +
          '<div class="row-action">' + action + '</div>' +
        '</div>';
    }).join('');
  }

  function stepperHtml(p, qty) {
    return '<span class="stepper small">' +
      '<button type="button" data-step="' + p.id + '" data-delta="-1" aria-label="减少">−</button>' +
      '<input type="text" inputmode="numeric" value="' + qty + '" data-qty="' + p.id + '" aria-label="' + esc(p.name) + '数量" />' +
      '<button type="button" data-step="' + p.id + '" data-delta="1" aria-label="增加">+</button>' +
    '</span>';
  }

  /* ---------- 渲染：订货清单 ---------- */
  function renderCart() {
    const lines = cartLines();
    const totals = L.computeTotals(lines);

    $('#cart-sku-count').textContent = totals.skuCount + ' 种';
    $('#cart-lines').innerHTML = lines.map(function (line) {
      const warn = line.qty < line.moq ? '<div class="cart-line-warn">低于起订量 ' + line.moq + ' 箱</div>' : '';
      return '' +
        '<div class="cart-line">' +
          '<div class="thumb" style="background:' + line.color + '">' + esc(line.badge) + '</div>' +
          '<div class="cart-line-main">' +
            '<div class="cart-line-name">' + esc(line.name) + '</div>' +
            '<div class="cart-line-meta">' + esc(line.spec) + ' · ' + L.money(line.price) + '/箱</div>' +
            '<div class="cart-line-op">' +
              stepperHtml({ id: line.id, name: line.name }, line.qty) +
              '<button type="button" class="cart-line-remove" data-remove="' + line.id + '">删除</button>' +
            '</div>' +
            warn +
          '</div>' +
          '<div class="cart-line-total">' + L.money(line.price * line.qty) + '</div>' +
        '</div>';
    }).join('');

    $('#cart-empty').hidden = lines.length > 0;
    $('#cart-lines').hidden = lines.length === 0;

    $('#sum-sku').textContent = totals.skuCount + ' 种';
    $('#sum-cases').textContent = totals.cases + ' 箱';
    $('#sum-amount').textContent = L.money(totals.amount);
    $('#sum-freight').textContent = totals.freight === 0 ? '免运费' : L.money(totals.freight);
    $('#sum-payable').textContent = L.money(totals.payable);

    const short = totals.skuCount > 0 && totals.amount < L.RULES.minAmount;
    $('#min-hint').hidden = !short;
    $('#min-hint').textContent = short
      ? '还差 ' + L.money(totals.shortfall) + ' 达到起订金额 ' + L.money(L.RULES.minAmount) + '，可继续添加商品'
      : '';

    const cartErrors = L.validateCart(lines).filter(function (e) { return e.code !== 'EMPTY_CART'; });
    const fieldErrors = L.validateForm(formValues(), TODAY);
    const reasons = cartErrors.map(function (e) { return e.message; })
      .concat(Object.keys(fieldErrors).map(function (k) { return fieldErrors[k]; }));

    const list = [];
    if (state.cartErrorsVisible) {
      L.validateCart(lines).forEach(function (e) { list.push(e.message); });
      Object.keys(fieldErrors).forEach(function (k) { list.push(fieldErrors[k]); });
      $('#cart-errors').innerHTML = list.map(function (m) { return '<li>' + esc(m) + '</li>'; }).join('');
      $('#cart-errors').hidden = list.length === 0;
    } else {
      $('#cart-errors').hidden = true;
    }

    const btn = $('#submit-btn');
    btn.disabled = state.submitting || lines.length === 0;
    btn.textContent = state.submitting ? '提交中…' : '提交订货单';
    btn.title = reasons.length ? reasons[0] : '';
  }

  function renderAll() {
    renderCategories();
    renderProducts();
    renderCart();
  }

  /* ---------- 数量操作 ---------- */
  function setQty(id, qty) {
    const p = findProduct(id);
    const clamped = L.clampQty(p, qty);
    if (clamped <= 0) delete state.qty[id];
    else state.qty[id] = clamped;
    renderProducts();
    renderCart();
  }

  function addProduct(id) {
    const p = findProduct(id);
    if (p.stock === 0) return;
    setQty(id, (state.qty[id] || 0) + p.moq);
    toast('已加入「' + p.name + '」' + p.moq + ' 箱');
  }

  /* ---------- 提交 ---------- */
  function submitOrder() {
    if (state.submitting) return;
    const lines = cartLines();
    const form = formValues();
    state.cartErrorsVisible = true;

    $$('.field input').forEach(function (el) { el.classList.remove('is-error'); });
    $$('.field-error').forEach(function (el) { el.textContent = ''; });

    const fieldErrors = L.validateForm(form, TODAY);
    Object.keys(fieldErrors).forEach(function (k) {
      const input = $('#f-' + k);
      if (input) input.classList.add('is-error');
      const tip = document.querySelector('[data-error-for="' + k + '"]');
      if (tip) tip.textContent = fieldErrors[k];
    });

    const cartErrors = L.validateCart(lines);
    renderCart();
    if (cartErrors.length || Object.keys(fieldErrors).length) {
      toast('请先修正标红的提示项');
      if (Object.keys(fieldErrors).length) $('#f-receiver').closest('.form-card').scrollIntoView({ behavior: 'smooth', block: 'start' });
      return;
    }

    state.submitting = true;
    renderCart();

    window.setTimeout(function () {
      state.submitting = false;
      if ($('#simulate-failure').checked) {
        renderCart();
        $('#cart-errors').hidden = false;
        $('#cart-errors').innerHTML = '<li>提交失败：网络异常，订货单未生成，请稍后重试</li>';
        toast('提交失败，请重试');
        return;
      }
      const totals = L.computeTotals(lines);
      const now = new Date();
      const seq = state.orders.filter(function (o) {
        return String(o.no).slice(2, 10) === L.makeOrderNo(now, 0).slice(2, 10);
      }).length + 1;
      const order = {
        no: L.makeOrderNo(now, seq),
        createdAt: formatNow(now),
        status: 'pending',
        receiver: form.receiver,
        phone: form.phone,
        address: form.address,
        expectDate: form.date || L.addDays(TODAY, 1),
        note: form.note,
        items: lines.map(function (l) { return { id: l.id, name: l.name, spec: l.spec, price: l.price, qty: l.qty }; }),
        freight: totals.freight,
        amount: totals.amount,
        local: true
      };
      state.orders.unshift(order);
      saveOrders();

      state.qty = {};
      state.cartErrorsVisible = false;
      $('#f-note').value = '';
      renderAll();
      renderOrders();
      showSuccess(order, totals.payable);
    }, 800);
  }

  function formatNow(d) {
    const p = function (n) { return String(n).padStart(2, '0'); };
    return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) + ' ' + p(d.getHours()) + ':' + p(d.getMinutes());
  }

  function showSuccess(order, payable) {
    $('#success-no').textContent = order.no;
    $('#success-amount').textContent = L.money(payable);
    $('#success-eta').textContent = order.expectDate;
    $('#success-mask').hidden = false;
  }

  /* ---------- 我的订单 ---------- */
  function renderStatusChips() {
    const statuses = ['全部'].concat(Object.keys(STATUS).map(function (k) { return STATUS[k].label; }));
    $('#status-chips').innerHTML = statuses.map(function (s) {
      return '<button type="button" class="chip' + (s === state.statusFilter ? ' is-active' : '') +
        '" data-status="' + esc(s) + '">' + esc(s) + '</button>';
    }).join('');
  }

  function renderOrders() {
    renderStatusChips();
    const kw = state.orderKeyword.trim().toLowerCase();
    const list = state.orders.filter(function (o) {
      const matchStatus = state.statusFilter === '全部' || STATUS[o.status].label === state.statusFilter;
      const matchKw = !kw || o.no.toLowerCase().indexOf(kw) > -1;
      return matchStatus && matchKw;
    });
    $('#orders-empty').hidden = list.length > 0;
    $('#order-rows').innerHTML = list.map(function (o) {
      const cases = o.items.reduce(function (s, it) { return s + it.qty; }, 0);
      const sku = o.items.length;
      const st = STATUS[o.status];
      return '<tr>' +
        '<td><span class="order-no">' + esc(o.no) + '</span></td>' +
        '<td>' + esc(o.createdAt) + '</td>' +
        '<td>' + sku + ' 种 / ' + cases + ' 箱</td>' +
        '<td>' + cases + ' 箱</td>' +
        '<td>' + L.money(o.amount + o.freight) + '</td>' +
        '<td><span class="badge ' + st.cls + '">' + st.label + '</span></td>' +
        '<td class="ta-right"><button type="button" class="link-btn" data-order="' + esc(o.no) + '">查看详情</button></td>' +
      '</tr>';
    }).join('');
  }

  function openOrder(no) {
    const o = state.orders.find(function (x) { return x.no === no; });
    if (!o) return;
    const st = STATUS[o.status];
    const cases = o.items.reduce(function (s, it) { return s + it.qty; }, 0);
    const lines = o.items.map(function (it) {
      return '<div class="detail-line"><div>' + esc(it.name) +
        '<div class="sub">' + esc(it.spec) + ' · ' + L.money(it.price) + ' × ' + it.qty + ' 箱</div></div>' +
        '<div>' + L.money(it.price * it.qty) + '</div></div>';
    }).join('');

    const timeline = buildTimeline(o);

    $('#drawer-title').textContent = '订单详情 ' + o.no;
    $('#drawer-body').innerHTML =
      '<div class="detail-grid">' +
        '<div><span>订单状态</span><b><span class="badge ' + st.cls + '">' + st.label + '</span></b></div>' +
        '<div><span>下单时间</span><b>' + esc(o.createdAt) + '</b></div>' +
        '<div><span>收货人</span><b>' + esc(o.receiver) + ' · ' + esc(o.phone) + '</b></div>' +
        '<div><span>期望到货</span><b>' + esc(o.expectDate) + '</b></div>' +
        '<div style="grid-column: span 2"><span>收货地址</span><b>' + esc(o.address) + '</b></div>' +
        (o.note ? '<div style="grid-column: span 2"><span>备注</span><b>' + esc(o.note) + '</b></div>' : '') +
      '</div>' +
      '<div class="detail-section-title">订货商品（' + o.items.length + ' 种 / ' + cases + ' 箱）</div>' + lines +
      '<div class="detail-line"><span>运费</span><span>' + (o.freight === 0 ? '免运费' : L.money(o.freight)) + '</span></div>' +
      '<div class="detail-total">应付总额 <b>' + L.money(o.amount + o.freight) + '</b></div>' +
      '<div class="detail-section-title">订单进度</div>' +
      '<ul class="timeline">' + timeline + '</ul>';

    $('#drawer-mask').hidden = false;
    $('#drawer').hidden = false;
  }

  function buildTimeline(o) {
    const items = [{ text: '提交订货单', time: o.createdAt }];
    if (o.status === 'canceled') {
      items.push({ text: '订单已取消', time: '—' });
    } else {
      if (o.status !== 'pending') items.push({ text: '品牌商已确认订单', time: '确认后 2 小时内' });
      if (o.status === 'shipping' || o.status === 'done') items.push({ text: '已出库，配送中', time: '预计 ' + o.expectDate + ' 送达' });
      if (o.status === 'done') items.push({ text: '已签收', time: o.expectDate });
    }
    return items.map(function (it) {
      return '<li>' + esc(it.text) + '<span>' + esc(it.time) + '</span></li>';
    }).join('');
  }

  function closeDrawer() {
    $('#drawer-mask').hidden = true;
    $('#drawer').hidden = true;
  }

  /* ---------- 视图切换 ---------- */
  function switchView(view) {
    $$('.nav-item').forEach(function (b) { b.classList.toggle('is-active', b.dataset.nav === view); });
    $('#view-order').hidden = view !== 'order';
    $('#view-orders').hidden = view !== 'orders';
    if (view === 'orders') renderOrders();
    window.scrollTo({ top: 0 });
  }

  var toastTimer = null;
  function toast(msg) {
    const el = $('#toast');
    el.textContent = msg;
    el.hidden = false;
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(function () { el.hidden = true; }, 2600);
  }

  /* ---------- 事件绑定 ---------- */
  function bind() {
    $$('.nav-item').forEach(function (b) {
      b.addEventListener('click', function () { switchView(b.dataset.nav); });
    });

    $('#category-chips').addEventListener('click', function (e) {
      const chip = e.target.closest('[data-category]');
      if (!chip) return;
      state.category = chip.dataset.category;
      renderCategories();
      renderProducts();
    });

    $('#search').addEventListener('input', function (e) {
      state.keyword = e.target.value;
      renderProducts();
    });

    $('#product-list').addEventListener('click', function (e) {
      const add = e.target.closest('[data-add]');
      if (add) { addProduct(add.dataset.add); return; }
      const step = e.target.closest('[data-step]');
      if (step) setQty(step.dataset.step, (state.qty[step.dataset.step] || 0) + Number(step.dataset.delta));
    });

    $('#product-list').addEventListener('change', function (e) {
      const input = e.target.closest('[data-qty]');
      if (!input) return;
      setQty(input.dataset.qty, input.value);
    });

    $('#cart-lines').addEventListener('click', function (e) {
      const step = e.target.closest('[data-step]');
      if (step) { setQty(step.dataset.step, (state.qty[step.dataset.step] || 0) + Number(step.dataset.delta)); return; }
      const rm = e.target.closest('[data-remove]');
      if (rm) { delete state.qty[rm.dataset.remove]; renderProducts(); renderCart(); }
    });

    $('#cart-lines').addEventListener('change', function (e) {
      const input = e.target.closest('[data-qty]');
      if (!input) return;
      setQty(input.dataset.qty, input.value);
    });

    $('#cart-clear').addEventListener('click', function () {
      state.qty = {};
      renderProducts();
      renderCart();
    });

    $('#submit-btn').addEventListener('click', submitOrder);

    $('#f-date').addEventListener('change', renderCart);
    ['f-receiver', 'f-phone', 'f-address'].forEach(function (id) {
      $('#' + id).addEventListener('input', renderCart);
    });

    $('#status-chips').addEventListener('click', function (e) {
      const chip = e.target.closest('[data-status]');
      if (!chip) return;
      state.statusFilter = chip.dataset.status;
      renderOrders();
    });

    $('#order-search').addEventListener('input', function (e) {
      state.orderKeyword = e.target.value;
      renderOrders();
    });

    $('#order-rows').addEventListener('click', function (e) {
      const btn = e.target.closest('[data-order]');
      if (btn) openOrder(btn.dataset.order);
    });

    $('#drawer-close').addEventListener('click', closeDrawer);
    $('#drawer-mask').addEventListener('click', closeDrawer);

    $('#success-orders').addEventListener('click', function () {
      $('#success-mask').hidden = true;
      switchView('orders');
    });
    $('#success-again').addEventListener('click', function () {
      $('#success-mask').hidden = true;
      switchView('order');
    });
  }

  function init() {
    bind();
    renderAll();
    renderOrders();
    const params = new URLSearchParams(window.location.search);
    if (params.get('view') === 'orders') switchView('orders');
  }

  init();
})();
