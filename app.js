/* ============================================================
   국가대표 1866-0000 · 리플 주는 대리운전 — 화면 동작
   ------------------------------------------------------------
   config.js 의 값 → 화면 반영 / 적립 계산기 / 신청 폼 검증 / 접수 모달
   ============================================================ */
(function () {
  'use strict';

  var CFG = window.DAERI_CONFIG || {};
  var STORE = window.DAERI_STORE;
  var nf = new Intl.NumberFormat('ko-KR');
  var nfXrp = new Intl.NumberFormat('ko-KR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function num(v) { var n = Number(String(v).replace(/[^0-9.-]/g, '')); return isNaN(n) ? 0 : n; }
  function fmt(n) { return nf.format(Math.round(n)); }
  function fmtXrp(n) { return nfXrp.format(Math.round((Number(n) || 0) * 100) / 100); }
  function clamp(n, min, max) { return Math.min(max, Math.max(min, n)); }

  /* ---------------------------------------------------------
     0. 포인트 ↔ XRP 계산
     포인트는 1P = 1원 가치로 쌓이고,
     XRP 교환은 '신청 시점 시세'(원/XRP)로 환산한다.
     교환 XRP = 포인트 × pointKrwValue ÷ 시세
     --------------------------------------------------------- */
  function rewards() { return CFG.rewards || {}; }
  function refPrice() { return rewards().xrpKrwPrice || 3000; }
  function pointKrw(points) { return (Number(points) || 0) * (rewards().pointKrwValue || 1); }
  function xrpFor(points, price) {
    var px = Number(price) || refPrice();
    return px > 0 ? pointKrw(points) / px : 0;
  }

  /* ---------------------------------------------------------
     1. config → 화면
     --------------------------------------------------------- */
  function applyConfig() {
    $$('[data-cfg]').forEach(function (el) {
      var path = el.getAttribute('data-cfg').split('.');
      var v = CFG;
      for (var i = 0; i < path.length && v != null; i++) v = v[path[i]];
      if (v == null) return;
      el.textContent = (typeof v === 'number') ? fmt(v) : String(v);
    });

    // tel: 링크
    var tel = 'tel:' + ((CFG.phone && CFG.phone.tel) || '1866-0000');
    $$('a[data-tel]').forEach(function (a) { a.setAttribute('href', tel); });

    // 히어로 예시 카드 — 포인트가 중심, XRP는 '나중에 교환' 참고값
    var rate = rewards().ratePercent || 0;
    var samplePoints = Math.round(20000 * rate / 100);
    var sampleXrp = '약 ' + fmtXrp(xrpFor(samplePoints)) + ' XRP';
    var ecP = $('#ecPoints'), ecX = $('#ecXrp');
    if (ecP) ecP.textContent = fmt(samplePoints) + 'P';
    if (ecX) ecX.textContent = sampleXrp;

    // 문서 메타(도메인 확정 시 canonical/og:url 자동 보완)
    if (CFG.siteUrl) {
      var link = document.createElement('link');
      link.rel = 'canonical';
      link.href = CFG.siteUrl;
      document.head.appendChild(link);
      var og = document.createElement('meta');
      og.setAttribute('property', 'og:url');
      og.setAttribute('content', CFG.siteUrl);
      document.head.appendChild(og);
    }
  }

  /* ---------------------------------------------------------
     2. 헤더 · 모바일 메뉴
     --------------------------------------------------------- */
  function initChrome() {
    var header = $('#siteHeader');
    var onScroll = function () {
      if (window.scrollY > 8) header.classList.add('is-scrolled');
      else header.classList.remove('is-scrolled');
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });

    var toggle = $('#navToggle');
    var menu = $('#mobileMenu');
    function closeMenu() {
      menu.classList.remove('is-open');
      toggle.setAttribute('aria-expanded', 'false');
      toggle.setAttribute('aria-label', '메뉴 열기');
    }
    toggle.addEventListener('click', function () {
      var open = menu.classList.toggle('is-open');
      toggle.setAttribute('aria-expanded', String(open));
      toggle.setAttribute('aria-label', open ? '메뉴 닫기' : '메뉴 열기');
    });
    $$('a', menu).forEach(function (a) { a.addEventListener('click', closeMenu); });
    window.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') closeMenu();
    });
    window.addEventListener('resize', function () {
      if (window.innerWidth > 1024) closeMenu();
    });
  }

  /* ---------------------------------------------------------
     3. 등장 애니메이션
     --------------------------------------------------------- */
  function initReveal() {
    var items = $$('.reveal');
    if (!('IntersectionObserver' in window)) {
      items.forEach(function (el) { el.classList.add('in'); });
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('in');
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
    items.forEach(function (el) { io.observe(el); });
  }

  /* ---------------------------------------------------------
     4. 탭
     --------------------------------------------------------- */
  var TABS = ['call', 'corporate', 'xrp'];
  function activateTab(name, opts) {
    if (TABS.indexOf(name) < 0) name = 'call';
    TABS.forEach(function (t) {
      var btn = $('#tab-' + t);
      var panel = $('#panel-' + t);
      var on = (t === name);
      btn.setAttribute('aria-selected', String(on));
      btn.tabIndex = on ? 0 : -1;
      panel.classList.toggle('is-active', on);
      if (on) panel.removeAttribute('hidden');
      else panel.setAttribute('hidden', '');
    });
    if (opts && opts.scroll) {
      var target = $('#apply');
      if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  function initTabs() {
    TABS.forEach(function (t) {
      var btn = $('#tab-' + t);
      btn.addEventListener('click', function () { activateTab(t); });
      btn.addEventListener('keydown', function (e) {
        var i = TABS.indexOf(t);
        if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
          e.preventDefault();
          var next = TABS[(i + 1) % TABS.length];
          activateTab(next); $('#tab-' + next).focus();
        } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
          e.preventDefault();
          var prev = TABS[(i - 1 + TABS.length) % TABS.length];
          activateTab(prev); $('#tab-' + prev).focus();
        }
      });
    });

    // '#apply' 로 이동하는 링크 + data-tab-target
    $$('[data-tab-target]').forEach(function (a) {
      a.addEventListener('click', function () {
        activateTab(a.getAttribute('data-tab-target'), { scroll: true });
      });
    });
  }

  /* ---------------------------------------------------------
     5. 적립 계산기
     --------------------------------------------------------- */
  function initCalc() {
    var avgFee = $('#avgFee'), avgFeeNum = $('#avgFeeNum'), avgFeeOut = $('#avgFeeOut');
    var rides = $('#rides'), ridesOut = $('#ridesOut');
    var price = $('#xrpPrice'), priceOut = $('#xrpPriceOut');
    var bonus = $('#includeBonus');
    if (!avgFee || !rides) return;

    var R = rewards();
    var rate = R.ratePercent || 0;
    var bonusPts = R.firstBonusPoints || 0;
    var minP = R.minConvertPoints || 0;

    function paintRange(el) {
      var min = num(el.min), max = num(el.max), v = num(el.value);
      var p = max > min ? ((v - min) / (max - min)) * 100 : 0;
      el.style.setProperty('--p', p + '%');
    }

    function update() {
      var fee = clamp(num(avgFee.value), 15000, 500000);
      var cnt = clamp(num(rides.value), 0, 60);
      var px = clamp(num(price.value), 100, 1000000);

      var spend = fee * cnt;
      var earned = Math.round(spend * rate / 100);
      var extra = bonus.checked && cnt > 0 ? bonusPts : 0;
      var total = earned + extra;
      var krw = pointKrw(total);
      var xrp = xrpFor(total, px);

      avgFeeOut.textContent = fmt(fee);
      ridesOut.textContent = fmt(cnt);
      priceOut.textContent = fmt(px);
      paintRange(avgFee);
      paintRange(rides);

      // 메인 숫자는 '적립 포인트'
      $('#pointsTotal').textContent = fmt(total);
      $('#pointsKrw').textContent = fmt(krw) + '원';

      $('#spendTotal').textContent = fmt(spend) + '원';
      $('#pointsEarned').textContent = fmt(earned) + 'P';
      $('#bonusPoints').textContent = (extra > 0 ? '+' : '') + fmt(extra) + 'P';
      $('#perRidePoints').textContent = fmt(Math.round(fee * rate / 100)) + 'P';

      // 하단 참고: 입력 시세 기준 교환량
      $('#xrpTotal').textContent = fmtXrp(xrp);
      $('#xrpRefLabel').textContent = fmt(px);

      // 폼 전환용 값 보관
      update.lastTotal = total;
    }

    avgFee.addEventListener('input', function () {
      avgFeeNum.value = avgFee.value;
      update();
    });
    avgFeeNum.addEventListener('input', function () {
      var v = clamp(num(avgFeeNum.value), 15000, 500000);
      avgFee.value = v;
      update();
    });
    avgFeeNum.addEventListener('blur', function () {
      avgFeeNum.value = clamp(num(avgFeeNum.value), 15000, 500000);
      update();
    });
    rides.addEventListener('input', update);
    price.addEventListener('input', update);
    price.addEventListener('blur', function () { price.value = clamp(num(price.value), 100, 1000000); update(); });
    bonus.addEventListener('change', update);

    update();

    var toApply = $('#calcToApply');
    if (toApply) {
      toApply.addEventListener('click', function () {
        activateTab('xrp', { scroll: true });
        var field = $('#xrp-points');
        if (field) {
          field.value = Math.round(update.lastTotal || 0);
          // 화면의 '교환 예상'과 검증 상태를 같이 갱신
          field.dispatchEvent(new Event('input', { bubbles: true }));
          setTimeout(function () { field.focus(); }, 420);
        }
        toast('계산한 포인트를 교환 신청서에 채웠습니다.');
      });
    }
  }

  /* ---------------------------------------------------------
     5-b. 교환 신청 폼 — 입력 포인트의 예상 교환량(참고)
     --------------------------------------------------------- */
  function initConvEstimate() {
    var input = $('#xrp-points');
    var out = $('#convEstValue');
    var note = $('#convEstNote');
    if (!input || !out) return;

    var R = rewards();
    var px = R.xrpKrwPrice || 3000;
    var minP = R.minConvertPoints || 0;

    function render() {
      var p = Math.round(num(input.value));
      if (!p) {
        out.textContent = '포인트를 입력하면 표시됩니다';
        if (note) note.textContent = '실제 지급 수량은 신청 시점 XRP 시세로 확정됩니다.';
        return;
      }
      out.textContent = '약 ' + fmtXrp(xrpFor(p, px)) + ' XRP';
      if (note) {
        note.textContent = (p < minP ? '최소 ' + fmt(minP) + 'P부터 신청할 수 있습니다 · ' : '') +
          '참고 시세 ' + fmt(px) + '원/XRP · ' + fmt(p) + 'P = ' + fmt(pointKrw(p)) + '원 상당';
      }
    }

    input.addEventListener('input', render);
    var form = input.form;
    if (form) form.addEventListener('reset', function () { setTimeout(render, 0); });
    render();
  }

  /* ---------------------------------------------------------
     6. 토스트 · 모달
     --------------------------------------------------------- */
  var toastTimer;
  function toast(msg, type) {
    var el = $('#toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.toggle('err', type === 'err');
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove('show'); }, 2600);
  }

  var lastFocus = null;
  function openModal() {
    var m = $('#receiptModal');
    lastFocus = document.activeElement;
    var t = $('#toast');
    if (t) t.classList.remove('show');
    m.classList.add('is-open');
    m.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    var btn = $('#receiptClose');
    if (btn) btn.focus();
  }
  function closeModal() {
    var m = $('#receiptModal');
    m.classList.remove('is-open');
    m.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }

  function initModal() {
    $('#receiptClose').addEventListener('click', closeModal);
    $('#receiptModal').addEventListener('click', function (e) {
      if (e.target === this) closeModal();
    });
    $('#receiptModal').addEventListener('keydown', function (e) {
      if (e.key === 'Escape') return closeModal();
      if (e.key !== 'Tab') return;
      var f = $$('a[href], button, input, [tabindex]:not([tabindex="-1"])', this)
        .filter(function (el) { return !el.disabled && el.offsetParent !== null; });
      if (!f.length) return;
      var first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    });
  }

  /* ---------------------------------------------------------
     7. 입력 검증
     --------------------------------------------------------- */
  function digits(v) { return String(v).replace(/[^0-9]/g, ''); }
  var WALLET_RE = /^r[1-9A-HJ-NP-Za-km-z]{24,34}$/;
  var EMAIL_RE = /^[^\s@]+@[^\s@]+\.[A-Za-z]{2,}$/;

  function errorOf(input) {
    var v = input.value.trim();
    var rule = input.getAttribute('data-validate');
    var R = CFG.rewards || {};
    if (rule === 'agree') return input.checked ? '' : (input.getAttribute('data-msg') || '동의가 필요합니다.');

    if (!v) {
      var mustFill = ['required', 'phone', 'email', 'wallet', 'wallet2', 'points'];
      return mustFill.indexOf(rule) >= 0 ? (input.getAttribute('data-msg') || '필수 입력 항목입니다.') : '';
    }

    switch (rule) {
      case 'required':
        return v.length < 2 ? '2자 이상 입력해 주세요.' : '';
      case 'phone': {
        var d = digits(v);
        if (!/^0\d{8,10}$/.test(d)) return input.getAttribute('data-msg');
        return '';
      }
      case 'email':
        return EMAIL_RE.test(v) ? '' : input.getAttribute('data-msg');
      case 'wallet':
        return WALLET_RE.test(v) ? '' : 'XRP 지갑주소는 r로 시작하는 25~35자리입니다. 주소를 다시 확인해 주세요.';
      case 'wallet2': {
        var w1 = $('#xrp-wallet');
        if (!WALLET_RE.test(v)) return '지갑주소 형식을 확인해 주세요.';
        return (w1 && v === w1.value.trim()) ? '' : '두 지갑주소가 서로 다릅니다.';
      }
      case 'tag':
        if (!/^\d{1,10}$/.test(v)) return '데스티네이션 태그는 숫자만 입력해 주세요.';
        if (Number(v) > 4294967295) return '데스티네이션 태그는 4294967295 이하입니다.';
        return '';
      case 'points': {
        var p = Number(digits(v));
        if (!p) return '교환할 포인트를 숫자로 입력해 주세요.';
        if (p < (R.minConvertPoints || 1000)) return '최소 ' + fmt(R.minConvertPoints || 1000) + 'P부터 신청할 수 있습니다.';
        return '';
      }
      default:
        return '';
    }
  }

  function showError(input, msg) {
    var field = input.closest('.field') || input.closest('.agree');
    var err = document.getElementById('err-' + input.id);
    if (field) field.classList.toggle('invalid', !!msg);
    if (err) {
      err.textContent = msg || '';
      err.classList.toggle('show', !!msg);
      input.setAttribute('aria-invalid', msg ? 'true' : 'false');
    }
  }

  function validateForm(form) {
    var fields = $$('[data-validate]', form);
    var firstBad = null;
    fields.forEach(function (input) {
      var msg = errorOf(input);
      showError(input, msg);
      if (msg && !firstBad) firstBad = input;
    });
    if (firstBad) {
      firstBad.focus({ preventScroll: false });
      toast('입력 내용을 확인해 주세요.', 'err');
      return false;
    }
    return true;
  }

  function initFieldBehavior(form) {
    $$('[data-validate]', form).forEach(function (input) {
      var evt = (input.type === 'checkbox' || input.tagName === 'SELECT') ? 'change' : 'input';
      input.addEventListener(evt, function () {
        if (input.closest('.invalid') || document.getElementById('err-' + input.id).classList.contains('show')) {
          showError(input, errorOf(input));
        }
      });
      input.addEventListener('blur', function () {
        showError(input, errorOf(input));
      });
    });
  }

  /* ---------------------------------------------------------
     8. 접수 처리
     --------------------------------------------------------- */
  var TYPE_LABEL = { call: '개인 호출·상담', corporate: '법인 후불 계약', xrp: '포인트→XRP 교환' };

  function readForm(form, type) {
    var data = {};
    $$('input, select, textarea', form).forEach(function (el) {
      if (!el.name || el.name === 'agree') return;
      if (el.type === 'checkbox') data[el.name] = el.checked;
      else data[el.name] = el.value.trim();
    });
    if (type === 'xrp') {
      // 포인트는 그대로 적립·신청하고, XRP 수량은 신청 시점 시세로 정산한다.
      // 여기서는 담당자가 참고할 '참고 시세 기준 예상량'만 함께 남긴다.
      data.points = Number(digits(data.points));
      data.pointsKrw = pointKrw(data.points);
      data.refPrice = refPrice();
      data.estimateXrp = Math.round(xrpFor(data.points, refPrice()) * 10000) / 10000;
      data.settlePolicy = '신청 시점(접수일) 시세 기준 정산';
    }
    return data;
  }

  function maskWallet(w) {
    if (!w || w.length < 12) return w;
    return w.slice(0, 6) + '…' + w.slice(-5);
  }

  function receiptRows(rec) {
    var d = rec.data;
    var rows = [['접수번호', rec.id, 'id'], ['구분', TYPE_LABEL[rec.type] || '-', '']];
    if (rec.type === 'call') {
      rows.push(['이름', d.name, '']);
      rows.push(['연락처', d.phone, '']);
      rows.push(['출발 → 도착', d.from + ' → ' + d.to, '']);
      if (d.when) rows.push(['이용 예정', d.when.replace('T', ' '), '']);
    } else if (rec.type === 'corporate') {
      rows.push(['회사명', d.company, '']);
      rows.push(['담당자', d.name + ' / ' + d.phone, '']);
      rows.push(['이메일', d.email, '']);
      rows.push(['월 예상', d.volume + ' · 세금계산서 ' + d.tax, '']);
    } else {
      rows.push(['이름', d.name, '']);
      rows.push(['연락처', d.phone, '']);
      rows.push(['교환 신청 포인트', fmt(d.points) + 'P' + (d.pointsKrw ? ' (약 ' + fmt(d.pointsKrw) + '원 상당)' : ''), '']);
      rows.push(['정산 기준', '신청 시점(접수일) 시세로 정산 후 지급', '']);
      if (d.estimateXrp != null) {
        rows.push(['교환 예상(참고)', '약 ' + fmtXrp(d.estimateXrp) + ' XRP · 참고 시세 ' + fmt(d.refPrice) + '원/XRP', '']);
      }
      rows.push(['지갑주소', maskWallet(d.wallet), '']);
      if (d.tag) rows.push(['데스티네이션 태그', d.tag, '']);
    }
    return rows;
  }

  function showReceipt(rec) {
    var body = $('#receiptBody');
    body.innerHTML = '';
    receiptRows(rec).forEach(function (r) {
      var row = document.createElement('div');
      row.className = 'r-row';
      var dt = document.createElement('dt');
      dt.textContent = r[0];
      var dd = document.createElement('dd');
      dd.textContent = r[1];
      if (r[2]) dd.className = r[2];
      row.appendChild(dt);
      row.appendChild(dd);
      body.appendChild(row);
    });

    var sub = $('#receiptSub');
    if (rec.type === 'xrp') sub.textContent = '포인트 교환 신청이 접수되었습니다. 접수일 시세로 정산해 영업일 1~3일 내 지급합니다.';
    else if (rec.type === 'corporate') sub.textContent = '법인 상담 신청이 접수되었습니다. 담당자가 견적과 계약서를 보내 드립니다.';
    else sub.textContent = '호출·상담 요청이 접수되었습니다. 급하시면 1866-0000으로 전화 주세요.';

    openModal();
  }

  /* 접수 내용을 대표님 메일·통합 시트로도 보낸다(모든 홈페이지 공용 Google Apps Script 웹앱) */
  var INTAKE_LABELS = {
    name: '이름', phone: '연락처', email: '이메일', company: '회사명',
    from: '출발지', to: '도착지', when: '이용 예정 시각', people: '인원',
    memo: '요청 사항', volume: '월 예상 이용', tax: '전자세금계산서',
    points: '교환 신청 포인트', pointsKrw: '포인트 원화 상당', refPrice: '참고 시세',
    estimateXrp: '예상 XRP 수량', wallet: 'XRP 지갑주소', wallet2: '지갑주소 재확인',
    tag: '데스티네이션 태그', exchange: '거래소·지갑'
  };

  function sendToIntake(rec) {
    if (!window.Intake || !rec || !rec.data) return;
    var fields = {};
    var summary = rec.data.memo || (rec.data.from && rec.data.to ? rec.data.from + ' → ' + rec.data.to : '') ||
      (rec.data.company ? rec.data.company + ' ' + (rec.data.volume || '') : '') ||
      (rec.data.points ? '포인트 ' + rec.data.points + 'P 교환 신청' : '');
    if (summary) fields['문의 내용'] = String(summary).trim();
    Object.keys(rec.data).forEach(function (k) {
      var v = rec.data[k];
      if (v === '' || v === null || typeof v === 'undefined') return;
      fields[INTAKE_LABELS[k] || k] = String(v);
    });
    fields['접수번호'] = rec.id;
    Intake.send('daeri', TYPE_LABEL[rec.type] || '상담 접수', fields);
  }

  function saveAndShow(form, type) {
    var data = readForm(form, type);
    var rec = {
      id: STORE.nextId(type),
      type: type,
      status: 'pending',
      createdAt: new Date().toISOString(),
      data: data
    };
    sendToIntake(rec);
    if (!STORE.add(rec)) {
      toast('브라우저 저장에 실패했습니다. 전화로 접수해 주세요.', 'err');
      return;
    }
    form.reset();
    // reset() 이후 안내 문구 복원
    $$('.field.invalid', form).forEach(function (f) { f.classList.remove('invalid'); });
    $$('.err.show', form).forEach(function (e) { e.classList.remove('show'); });
    showReceipt(rec);
  }

  function initForms() {
    var map = { 'form-call': 'call', 'form-corporate': 'corporate', 'form-xrp': 'xrp' };
    Object.keys(map).forEach(function (id) {
      var form = document.getElementById(id);
      if (!form) return;
      initFieldBehavior(form);
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        if (!validateForm(form)) return;
        saveAndShow(form, map[id]);
      });
    });

    // 지갑주소 재확인은 첫 주소가 바뀌면 다시 검사
    var w1 = $('#xrp-wallet'), w2 = $('#xrp-wallet2');
    if (w1 && w2) {
      w1.addEventListener('input', function () {
        if (w2.value.trim()) showError(w2, errorOf(w2));
      });
    }
  }

  /* ---------------------------------------------------------
     9. 시작
     --------------------------------------------------------- */
  function init() {
    applyConfig();
    initChrome();
    initReveal();
    initTabs();
    initCalc();
    initConvEstimate();
    initModal();
    initForms();

    // 해시로 들어온 경우 해당 탭 유지
    if (location.hash === '#apply') activateTab('call');
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
