/* ============================================================
   국가대표 대리운전 1866-0000 · 리플(XRP) 주는 대리운전 — 앱형(PWA)
   ------------------------------------------------------------
   ★ 요금 계산기의 요율은 '서울 15,000원부터 / 경기 20,000원부터'
     기준에 거리·시간대를 반영한 "참고 예시"입니다.
     실제 확정 요율이 정해지면 아래 CONFIG.pricing 값만 바꾸면 됩니다.
   ============================================================ */
'use strict';

var CONFIG = {
  brand: {
    name: '㈜국가대표 대리운전',
    short: '국가대표 대리운전',
    tagline: '리플(XRP) 주는 대리운전',
    company: '(주)국가대표',
    ceo: '김성환',
    bizNo: '599-86-02759',
    address: '서울특별시 노원구 동일로207길 23, 4층 414호',
    since: 2002
  },
  phone: { display: '1866-0000', tel: '1866-0000' },

  /* 지역별 기준 — from(표시용 '부터' 요금) / base(기본요금) / includedKm / perKm */
  pricing: {
    seoul:    { label: '서울',      from: 15000, base: 15000, includedKm: 5,  perKm: 1000, note: '기본·서울 기준' },
    gyeonggi: { label: '경기',      from: 20000, base: 20000, includedKm: 10, perKm: 1000, note: '경기 기준' }
  },
  night: { rate: 0.2, fromHour: 22, toHour: 4, label: '심야 할증 20%' },

  rewards: {
    rate: 10,          // 현금 이용 시 이용요금의 10% 포인트 적립
    pointKrw: 1,       // 1P = 1원 가치
    minPoints: 10000,  // 최소 교환 포인트
    firstBonus: 20000, // 첫 이용 보너스
    xrpRef: 3000       // 계산기 기본 참고 시세(원/XRP)
  },

  storage: { install: 'daeri.install.dismissed.v2' }
};

/* ---------- 상태 ---------- */
var state = {
  screen: 'call',
  region: 'seoul',
  km: 8,
  night: false,
  pay: 'cash',
  when: 'now',
  reserve: '',
  origin: '현재 위치 · 강남대로 396',
  dest: '',
  via: [],
  xrpPrice: CONFIG.rewards.xrpRef,
  points: 20000
};

var $ = function (sel, root) { return (root || document).querySelector(sel); };
var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };
var nf = new Intl.NumberFormat('ko-KR');
var won = function (n) { return nf.format(Math.round(n)) + '원'; };
var xrpFmt = function (n) { return (Math.round(n * 100) / 100).toFixed(2); };

/* ---------- 계산 ---------- */
function calc() {
  var p = CONFIG.pricing[state.region];
  var extraKm = Math.max(0, state.km - p.includedKm);
  var extra = extraKm * p.perKm;
  var sub = p.base + extra;
  var nightFee = state.night ? Math.round(sub * CONFIG.night.rate / 100) * 100 : 0;
  var total = sub + nightFee;
  var points = state.pay === 'cash' ? Math.floor(total * CONFIG.rewards.rate / 100) : 0;
  return {
    p: p, extraKm: extraKm, extra: extra, sub: sub,
    nightFee: nightFee, total: total, points: points,
    xrp: points > 0 ? points / (state.xrpPrice || CONFIG.rewards.xrpRef) : 0
  };
}

