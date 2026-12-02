/* Geely official website prototype — shared interactions */
(function () {
  "use strict";

  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };

  /* ------------------------------------------------------------------ */
  /* Mock data                                                           */
  /* ------------------------------------------------------------------ */
  var MODELS = [
    { slug: "xingyue-l-plus", name: "星越L PLUS", tagline: "中大型旗舰智混SUV", price: "13.72", priceUnit: "万起", img: "assets/img/hero-suv.jpg", body: "SUV", power: "混动", spec: "雷神电混 · 2845mm 轴距" },
    { slug: "xingyuan", name: "全新吉利星愿", tagline: "新质感灵动纯电轿车", price: "6.88", priceUnit: "万起", img: "assets/img/model-sedan-silver.jpg", body: "轿车", power: "纯电", spec: "410km 真续航 · 14.6 英寸大屏" },
    { slug: "binyue", name: "2027款缤越超能版", tagline: "高品质冠军SUV", price: "7.58", priceUnit: "万起", img: "assets/img/model-suv-blue.jpg", body: "SUV", power: "燃油", spec: "1.5TD 劲擎动力" },
    { slug: "dihao", name: "全新帝豪向上", tagline: "世界家轿 中国帝豪", price: "6.29", priceUnit: "万起", img: "assets/img/model-sedan-red.jpg", body: "轿车", power: "燃油", spec: "第四代 1.5L 高效动力" },
    { slug: "xingrui-l-plus", name: "星瑞L PLUS", tagline: "中国旗舰家轿 智混3L时代", price: "10.87", priceUnit: "万起", img: "assets/img/model-sedan-silver.jpg", body: "轿车", power: "混动", spec: "雷神电混 · 3.9L 超低油耗" },
    { slug: "boyue-l", name: "全新第四代博越L", tagline: "全新三好SUV · 好节能 · 好性能 · 好智能", price: "10.37", priceUnit: "万起", img: "assets/img/model-suv-white.jpg", body: "SUV", power: "燃油", spec: "CMA 架构 · 银河 OS" },
    { slug: "haoyue-l", name: "第三代豪越L", tagline: "大空间家庭SUV", price: "12.79", priceUnit: "万起", img: "assets/img/model-suv-white.jpg", body: "SUV", power: "燃油", spec: "7 座大空间" },
    { slug: "icon", name: "26款ICON巧克力", tagline: "高颜值都市SUV", price: "9.19", priceUnit: "万起", img: "assets/img/model-suv-blue.jpg", body: "SUV", power: "燃油", spec: "双色车身 · 智能座舱" },
    { slug: "radar-ev", name: "吉利雷达金刚EV", tagline: "纯电智能皮卡", price: "13.68", priceUnit: "万起", img: "assets/img/hero-suv.jpg", body: "皮卡", power: "纯电", spec: "纯电四驱 · 外放电" }
  ];

  var DEALERS = [
    { name: "杭州吉利汽车城北旗舰店", province: "浙江省", city: "杭州市", type: "4S旗舰店", address: "杭州市拱墅区石祥路 588 号", phone: "0571-8800 1234", hours: "09:00–18:00", distance: "2.4 km" },
    { name: "杭州滨江吉利体验中心", province: "浙江省", city: "杭州市", type: "品牌体验中心", address: "杭州市滨江区江南大道 1090 号", phone: "0571-8666 8899", hours: "10:00–21:00", distance: "6.8 km" },
    { name: "宁波鄞州吉利4S店", province: "浙江省", city: "宁波市", type: "4S店", address: "宁波市鄞州区下应北路 158 号", phone: "0574-8822 3366", hours: "09:00–18:00", distance: "128 km" },
    { name: "南京江宁吉利旗舰店", province: "江苏省", city: "南京市", type: "4S旗舰店", address: "南京市江宁区天行西路 9 号", phone: "025-5210 7788", hours: "09:00–18:00", distance: "268 km" },
    { name: "苏州工业园区吉利店", province: "江苏省", city: "苏州市", type: "4S店", address: "苏州市工业园区星湖街 328 号", phone: "0512-6288 9900", hours: "09:00–18:00", distance: "168 km" },
    { name: "广州天河吉利体验中心", province: "广东省", city: "广州市", type: "品牌体验中心", address: "广州市天河区黄埔大道中 448 号", phone: "020-3888 6600", hours: "10:00–21:00", distance: "1210 km" },
    { name: "深圳南山吉利4S店", province: "广东省", city: "深圳市", type: "4S店", address: "深圳市南山区深南大道 9668 号", phone: "0755-2666 1122", hours: "09:00–18:00", distance: "1350 km" },
    { name: "北京朝阳吉利旗舰店", province: "北京市", city: "北京市", type: "4S旗舰店", address: "北京市朝阳区东四环中路 88 号", phone: "010-8588 2200", hours: "09:00–18:00", distance: "1180 km" },
    { name: "上海浦东吉利体验中心", province: "上海市", city: "上海市", type: "品牌体验中心", address: "上海市浦东新区张江路 69 号", phone: "021-5888 3300", hours: "10:00–21:00", distance: "176 km" }
  ];

  var COLORS = [
    { name: "珍珠白", hex: "#e9ebee" },
    { name: "曜石黑", hex: "#1a1d22" },
    { name: "远黛蓝", hex: "#36506e" },
    { name: "砂岩灰", hex: "#8f8b82" }
  ];

  /* ------------------------------------------------------------------ */
  /* Utilities                                                           */
  /* ------------------------------------------------------------------ */
  var toastTimer;
  function toast(message) {
    var el = $("#toast");
    if (!el) {
      el = document.createElement("div");
      el.id = "toast";
      el.className = "toast";
      el.setAttribute("role", "status");
      document.body.appendChild(el);
    }
    el.textContent = message;
    el.classList.add("is-visible");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove("is-visible"); }, 2800);
  }

  function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, function (ch) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch];
    });
  }

  function param(name) {
    var m = new URLSearchParams(window.location.search);
    return m.get(name);
  }

  function modelCard(m) {
    return '<a class="model-card reveal" href="model-detail.html?model=' + m.slug + '" data-body="' + m.body + '" data-power="' + m.power + '" data-name="' + m.name + '">' +
      '<div class="model-media"><img src="' + m.img + '" alt="' + m.name + '" loading="lazy">' +
      '<span class="model-tag">' + m.body + " · " + m.power + '</span>' +
      '<span class="model-arrow" aria-hidden="true">→</span></div>' +
      '<div class="model-body"><div><div class="model-name">' + m.name + '</div>' +
      '<div class="model-tagline">' + m.tagline + '</div></div>' +
      '<div class="model-price"><strong>' + m.price + "</strong> " + m.priceUnit + "</div></div></a>";
  }

  /* ------------------------------------------------------------------ */
  /* Header, mega menu, back-to-top, reveal                              */
  /* ------------------------------------------------------------------ */
  var header = $("#siteHeader");
  function onScroll() {
    if (header) header.classList.toggle("is-solid", window.scrollY > 24);
    var top = $(".back-top");
    if (top) top.classList.toggle("is-visible", window.scrollY > 640);
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  $$(".nav-item.has-menu").forEach(function (item) {
    var link = $("a", item);
    if (!link) return;
    link.addEventListener("click", function (e) {
      var expanded = item.classList.contains("is-open");
      if (!expanded) {
        e.preventDefault();
        $$(".nav-item.has-menu").forEach(function (other) { other.classList.remove("is-open"); });
        item.classList.add("is-open");
        link.setAttribute("aria-expanded", "true");
      } else {
        item.classList.remove("is-open");
        link.setAttribute("aria-expanded", "false");
      }
    });
    link.addEventListener("keydown", function (e) {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        link.click();
      }
    });
  });
  document.addEventListener("click", function (e) {
    if (!e.target.closest(".nav-item.has-menu")) {
      $$(".nav-item.has-menu.is-open").forEach(function (item) {
        item.classList.remove("is-open");
        var link = $("a", item);
        if (link) link.setAttribute("aria-expanded", "false");
      });
    }
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") {
      $$(".nav-item.has-menu.is-open").forEach(function (item) { item.classList.remove("is-open"); });
    }
  });

  var backTop = $(".back-top");
  if (backTop) backTop.addEventListener("click", function () {
    window.scrollTo({ top: 0, behavior: "smooth" });
  });

  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-in");
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12 });
    setTimeout(function () { $$(".reveal").forEach(function (el) { io.observe(el); }); }, 60);
  } else {
    $$(".reveal").forEach(function (el) { el.classList.add("is-in"); });
  }

  /* ------------------------------------------------------------------ */
  /* Hero carousel                                                       */
  /* ------------------------------------------------------------------ */
  var hero = $("#hero");
  if (hero) {
    var slides = $$(".hero-slide", hero);
    var dots = $$(".hero-dot", hero);
    var counter = $("#heroCurrent");
    var index = 0;
    var timer;

    function show(next) {
      index = (next + slides.length) % slides.length;
      slides.forEach(function (s, i) {
        s.classList.toggle("is-active", i === index);
        s.setAttribute("aria-hidden", i === index ? "false" : "true");
      });
      dots.forEach(function (d, i) {
        d.setAttribute("aria-current", i === index ? "true" : "false");
        var fill = d.querySelector("span");
        if (fill) { fill.style.animation = "none"; void fill.offsetWidth; fill.style.animation = ""; }
      });
      if (counter) counter.textContent = String(index + 1).padStart(2, "0");
    }
    function start() {
      stop();
      timer = setInterval(function () { show(index + 1); }, 6500);
    }
    function stop() { if (timer) clearInterval(timer); }

    dots.forEach(function (d, i) {
      d.addEventListener("click", function () { show(i); start(); });
    });
    $$(".hero-arrow", hero).forEach(function (btn) {
      btn.addEventListener("click", function () {
        show(index + (btn.dataset.dir === "prev" ? -1 : 1));
        start();
      });
    });
    hero.addEventListener("mouseenter", stop);
    hero.addEventListener("mouseleave", start);
    hero.addEventListener("focusin", stop);
    hero.addEventListener("focusout", start);
    show(0);
    start();
  }

  /* ------------------------------------------------------------------ */
  /* Model grids & filters                                               */
  /* ------------------------------------------------------------------ */
  var homeGrid = $("#featuredModels");
  if (homeGrid) homeGrid.innerHTML = MODELS.slice(0, 6).map(modelCard).join("");

  var listing = $("#modelListing");
  if (listing) {
    var state = { body: "全部", power: "全部", q: "" };
    var countEl = $("#resultCount");
    var empty = $("#listingEmpty");

    function render(filtered) {
      listing.innerHTML = filtered.map(modelCard).join("");
      if (countEl) countEl.textContent = filtered.length;
      if (empty) empty.classList.toggle("is-visible", filtered.length === 0);
      listing.style.display = filtered.length ? "" : "none";
      $$(".reveal", listing).forEach(function (el) { el.classList.add("is-in"); });
    }
    function apply() {
      var q = state.q.trim().toLowerCase();
      render(MODELS.filter(function (m) {
        return (state.body === "全部" || m.body === state.body) &&
          (state.power === "全部" || m.power === state.power) &&
          (!q || m.name.toLowerCase().indexOf(q) > -1 || m.tagline.toLowerCase().indexOf(q) > -1);
      }));
    }
    $$("[data-filter-group]").forEach(function (group) {
      var key = group.dataset.filterGroup;
      $$(".chip", group).forEach(function (chip) {
        chip.addEventListener("click", function () {
          $$(".chip", group).forEach(function (c) { c.setAttribute("aria-pressed", "false"); });
          chip.setAttribute("aria-pressed", "true");
          state[key] = chip.dataset.value;
          apply();
        });
      });
    });
    var search = $("#modelSearch");
    if (search) search.addEventListener("input", function () { state.q = search.value; apply(); });
    var reset = $("#resetFilters");
    if (reset) reset.addEventListener("click", function () {
      state = { body: "全部", power: "全部", q: "" };
      if (search) search.value = "";
      $$("[data-filter-group]").forEach(function (group) {
        $$(".chip", group).forEach(function (chip) {
          chip.setAttribute("aria-pressed", chip.dataset.value === "全部" ? "true" : "false");
        });
      });
      apply();
    });
    apply();
  }

  /* ------------------------------------------------------------------ */
  /* Model detail                                                        */
  /* ------------------------------------------------------------------ */
  var detailRoot = $("#modelDetail");
  if (detailRoot) {
    var slug = param("model");
    var model = MODELS.filter(function (m) { return m.slug === slug; })[0] || MODELS[0];
    var setText = function (sel, text) { var el = $(sel); if (el) el.textContent = text; };
    setText("#detailNameEn", model.name);
    setText("#detailTagline", model.tagline);
    setText("#detailCrumb", model.name);
    setText("#detailSpec", model.spec);
    document.title = model.name + " · 吉利汽车";
    var priceEl = $("#detailPrice");
    if (priceEl) {
      var range = model.slug === "xingyue-l-plus" ? "13.72 – 18.52" : model.price;
      priceEl.innerHTML = "<strong>¥" + range + "</strong> 万元";
    }
    var detailImg = $("#detailImage");
    if (detailImg) { detailImg.src = model.img; detailImg.alt = model.name + " 外观"; }
    var tdLink = $("#detailTestDrive");
    if (tdLink) tdLink.href = "test-drive.html?model=" + model.slug;
    var ctaLink = $("#ctaTestDrive");
    if (ctaLink) ctaLink.href = "test-drive.html?model=" + model.slug;

    var tabs = $$(".tab");
    tabs.forEach(function (tab) {
      tab.addEventListener("click", function () {
        tabs.forEach(function (t) { t.setAttribute("aria-selected", "false"); t.tabIndex = -1; });
        tab.setAttribute("aria-selected", "true");
        tab.tabIndex = 0;
        $$(".tab-panel").forEach(function (p) { p.classList.remove("is-active"); });
        var panel = document.getElementById(tab.getAttribute("aria-controls"));
        if (panel) panel.classList.add("is-active");
      });
      tab.addEventListener("keydown", function (e) {
        if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
        e.preventDefault();
        var i = tabs.indexOf(tab);
        var next = tabs[(i + (e.key === "ArrowRight" ? 1 : tabs.length - 1)) % tabs.length];
        next.focus();
        next.click();
      });
    });

    var swatches = $$(".swatch");
    swatches.forEach(function (sw) {
      sw.addEventListener("click", function () {
        swatches.forEach(function (s) { s.setAttribute("aria-pressed", "false"); });
        sw.setAttribute("aria-pressed", "true");
        var color = COLORS.filter(function (c) { return c.name === sw.dataset.color; })[0];
        var caption = $("#colorName");
        if (caption && color) caption.textContent = "车身颜色：" + color.name;
        var tint = $("#detailTint");
        if (tint && color) tint.style.background = color.hex;
      });
    });
  }

  /* ------------------------------------------------------------------ */
  /* Test drive form                                                     */
  /* ------------------------------------------------------------------ */
  var form = $("#testDriveForm");
  if (form) {
    var modelSel = $("#tdModel");
    var provinceSel = $("#tdProvince");
    var citySel = $("#tdCity");
    var dealerSel = $("#tdDealer");
    var phoneInput = $("#tdPhone");
    var codeInput = $("#tdCode");
    var codeBtn = $("#sendCode");
    var countdown = 0;
    var countTimer;

    if (modelSel) {
      modelSel.innerHTML = '<option value="">请选择试驾车型</option>' + MODELS.map(function (m) {
        return '<option value="' + m.name + '">' + m.name + " · " + m.tagline + "</option>";
      }).join("");
    }

    var provinces = [];
    DEALERS.forEach(function (d) {
      if (provinces.indexOf(d.province) === -1) provinces.push(d.province);
    });
    if (provinceSel) {
      provinceSel.innerHTML = '<option value="">请选择省份</option>' + provinces.map(function (p) {
        return '<option value="' + p + '">' + p + "</option>";
      }).join("");
    }

    function fillCities(province, selected) {
      if (!citySel) return;
      var cities = [];
      DEALERS.forEach(function (d) {
        if (d.province === province && cities.indexOf(d.city) === -1) cities.push(d.city);
      });
      citySel.innerHTML = '<option value="">' + (province ? "请选择城市" : "请先选择省份") + "</option>" + cities.map(function (c) {
        return '<option value="' + c + '">' + c + "</option>";
      }).join("");
      citySel.disabled = !province || cities.length === 0;
      if (selected) citySel.value = selected;
    }
    function fillDealers(city, selected) {
      if (!dealerSel) return;
      var list = DEALERS.filter(function (d) { return d.city === city; });
      dealerSel.innerHTML = '<option value="">' + (city ? "请选择经销商" : "请先选择城市") + "</option>" + list.map(function (d) {
        return '<option value="' + d.name + '">' + d.name + "</option>";
      }).join("");
      dealerSel.disabled = !city || list.length === 0;
      if (selected) dealerSel.value = selected;
    }

    if (provinceSel) provinceSel.addEventListener("change", function () {
      fillCities(provinceSel.value);
      fillDealers("");
      clearError(provinceSel);
    });
    if (citySel) citySel.addEventListener("change", function () {
      fillDealers(citySel.value);
      clearError(citySel);
    });

    /* Prefill from dealer page link */
    var preDealer = param("dealer");
    if (preDealer) {
      var found = DEALERS.filter(function (d) { return d.name === preDealer; })[0];
      if (found) {
        provinceSel.value = found.province;
        fillCities(found.province, found.city);
        fillDealers(found.city, found.name);
      }
    }
    var preModel = param("model");
    if (preModel && modelSel) {
      var match = MODELS.filter(function (m) { return m.slug === preModel; })[0];
      if (match) modelSel.value = match.name;
    }

    function fieldOf(input) { return input.closest(".field"); }
    function setError(input, message) {
      var field = fieldOf(input);
      if (!field) return;
      field.classList.add("has-error");
      var err = $(".error", field);
      if (err && message) err.textContent = message;
      input.setAttribute("aria-invalid", "true");
    }
    function clearError(input) {
      var field = fieldOf(input);
      if (!field) return;
      field.classList.remove("has-error");
      input.removeAttribute("aria-invalid");
    }
    $$(".field select, .field input", form).forEach(function (input) {
      input.addEventListener("input", function () { clearError(input); });
      input.addEventListener("change", function () { clearError(input); });
    });

    if (phoneInput) phoneInput.addEventListener("input", function () {
      phoneInput.value = phoneInput.value.replace(/\D/g, "").slice(0, 11);
    });
    if (codeInput) codeInput.addEventListener("input", function () {
      codeInput.value = codeInput.value.replace(/\D/g, "").slice(0, 6);
    });

    function validPhone(v) { return /^1[3-9]\d{9}$/.test(v); }

    if (codeBtn) codeBtn.addEventListener("click", function () {
      if (!validPhone(phoneInput.value)) {
        setError(phoneInput, "请先填写正确的 11 位手机号");
        phoneInput.focus();
        return;
      }
      clearError(phoneInput);
      countdown = 60;
      codeBtn.disabled = true;
      codeBtn.textContent = countdown + "s 后重新获取";
      toast("验证码已发送至 " + phoneInput.value.replace(/(\d{3})\d{4}(\d{4})/, "$1****$2") + "（演示验证码：123456）");
      countTimer = setInterval(function () {
        countdown -= 1;
        if (countdown <= 0) {
          clearInterval(countTimer);
          codeBtn.disabled = false;
          codeBtn.textContent = "获取验证码";
        } else {
          codeBtn.textContent = countdown + "s 后重新获取";
        }
      }, 1000);
    });

    function maskPhone(v) { return v.replace(/(\d{3})\d{4}(\d{4})/, "$1****$2"); }

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var invalid = [];
      if (!modelSel.value) { setError(modelSel); invalid.push(modelSel); }
      if (!provinceSel.value) { setError(provinceSel); invalid.push(provinceSel); }
      if (!citySel.value) { setError(citySel); invalid.push(citySel); }
      if (!dealerSel.value) { setError(dealerSel); invalid.push(dealerSel); }
      var nameInput = $("#tdName");
      var name = nameInput.value.trim();
      if (!name) { setError(nameInput, "请填写您的姓名"); invalid.push(nameInput); }
      else if (name.length < 2) { setError(nameInput, "姓名至少 2 个字符"); invalid.push(nameInput); }
      if (!validPhone(phoneInput.value)) { setError(phoneInput, "请填写正确的 11 位手机号"); invalid.push(phoneInput); }
      if (codeInput.value.length !== 6) { setError(codeInput, "请填写 6 位验证码"); invalid.push(codeInput); }
      else if (codeInput.value !== "123456") { setError(codeInput, "验证码不正确（演示验证码：123456）"); invalid.push(codeInput); }

      var agree = $("#tdAgree");
      var agreeError = $("#agreeError");
      if (!agree.checked) {
        agreeError.classList.add("is-visible");
        invalid.push(agree);
      } else {
        agreeError.classList.remove("is-visible");
      }

      if (invalid.length) {
        var first = invalid[0];
        first.focus();
        first.scrollIntoView({ behavior: "smooth", block: "center" });
        return;
      }

      var now = new Date();
      var pad = function (n) { return String(n).padStart(2, "0"); };
      var bookingNo = "TD" + now.getFullYear() + pad(now.getMonth() + 1) + pad(now.getDate()) + String(Math.floor(Math.random() * 900) + 100);
      var summary = $("#summaryBody");
      if (summary) {
        summary.innerHTML =
          "<div>试驾车型：<b>" + modelSel.value + "</b></div>" +
          "<div>预约经销商：<b>" + dealerSel.value + "</b></div>" +
          "<div>预约人：<b>" + escapeHtml(name) + "</b> · " + maskPhone(phoneInput.value) + "</div>" +
          "<div>预约编号：<span class=\"no\">" + bookingNo + "</span></div>";
      }
      openModal();
      form.reset();
      $$(".field.has-error", form).forEach(function (field) { field.classList.remove("has-error"); });
      if (agreeError) agreeError.classList.remove("is-visible");
      if (citySel) { citySel.disabled = true; citySel.innerHTML = '<option value="">请先选择省份</option>'; }
      if (dealerSel) { dealerSel.disabled = true; dealerSel.innerHTML = '<option value="">请先选择城市</option>'; }
    });
  }

  /* ------------------------------------------------------------------ */
  /* Modal                                                               */
  /* ------------------------------------------------------------------ */
  var modal = $("#successModal");
  var lastFocus = null;
  function openModal() {
    if (!modal) return;
    lastFocus = document.activeElement;
    modal.classList.add("is-open");
    modal.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
    var closeBtn = $(".modal-close", modal);
    if (closeBtn) setTimeout(function () { closeBtn.focus(); }, 200);
  }
  function closeModal() {
    if (!modal) return;
    modal.classList.remove("is-open");
    modal.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
    if (lastFocus) lastFocus.focus();
  }
  if (modal) {
    $$(".modal-close", modal).forEach(function (btn) { btn.addEventListener("click", closeModal); });
    $$("[data-close]", modal).forEach(function (btn) { btn.addEventListener("click", closeModal); });
    modal.addEventListener("click", function (e) { if (e.target === modal) closeModal(); });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && modal.classList.contains("is-open")) closeModal();
    });
  }

  /* ------------------------------------------------------------------ */
  /* Dealers                                                             */
  /* ------------------------------------------------------------------ */
  var dealerList = $("#dealerList");
  if (dealerList) {
    var dProvince = $("#dealerProvince");
    var dCity = $("#dealerCity");
    var dSearch = $("#dealerSearch");
    var dCount = $("#dealerCount");
    var dEmpty = $("#dealerEmpty");
    var dProvinces = [];
    DEALERS.forEach(function (d) { if (dProvinces.indexOf(d.province) === -1) dProvinces.push(d.province); });
    dProvince.innerHTML = '<option value="">全部省份</option>' + dProvinces.map(function (p) {
      return '<option value="' + p + '">' + p + "</option>";
    }).join("");

    function renderDealers() {
      var q = dSearch.value.trim().toLowerCase();
      var list = DEALERS.filter(function (d) {
        return (!dProvince.value || d.province === dProvince.value) &&
          (!dCity.value || d.city === dCity.value) &&
          (!q || (d.name + d.address).toLowerCase().indexOf(q) > -1);
      });
      dealerList.innerHTML = list.map(function (d) {
        return '<article class="dealer-card">' +
          '<div><h3 class="dealer-name">' + d.name + '<span class="badge">' + d.type + "</span></h3>" +
          '<p class="dealer-meta"><b>地址：</b>' + d.address + '<br><b>电话：</b>' + d.phone + "　·　<b>营业时间：</b>" + d.hours + "</p></div>" +
          '<div class="dealer-actions"><span class="dealer-distance">距您约 ' + d.distance + "</span>" +
          '<div class="btns"><a class="btn btn-primary btn-sm" href="test-drive.html?dealer=' + encodeURIComponent(d.name) + '">预约试驾</a>' +
          '<a class="btn btn-line btn-sm" href="tel:' + d.phone.replace(/\s/g, "") + '">拨打电话</a></div></div></article>';
      }).join("");
      dCount.textContent = list.length;
      dEmpty.classList.toggle("is-visible", list.length === 0);
      dealerList.style.display = list.length ? "" : "none";
      var layout = $(".dealer-layout");
      if (layout) layout.style.display = list.length ? "" : "none";
    }

    dProvince.addEventListener("change", function () {
      var cities = [];
      DEALERS.forEach(function (d) {
        if ((!dProvince.value || d.province === dProvince.value) && cities.indexOf(d.city) === -1) cities.push(d.city);
      });
      dCity.innerHTML = '<option value="">全部城市</option>' + cities.map(function (c) {
        return '<option value="' + c + '">' + c + "</option>";
      }).join("");
      renderDealers();
    });
    dCity.addEventListener("change", renderDealers);
    dSearch.addEventListener("input", renderDealers);
    $("#dealerReset").addEventListener("click", function () {
      dProvince.value = "";
      dProvince.dispatchEvent(new Event("change"));
      dSearch.value = "";
      renderDealers();
    });
    renderDealers();
  }
})();