/* ---------- 렌더 ---------- */
function renderFare() {
  var r = calc();
  var label = r.p.label + ' · ' + state.km + 'km';

  // 홈 시트
  var hf = $('#homeFare'), hp = $('#homePoints'), hx = $('#homeXrp'), hn = $('#homeFareNote');
  if (hf) hf.textContent = won(r.total);
  if (hp) hp.textContent = state.pay === 'cash' ? nf.format(r.points) + 'P' : '—';
  if (hx) {
    hx.textContent = state.pay === 'cash'
      ? '≈ ' + xrpFmt(r.xrp) + ' XRP 참고'
      : '현금 결제 시 적립';
  }
  if (hn) hn.textContent = label + (state.night ? ' · 심야' : '') + ' 참고 예상';

  // 요금 탭
  var ft = $('#fareTotal');
  if (ft) ft.textContent = won(r.total);
  var bd = $('#fareBreakdown');
  if (bd) {
    bd.innerHTML =
      '<li><span>기본요금 <small>(' + r.p.includedKm + 'km 포함)</small></span><b>' + won(r.p.base) + '</b></li>' +
      '<li><span>추가 거리 ' + r.extraKm + 'km × ' + nf.format(r.p.perKm) + '원</span><b>' + (r.extra > 0 ? won(r.extra) : '—') + '</b></li>' +
      '<li><span>' + CONFIG.night.label + '</span><b>' + (r.nightFee > 0 ? won(r.nightFee) : '—') + '</b></li>';
  }
  var fr = $('#fareReward');
  if (fr) {
    if (state.pay === 'cash') {
      fr.innerHTML = '<span>현금 결제 시 적립</span><b>' + nf.format(r.points) + 'P</b>' +
        '<small>1P = 1원 · 참고 시세 기준 약 ' + xrpFmt(r.xrp) + ' XRP</small>';
    } else {
      var cashPoints = Math.floor(r.total * CONFIG.rewards.rate / 100);
      fr.innerHTML = '<span>적립 대상 아님</span><b>—</b>' +
        '<small>현금으로 결제하면 ' + nf.format(cashPoints) + 'P 적립</small>';
    }
  }

  // 동기화
  ['#kmRange', '#kmRange2'].forEach(function (s) { var el = $(s); if (el) el.value = state.km; });
  ['#kmOut', '#kmOut2'].forEach(function (s) { var el = $(s); if (el) el.textContent = state.km + 'km'; });
  var nt = $('#nightToggle');
  if (nt) nt.setAttribute('aria-checked', String(state.night));
  var ph = $('#payHint');
  if (ph) {
    ph.textContent = state.pay === 'cash'
      ? '현금 결제 시 요금의 10%가 포인트로 적립됩니다.'
      : state.pay === 'card'
        ? '카드 결제는 적립 대상이 아닙니다. 적립은 현금 결제 기준입니다.'
        : '법인 후불은 계약 시 적립 조건을 협의해 안내드립니다.';
  }
}

function renderPoints() {
  var p = Math.max(0, Math.min(10000000, Number(state.points) || 0));
  var price = Math.max(1, Number(state.xrpPrice) || CONFIG.rewards.xrpRef);
  var out = $('#xrpOut'), note = $('#xrpNote');
  if (out) out.textContent = '약 ' + xrpFmt(p / price) + ' XRP';
  if (note) {
    note.textContent = p < CONFIG.rewards.minPoints
      ? nf.format(p) + 'P / 최소 ' + nf.format(CONFIG.rewards.minPoints) + 'P 부터 신청'
      : nf.format(p) + 'P ÷ ' + nf.format(price) + '원';
  }
}

/* ---------- 탭 ---------- */
var SCREENS = ['call', 'fare', 'rewards', 'corp'];
var TITLES = {
  call: '1866-0000 국가대표 대리운전 | 리플(XRP) 주는 대리운전 앱',
  fare: '요금·적립 계산 | 국가대표 대리운전 1866-0000',
  rewards: 'XRP 적립·교환 | 국가대표 대리운전 1866-0000',
  corp: '법인·제휴 | 국가대표 대리운전 1866-0000'
};

function setScreen(name, opts) {
  if (SCREENS.indexOf(name) < 0) name = 'call';
  state.screen = name;
  SCREENS.forEach(function (s) {
    var el = document.querySelector('[data-screen="' + s + '"]');
    if (el) el.hidden = s !== name;
  });
  $$('.tab[data-go]').forEach(function (b) {
    var on = b.getAttribute('data-go') === name;
    b.classList.toggle('is-on', on);
    if (on) b.setAttribute('aria-current', 'page');
    else b.removeAttribute('aria-current');
  });
  document.title = TITLES[name] || TITLES.call;
  if (!opts || opts.scroll !== false) window.scrollTo({ top: 0, behavior: 'auto' });
  if (!opts || !opts.silent) {
    try {
      var url = location.pathname + location.search + (name === 'call' ? '' : '#' + name);
      history.pushState({ screen: name }, '', url);
    } catch (e) { /* file:// 등에서 무시 */ }
  }
}

function screenFromHash() {
  var h = (location.hash || '').replace('#', '');
  var q = new URLSearchParams(location.search).get('screen');
  return SCREENS.indexOf(h) >= 0 ? h : (SCREENS.indexOf(q) >= 0 ? q : 'call');
}

/* ---------- 초기 바인딩 ---------- */
function bind() {
  // 탭
  $$('.tab[data-go]').forEach(function (b) {
    b.addEventListener('click', function () { setScreen(b.getAttribute('data-go')); });
  });
  window.addEventListener('popstate', function (e) {
    var s = (e.state && e.state.screen) || screenFromHash();
    setScreen(s, { silent: true });
  });

  // 지역 선택 (두 화면 동기화)
  $$('[data-region]').forEach(function (b) {
    b.addEventListener('click', function () {
      state.region = b.getAttribute('data-region');
      $$('[data-region]').forEach(function (x) {
        var on = x.getAttribute('data-region') === state.region;
        x.classList.toggle('is-on', on);
        x.setAttribute('aria-checked', String(on));
      });
      renderFare();
    });
  });

  // 결제 수단
  $$('[data-pay]').forEach(function (b) {
    b.addEventListener('click', function () {
      state.pay = b.getAttribute('data-pay');
      $$('[data-pay]').forEach(function (x) {
        var on = x.getAttribute('data-pay') === state.pay;
        x.classList.toggle('is-on', on);
        x.setAttribute('aria-checked', String(on));
      });
      renderFare();
    });
  });

  // 지금 / 예약
  $$('[data-when]').forEach(function (b) {
    b.addEventListener('click', function () {
      state.when = b.getAttribute('data-when');
      $$('[data-when]').forEach(function (x) {
        var on = x.getAttribute('data-when') === state.when;
        x.classList.toggle('is-on', on);
        x.setAttribute('aria-checked', String(on));
      });
      var row = $('#reserveRow');
      if (row) row.hidden = state.when !== 'reserve';
      if (state.when === 'reserve' && !state.reserve) {
        var sel = $('#reserveTime');
        if (sel && sel.options.length) state.reserve = sel.options[0].value;
      }
    });
  });

  // 거리 슬라이더
  ['#kmRange', '#kmRange2'].forEach(function (s) {
    var el = $(s);
    if (el) el.addEventListener('input', function () {
      state.km = Number(el.value) || 1;
      renderFare();
    });
  });

  // 심야 토글
  var night = $('#nightToggle');
  if (night) night.addEventListener('click', function () {
    state.night = !state.night;
    renderFare();
  });

  // 출발지·도착지
  var origin = $('#origin'), dest = $('#dest');
  if (origin) origin.addEventListener('input', function () { state.origin = origin.value; });
  if (dest) dest.addEventListener('input', function () { state.dest = dest.value; });

  $$('#destChips [data-dest]').forEach(function (b) {
    b.addEventListener('click', function () {
      state.dest = b.getAttribute('data-dest');
      if (dest) dest.value = state.dest;
      if (dest) dest.focus();
    });
  });

  // 경유지
  var addVia = $('#btnAddVia');
  if (addVia) addVia.addEventListener('click', addViaRow);

  // 현 위치
  var loc = $('#btnLocate');
  if (loc) loc.addEventListener('click', locate);

  // 호출 시트
  var callBtn = $('#btnCall');
  if (callBtn) callBtn.addEventListener('click', openCallSheet);
  var close = $('#sheetClose');
  if (close) close.addEventListener('click', closeCallSheet);
  var bd = $('#sheetBackdrop');
  if (bd) bd.addEventListener('click', closeCallSheet);
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && !$('#callSheet').hidden) closeCallSheet();
  });
  var copy = $('#sCopy');
  if (copy) copy.addEventListener('click', function () { copyText(buildCallText(), '호출 내용을 복사했습니다.'); });

  // 포인트 환산
  var pt = $('#ptInput'), price = $('#xrpPrice');
  if (pt) pt.addEventListener('input', function () { state.points = Number(pt.value) || 0; renderPoints(); });
  if (price) price.addEventListener('input', function () {
    state.xrpPrice = Number(price.value) || CONFIG.rewards.xrpRef;
    renderPoints(); renderFare();
  });

  // 법인 폼
  var corpSms = $('#corpSms'), corpCopy = $('#corpCopy');
  if (corpSms) corpSms.addEventListener('click', function (e) {
    var body = corpText();
    if (!body) { e.preventDefault(); toast('회사명이나 연락처를 먼저 입력해 주세요.'); return; }
    corpSms.href = smsHref(body);
  });
  if (corpCopy) corpCopy.addEventListener('click', function () {
    var body = corpText();
    if (!body) { toast('회사명이나 연락처를 먼저 입력해 주세요.'); return; }
    copyText(body, '상담 내용을 복사했습니다.');
  });

  // 설치
  bindInstall();

  // 예약 시간
  buildReserveOptions();

  // 현재 시각이 심야면 기본으로 켜기
  var h = new Date().getHours();
  state.night = (h >= CONFIG.night.fromHour || h < CONFIG.night.toHour);
}

/* ---------- 경유지 ---------- */
function addViaRow() {
  if (state.via.length >= 2) { toast('경유지는 최대 2곳까지 추가할 수 있습니다.'); return; }
  state.via.push('');
  renderVia();
  var inputs = $$('#viaSlot input');
  if (inputs.length) inputs[inputs.length - 1].focus();
}

function renderVia() {
  var slot = $('#viaSlot');
  if (!slot) return;
  slot.innerHTML = '';
  state.via.forEach(function (v, i) {
    var wrap = document.createElement('div');
    wrap.className = 'place';
    wrap.innerHTML =
      '<span class="dot dot-via" aria-hidden="true"></span>' +
      '<label class="place-body"><span class="place-label">경유지 ' + (i + 1) + '</span>' +
      '<input type="text" placeholder="경유지를 입력하세요" value="' + escapeAttr(v) + '"></label>' +
      '<button type="button" class="mini-remove" aria-label="경유지 삭제">✕</button>';
    var input = $('input', wrap);
    input.addEventListener('input', function () { state.via[i] = input.value; });
    $('.mini-remove', wrap).addEventListener('click', function () {
      state.via.splice(i, 1);
      renderVia();
    });
    slot.appendChild(wrap);
  });
  var btn = $('#btnAddVia');
  if (btn) btn.hidden = state.via.length >= 2;
}

/* ---------- 현 위치 ---------- */
function locate() {
  var origin = $('#origin');
  if (!navigator.geolocation) { toast('이 브라우저에서는 위치를 가져올 수 없습니다. 출발지를 직접 입력해 주세요.'); return; }
  toast('현재 위치를 확인하고 있습니다…');
  navigator.geolocation.getCurrentPosition(function () {
    state.origin = '현재 위치 (GPS 확인됨)';
    if (origin) origin.value = state.origin;
    toast('현재 위치를 출발지로 설정했습니다.');
  }, function () {
    toast('위치를 가져오지 못했습니다. 출발지를 직접 입력해 주세요.');
  }, { enableHighAccuracy: true, timeout: 8000, maximumAge: 60000 });
}

/* ---------- 호출 시트 ---------- */
function whenText() {
  if (state.when !== 'reserve') return '지금 호출';
  return '예약 · ' + (state.reserve || '시간 선택');
}

function openCallSheet() {
  var r = calc();
  $('#sOrigin').textContent = state.origin || '현재 위치';
  $('#sDest').textContent = state.dest || '도착지 미입력 (통화 시 안내)';
  var viaRow = $('#sViaRow');
  if (state.via.filter(Boolean).length) {
    viaRow.hidden = false;
    $('#sVia').textContent = state.via.filter(Boolean).join(' → ');
  } else {
    viaRow.hidden = true;
  }
  $('#sWhen').textContent = whenText();
  $('#sFare').textContent = won(r.total) + ' (참고)';
  $('#sPoints').textContent = state.pay === 'cash' ? nf.format(r.points) + 'P' : '현금 결제 시 ' + nf.format(Math.floor(r.total / 10)) + 'P';
  var sms = $('#sSms');
  if (sms) sms.href = smsHref(buildCallText());

  var backdrop = $('#sheetBackdrop'), sheet = $('#callSheet');
  backdrop.hidden = false;
  sheet.hidden = false;
  document.body.style.overflow = 'hidden';
  setTimeout(function () {
    var first = $('#sCall');
    if (first) first.focus({ preventScroll: true });
  }, 60);
}

function closeCallSheet() {
  $('#sheetBackdrop').hidden = true;
  $('#callSheet').hidden = true;
  document.body.style.overflow = '';
  var b = $('#btnCall');
  if (b) b.focus({ preventScroll: true });
}

function buildCallText() {
  var r = calc();
  var lines = [
    '[국가대표 대리운전 호출]',
    '출발: ' + (state.origin || '—'),
    '도착: ' + (state.dest || '통화 시 안내')
  ];
  var via = state.via.filter(Boolean);
  if (via.length) lines.push('경유: ' + via.join(' → '));
  lines.push('시간: ' + (state.when === 'reserve' ? (state.reserve || '예약') : '지금'));
  lines.push('지역: ' + CONFIG.pricing[state.region].label + ' · ' + state.km + 'km');
  lines.push('예상: ' + won(r.total));
  return lines.join('\n');
}

function corpText() {
  var name = ($('#corpName') || {}).value || '';
  var manager = ($('#corpManager') || {}).value || '';
  var phone = ($('#corpPhone') || {}).value || '';
  var memo = ($('#corpMemo') || {}).value || '';
  if (!name.trim() && !phone.trim() && !memo.trim()) return '';
  return [
    '[법인 상담 문의]',
    '회사: ' + (name || '—'),
    '담당: ' + (manager || '—'),
    '연락처: ' + (phone || '—'),
    '요청: ' + (memo || '—')
  ].join('\n');
}

function smsHref(body) {
  var ios = /iPad|iPhone|iPod/.test(navigator.userAgent);
  var base = 'sms:' + CONFIG.phone.tel;
  return base + (ios ? '&' : '?') + 'body=' + encodeURIComponent(body);
}

/* ---------- 예약 시간 ---------- */
function buildReserveOptions() {
  var sel = $('#reserveTime');
  if (!sel) return;
  var now = new Date();
  var start = new Date(now.getTime() + 30 * 60000);
  start.setMinutes(Math.ceil(start.getMinutes() / 10) * 10, 0, 0);
  var opts = [];
  for (var i = 0; i < 72; i++) {
    var d = new Date(start.getTime() + i * 10 * 60000);
    var day = d.toDateString() === now.toDateString() ? '오늘' :
      (d.getDate() === now.getDate() + 1 || d.getMonth() !== now.getMonth()) ? '내일' : '모레';
    var hh = d.getHours(), mm = d.getMinutes();
    var ap = hh < 12 ? '오전' : '오후';
    var h12 = hh % 12 || 12;
    opts.push('<option value="' + day + ' ' + ap + ' ' + h12 + ':' + (mm < 10 ? '0' + mm : mm) + '">' +
      day + ' ' + ap + ' ' + h12 + ':' + (mm < 10 ? '0' + mm : mm) + '</option>');
  }
  sel.innerHTML = opts.join('');
  state.reserve = sel.options.length ? sel.options[0].value : '';
  sel.addEventListener('change', function () { state.reserve = sel.value; });
}

/* ---------- 유틸 ---------- */
function escapeAttr(s) {
  return String(s == null ? '' : s).replace(/"/g, '&quot;').replace(/</g, '&lt;');
}

var toastTimer = null;
function toast(msg) {
  var t = $('#toast');
  if (!t) return;
  t.textContent = msg;
  t.classList.add('is-on');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(function () { t.classList.remove('is-on'); }, 2600);
}

function copyText(text, okMsg) {
  var done = function () { toast(okMsg || '복사했습니다.'); };
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(text).then(done, function () { fallbackCopy(text, done); });
  } else {
    fallbackCopy(text, done);
  }
}

function fallbackCopy(text, done) {
  var ta = document.createElement('textarea');
  ta.value = text;
  ta.setAttribute('readonly', '');
  ta.style.cssText = 'position:fixed;top:-1000px;left:0';
  document.body.appendChild(ta);
  ta.select();
  try { document.execCommand('copy'); done(); }
  catch (e) { toast('복사가 차단되었습니다. 길게 눌러 직접 복사해 주세요.'); }
  document.body.removeChild(ta);
}

/* ---------- 설치 (PWA) ---------- */
var deferredPrompt = null;
var isStandalone = function () {
  return window.matchMedia('(display-mode: standalone)').matches ||
    window.matchMedia('(display-mode: fullscreen)').matches ||
    window.navigator.standalone === true;
};

function installDismissed() {
  try {
    var t = Number(localStorage.getItem(CONFIG.storage.install) || 0);
    return t && (Date.now() - t) < 7 * 24 * 3600 * 1000;
  } catch (e) { return false; }
}

function bindInstall() {
  var banner = $('#installBanner');
  var ibInstall = $('#ibInstall');
  var ibDismiss = $('#ibDismiss');
  var topBtn = $('#installBtn');

  if (isStandalone()) {
    document.documentElement.classList.add('standalone');
    if (banner) banner.hidden = true;
  }

  window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault();
    deferredPrompt = e;
    if (banner && !isStandalone() && !installDismissed()) {
      setTimeout(function () { banner.hidden = false; }, 1400);
    }
  });

  window.addEventListener('appinstalled', function () {
    deferredPrompt = null;
    if (banner) banner.hidden = true;
    toast('홈 화면에 추가되었습니다. 앱처럼 실행해 보세요.');
  });

  var go = function () {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      deferredPrompt.userChoice.then(function (res) {
        if (res && res.outcome === 'accepted' && banner) banner.hidden = true;
        deferredPrompt = null;
      });
    } else if (isStandalone()) {
      toast('이미 앱으로 실행 중입니다.');
    } else {
      toast(/iPad|iPhone|iPod/.test(navigator.userAgent)
        ? 'Safari 공유 버튼 → "홈 화면에 추가"를 눌러 주세요.'
        : '브라우저 메뉴(⋮) → "앱 설치" 또는 "홈 화면에 추가"를 눌러 주세요.');
    }
  };

  if (ibInstall) ibInstall.addEventListener('click', go);
  if (topBtn) topBtn.addEventListener('click', go);
  if (ibDismiss) ibDismiss.addEventListener('click', function () {
    if (banner) banner.hidden = true;
    try { localStorage.setItem(CONFIG.storage.install, String(Date.now())); } catch (e) {}
  });
}

/* ---------- 온라인 상태 ---------- */
function bindNetwork() {
  var badge = $('#liveBadge');
  var paint = function () {
    if (!badge) return;
    var off = !navigator.onLine;
    badge.classList.toggle('is-off', off);
    var span = badge.querySelector('span');
    if (span) span.textContent = off ? '오프라인 · 전화 가능' : '24시간 배정';
    if (off) toast('오프라인입니다. 전화(1866-0000)는 그대로 걸 수 있습니다.');
  };
  window.addEventListener('online', paint);
  window.addEventListener('offline', paint);
  paint();
}

/* ---------- 시작 ---------- */
document.addEventListener('DOMContentLoaded', function () {
  bind();
  renderFare();
  renderPoints();
  bindNetwork();
  setScreen(screenFromHash(), { silent: true, scroll: false });

  // 서비스워커
  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('./sw.js').catch(function () { /* 등록 실패는 조용히 무시 */ });
    });
  }
});
