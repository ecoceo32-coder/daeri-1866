/* ============================================================
   국가대표 1866-0000 · 리플(XRP) 주는 대리운전 — 앱 UI v3
   ------------------------------------------------------------
   ★ 요금 계산은 '서울 15,000원부터 / 경기 20,000원부터' 기준에
     거리·시간대를 반영한 "참고 예시"입니다. 실제 요금은 배차 시 확정.
   ★ 포인트·이용내역은 앱 미리보기용 예시 값입니다(서버 연동 없음).
   ============================================================ */
'use strict';

var CONFIG = {
  brand: {
    name: '㈜국가대표 대리운전',
    company: '(주)국가대표',
    ceo: '김성환',
    bizNo: '599-86-02759',
    address: '서울특별시 노원구 동일로207길 23, 4층 414호'
  },
  phone: { display: '1866-0000', tel: '1866-0000' },
  pricing: {
    seoul:    { label: '서울', base: 15000, includedKm: 5,  perKm: 1000 },
    gyeonggi: { label: '경기', base: 20000, includedKm: 10, perKm: 1000 }
  },
  night: { rate: 0.2, from: 22, to: 4 },
  tiers: {
    fast:   { label: '빠른 배정', wait: '약 3분',  factor: 1.18 },
    normal: { label: '일반 호출', wait: '약 6분',  factor: 1 },
    saver:  { label: '실속 호출', wait: '약 10분', factor: 0.88 }
  },
  rewards: { rate: 10, minPoints: 10000, firstBonus: 20000, xrpRef: 3000, available: 20000 },
  storage: { install: 'daeri.install.dismissed.v3', lastDest: 'daeri.lastDest.v1' }
};

var state = {
  screen: 'home',
  region: 'seoul',
  km: 8,
  night: false,
  pay: 'cash',
  when: 'now',
  reserve: '',
  origin: '현재 위치 · 강남대로 396',
  dest: '',
  via: [],
  tier: 'normal',
  adjust: 0,
  usePoints: false,
  xrpRate: CONFIG.rewards.xrpRef,
  exchangePoints: 20000
};

var $ = function (s, r) { return (r || document).querySelector(s); };
var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
var nf = new Intl.NumberFormat('ko-KR');
var won = function (n) { return nf.format(Math.round(n)) + '원'; };
var xrp2 = function (n) { return (Math.round(n * 100) / 100).toFixed(2); };
var clamp = function (n, a, b) { return Math.max(a, Math.min(b, n)); };
var roundK = function (n) { return Math.round(n / 1000) * 1000; };

/* ---------------- 계산 ---------------- */
function calc() {
  var p = CONFIG.pricing[state.region];
  var extraKm = Math.max(0, state.km - p.includedKm);
  var extra = extraKm * p.perKm;
  var sub = p.base + extra;
  var nightFee = state.night ? roundK(sub * CONFIG.night.rate) : 0;
  var fare = sub + nightFee;

  var tiers = {};
  Object.keys(CONFIG.tiers).forEach(function (k) {
    var t = CONFIG.tiers[k];
    var v = k === 'normal' ? fare : roundK(fare * t.factor);
    tiers[k] = clamp(roundK(v + state.adjust), p.base, 999000);
  });

  var price = tiers[state.tier];
  var used = 0;
  if (state.usePoints) used = Math.min(CONFIG.rewards.available, price);
  var payAmount = Math.max(0, price - used);

  var earn = 0;
  if (state.pay === 'cash' && payAmount > 0) {
    earn = Math.floor(payAmount * CONFIG.rewards.rate / 100 / 10) * 10;
  }

  return {
    p: p, extraKm: extraKm, extra: extra, sub: sub, nightFee: nightFee,
    fare: fare, tiers: tiers, price: price, used: used, payAmount: payAmount,
    earn: earn, xrp: earn / (state.xrpRate || CONFIG.rewards.xrpRef)
  };
}

/* ---------------- 렌더 ---------------- */
function renderFare() {
  var r = calc();

  ['fast', 'normal', 'saver'].forEach(function (k) {
    var el = $('#price' + k.charAt(0).toUpperCase() + k.slice(1));
    if (el) el.textContent = won(r.tiers[k]);
  });

  var kmOut = $('#kmOut');
  if (kmOut) kmOut.textContent = state.km + 'km';
  var kmRange = $('#kmRange');
  if (kmRange) {
    kmRange.value = state.km;
    var pct = ((state.km - 1) / 49) * 100;
    kmRange.style.setProperty('--pct', pct.toFixed(1) + '%');
  }

  var nt = $('#nightToggle');
  if (nt) nt.setAttribute('aria-pressed', String(state.night));

  var adj = $('#adjustVal');
  if (adj) adj.textContent = (state.adjust > 0 ? '+' : '') + nf.format(state.adjust) + '원';

  $$('[data-region]').forEach(function (b) {
    var on = b.getAttribute('data-region') === state.region;
    b.classList.toggle('is-on', on);
    b.setAttribute('aria-checked', String(on));
  });
  $$('[data-tier]').forEach(function (b) {
    var on = b.getAttribute('data-tier') === state.tier;
    b.classList.toggle('is-on', on);
    b.setAttribute('aria-checked', String(on));
  });
  $$('[data-pay]').forEach(function (b) {
    var on = b.getAttribute('data-pay') === state.pay;
    b.classList.toggle('is-on', on);
    b.setAttribute('aria-checked', String(on));
  });

  var up = $('#usePoints');
  if (up) up.setAttribute('aria-pressed', String(state.usePoints));
  var upNote = $('#usePointsNote');
  if (upNote) {
    upNote.textContent = state.usePoints
      ? nf.format(r.used) + 'P 사용 · 결제 ' + won(r.payAmount)
      : '보유 ' + nf.format(CONFIG.rewards.available) + 'P · 사용 안 함';
  }

  var sumFare = $('#sumFare');
  if (sumFare) sumFare.textContent = won(r.payAmount);
  var sumPoints = $('#sumPoints');
  if (sumPoints) sumPoints.textContent = state.pay === 'cash' ? nf.format(r.earn) + 'P' : '적립 없음';
  var sumXrp = $('#sumXrp');
  if (sumXrp) {
    sumXrp.textContent = state.pay === 'cash' && r.earn > 0 ? '≈ ' + xrp2(r.xrp) + ' XRP' : '현금 결제 시 적립';
  }
  var sumNote = $('#sumNote');
  if (sumNote) {
    if (state.pay === 'cash') {
      sumNote.textContent = state.usePoints
        ? '적립금 사용분은 적립 대상에서 제외됩니다. 남은 금액의 10% 적립.'
        : '현금 결제 시 요금의 10%가 포인트로 적립됩니다.';
    } else {
      var cashEarn = Math.floor(r.price * CONFIG.rewards.rate / 100 / 10) * 10;
      sumNote.textContent = '카드는 적립 대상이 아닙니다. 현금으로 결제하면 ' + nf.format(cashEarn) + 'P 적립.';
    }
  }

  var bd = $('#breakdown');
  if (bd) {
    var usedLine = r.used
      ? '<li><span>적립금 사용</span><b>−' + won(r.used) + '</b></li>' : '';
    bd.innerHTML =
      '<li><span>기본요금 <small>(' + r.p.includedKm + 'km 포함 · ' + r.p.label + ')</small></span><b>' + won(r.p.base) + '</b></li>' +
      '<li><span>추가 거리 ' + r.extraKm + 'km × ' + nf.format(r.p.perKm) + '원</span><b>' + (r.extra > 0 ? won(r.extra) : '—') + '</b></li>' +
      '<li><span>심야 할증 20%</span><b>' + (r.nightFee > 0 ? won(r.nightFee) : '—') + '</b></li>' +
      '<li><span>' + CONFIG.tiers[state.tier].label + ' 선택</span><b>' + won(r.price) + '</b></li>' +
      usedLine +
      '<li><span>결제 예정</span><b>' + won(r.payAmount) + '</b></li>';
  }
}

function renderPoints() {
  var pts = nf.format(CONFIG.rewards.available) + 'P';
  ['#pbPoints', '#pbPoints2'].forEach(function (s) { var el = $(s); if (el) el.textContent = nf.format(CONFIG.rewards.available); });
  var a = $('#pbXrp'), b = $('#pbXrp2');
  var txt = '약 ' + xrp2(CONFIG.rewards.available / state.xrpRate) + ' XRP';
  if (a) a.textContent = '≈ ' + xrp2(CONFIG.rewards.available / state.xrpRate) + ' XRP';
  if (b) b.textContent = txt;
  var sub = $('#pbSub');
  if (sub) sub.textContent = '탈 때마다 요금의 10% 적립 · ' + pts + ' 사용 가능';
}

function renderExchange() {
  var p = clamp(Math.round(Number(state.exchangePoints) || 0), 0, CONFIG.rewards.available);
  var rate = Math.max(1, Number(state.xrpRate) || CONFIG.rewards.xrpRef);
  var qty = p / rate;
  var out = $('#exOut');
  if (out) out.textContent = '약 ' + xrp2(qty) + ' XRP';
  var note = $('#exNote');
  if (note) note.textContent = nf.format(p) + 'P ÷ ' + nf.format(rate) + '원';
  var hint = $('#exHint');
  if (hint) {
    hint.textContent = p < CONFIG.rewards.minPoints
      ? '최소 ' + nf.format(CONFIG.rewards.minPoints) + 'P 부터 신청할 수 있습니다. (현재 ' + nf.format(p) + 'P)'
      : '실제 지급 수량은 교환 신청 접수일의 XRP 시세로 확정됩니다.';
    hint.style.color = p < CONFIG.rewards.minPoints ? '#C2410C' : '';
  }
  var input = $('#exPoints');
  if (input && String(state.exchangePoints) !== input.value) input.value = state.exchangePoints;
}

/* ---------------- 화면 전환 ---------------- */
var SCREENS = ['home', 'history', 'points', 'exchange', 'corp'];
var ALIAS = { call: 'home', fare: 'home', rewards: 'points', corp2: 'corp' };
var TITLES = {
  home: '1866-0000 국가대표 대리운전 | 리플(XRP) 주는 대리운전 앱',
  history: '이용내역 | 국가대표 대리운전 1866-0000',
  points: '적립내역 | 국가대표 대리운전 1866-0000',
  exchange: 'XRP 교환 | 국가대표 대리운전 1866-0000',
  corp: '법인·VIP | 국가대표 대리운전 1866-0000'
};

function setScreen(name, opts) {
  opts = opts || {};
  name = ALIAS[name] || name;
  if (SCREENS.indexOf(name) < 0) name = 'home';
  state.screen = name;

  SCREENS.forEach(function (s) {
    var el = $('[data-screen="' + s + '"]');
    if (el) el.hidden = s !== name;
  });

  $$('.tab[data-go]').forEach(function (b) {
    var on = b.getAttribute('data-go') === name;
    b.classList.toggle('is-on', on);
    if (on) b.setAttribute('aria-current', 'page');
    else b.removeAttribute('aria-current');
  });
  $$('.svc-chip').forEach(function (c) {
    var sv = c.getAttribute('data-service');
    var on = sv === 'corp' ? name === 'corp' : sv === 'daeri' ? name !== 'corp' : false;
    c.classList.toggle('is-on', on);
    c.setAttribute('aria-selected', String(on));
  });

  document.title = TITLES[name] || TITLES.home;
  if (opts.scroll !== false) window.scrollTo({ top: 0, behavior: 'auto' });
  if (opts.push !== false) {
    try {
      history.pushState({ screen: name }, '', '#' + name);
    } catch (e) { /* file:// */ }
  }
}

function screenFromHash() {
  var h = (location.hash || '').replace('#', '');
  h = ALIAS[h] || h;
  return SCREENS.indexOf(h) >= 0 ? h : 'home';
}

/* ---------------- 시트 ---------------- */
var overlayNames = { menu: 'drawerOverlay', info: 'infoOverlay', order: 'orderOverlay', x: 'xOverlay' };

function openOverlay(key) {
  var el = $('#' + overlayNames[key]);
  if (!el) return;
  el.hidden = false;
  document.body.style.overflow = 'hidden';
  if (key === 'menu') {
    var mb = $('#btnMenu');
    if (mb) mb.setAttribute('aria-expanded', 'true');
  }
}

function closeOverlay(key) {
  var el = $('#' + overlayNames[key]);
  if (!el) return;
  el.hidden = true;
  if (key === 'menu') {
    var mb = $('#btnMenu');
    if (mb) mb.setAttribute('aria-expanded', 'false');
  }
  var anyOpen = Object.keys(overlayNames).some(function (k) { return !$('#' + overlayNames[k]).hidden; });
  if (!anyOpen) document.body.style.overflow = '';
}

function closeAll() {
  Object.keys(overlayNames).forEach(function (k) { closeOverlay(k); });
}

/* ---------------- 안내 시트 내용 ---------------- */
var INFO = {
  structure: {
    title: '적립구조',
    html:
      '<h3>탈 때마다 요금의 10%</h3>' +
      '<ul class="step-list">' +
      '<li><i>01</i><span><b>현금으로 결제</b><br>이용요금의 10%가 포인트로 적립됩니다. 1P = 1원 가치.</span></li>' +
      '<li><i>02</i><span><b>첫 이용 20,000P 보너스</b><br>가입 후 첫 호출에 별도로 20,000P가 적립됩니다.</span></li>' +
      '<li><i>03</i><span><b>10,000P 부터 XRP 교환</b><br>신청 접수일의 XRP 시세로 환산해 등록한 지갑주소로 보냅니다.</span></li>' +
      '</ul>' +
      '<p class="hl">예) 18,000원 현금 결제 → 1,800P 적립 → 약 0.60 XRP (참고 시세 3,000원 기준)</p>' +
      '<h3>알아 두세요</h3>' +
      '<ul><li>적립은 <b>현금 결제 기준</b>입니다. 카드·법인 후불은 계약 시 협의합니다.</li>' +
      '<li>적립금은 결제에 사용할 수 있고, 사용한 금액은 적립에서 제외됩니다.</li>' +
      '<li>실제 적립·교환은 1866-0000 상담으로 확정됩니다.</li></ul>'
  },
  noti: {
    title: '공지사항',
    html:
      '<ul>' +
      '<li><b>[안내] 리플(XRP) 주는 대리운전</b> — 현금 결제 시 요금의 10% 포인트 적립, 첫 이용 20,000P. 10,000P 부터 XRP 교환 신청.</li>' +
      '<li><b>[요금]</b> 서울 15,000원부터 · 경기 20,000원부터. 거리·시간대에 따라 달라지며 배차 시 확정됩니다.</li>' +
      '<li><b>[심야]</b> 22시~04시 심야 할증 20%가 적용됩니다(앱 예상 요금에 반영).</li>' +
      '<li><b>[법인]</b> 월 후불 결제와 전자세금계산서 발행. 법인·VIP 탭에서 상담 내용을 남겨 주세요.</li>' +
      '</ul>' +
      '<p class="hl">앱은 참고용이며, 실제 접수·배차는 1866-0000 전화로 확정됩니다.</p>'
  },
  install: {
    title: '앱 설치 안내',
    html:
      '<h3>홈 화면에 추가하면 앱처럼 열립니다</h3>' +
      '<ul class="step-list">' +
      '<li><i>01</i><span><b>안드로이드 (Chrome)</b><br>오른쪽 위 메뉴(⋮)에서 <b>앱 설치</b> 또는 <b>홈 화면에 추가</b>를 누릅니다.</span></li>' +
      '<li><i>02</i><span><b>아이폰 (Safari)</b><br>아래 <b>공유</b> 버튼을 누르고 <b>홈 화면에 추가</b>를 선택합니다.</span></li>' +
      '<li><i>03</i><span><b>홈 화면의 1866 대리 아이콘</b><br>주소창 없이 전체 화면으로 열립니다.</span></li>' +
      '</ul>' +
      '<p class="hl">Google Play · App Store 정식 출시 준비 중입니다.</p>' +
      '<p>설치는 무료이며, 위치 권한은 출발지 자동 설정에만 사용합니다.</p>'
  },
  tow: {
    title: '탁송 접수 안내',
    html:
      '<h3>차량만 옮기는 탁송</h3>' +
      '<p>기사가 동승하지 않고 차량을 목적지까지 옮기는 서비스입니다. 출발지와 도착지, 차량 종류(경차·중형·대형·수입차)를 알려 주세요.</p>' +
      '<ul><li>서울·경기 기본 <b>25,000원부터</b> (거리·차종에 따라 상이)</li>' +
      '<li>주차장 입·출차 위치와 차키 전달 방법을 함께 알려 주시면 빠릅니다.</li>' +
      '<li>법인 차량은 월 후불·세금계산서 발행이 가능합니다.</li></ul>' +
      '<a class="cta" href="tel:1866-0000" data-tel>1866-0000 로 탁송 접수</a>'
  }
};

function openInfo(key) {
  var data = INFO[key];
  if (!data) return;
  var t = $('#infoTitle'), b = $('#infoBody');
  if (t) t.textContent = data.title;
  if (b) b.innerHTML = data.html;
  closeOverlay('menu');
  openOverlay('info');
}

/* ---------------- 호출 시트 ---------------- */
function whenText() {
  if (state.when !== 'reserve') return '지금 · ' + CONFIG.tiers[state.tier].label;
  return '예약 · ' + (state.reserve || '시간 선택') + ' · ' + CONFIG.tiers[state.tier].label;
}
function payText() {
  return state.pay === 'cash' ? '현금 · 선불/착불' : '신용카드';
}

function buildOrderText() {
  var r = calc();
  var lines = [
    '[국가대표 대리운전 호출]',
    '출발: ' + (state.origin || '—'),
    '도착: ' + (state.dest || '통화 시 안내')
  ];
  var via = state.via.filter(Boolean);
  if (via.length) lines.push('경유: ' + via.join(' → '));
  lines.push('시간: ' + (state.when === 'reserve' ? (state.reserve || '예약') : '지금'));
  lines.push('요금: ' + CONFIG.tiers[state.tier].label + ' · ' + won(r.price));
  if (r.used) lines.push('적립금 사용: ' + nf.format(r.used) + 'P');
  lines.push('결제: ' + payText() + ' · 예상 ' + won(r.payAmount));
  lines.push('적립 예상: ' + (state.pay === 'cash' ? nf.format(r.earn) + 'P (약 ' + xrp2(r.xrp) + ' XRP)' : '카드 결제 · 적립 없음'));
  return lines.join('\n');
}

function openOrder() {
  var r = calc();
  var so = $('#sOrigin'), sd = $('#sDest');
  if (so) so.textContent = state.origin || '현재 위치';
  if (sd) sd.textContent = state.dest || '도착지 미입력 (통화 시 안내)';

  var via = state.via.filter(Boolean);
  var viaRow = $('#sViaRow');
  if (viaRow) viaRow.hidden = via.length === 0;
  if (via.length && $('#sVia')) $('#sVia').textContent = via.join(' → ');

  if ($('#sWhen')) $('#sWhen').textContent = whenText();
  if ($('#sPay')) $('#sPay').textContent = payText() + (r.used ? ' · 적립금 ' + nf.format(r.used) + 'P' : '');
  if ($('#sFare')) $('#sFare').textContent = won(r.payAmount) + ' (예상)';
  if ($('#sPoints')) {
    $('#sPoints').textContent = state.pay === 'cash'
      ? nf.format(r.earn) + 'P · 약 ' + xrp2(r.xrp) + ' XRP'
      : '카드 · 적립 없음 (현금 시 ' + nf.format(Math.floor(r.price / 10 / 10) * 10) + 'P)';
  }
  var sms = $('#sSms');
  if (sms) sms.href = smsHref(buildOrderText());

  try {
    if (state.dest.trim()) localStorage.setItem(CONFIG.storage.lastDest, state.dest.trim());
  } catch (e) { /* 저장소를 쓸 수 없으면 넘어간다 */ }
  updateOneTouch();

  openOverlay('order');
}

/* ---------------- 원터치 호출 ---------------- */
function lastDest() {
  try { return (localStorage.getItem(CONFIG.storage.lastDest) || '').trim(); } catch (e) { return ''; }
}
function updateOneTouch() {
  var sub = $('#otSub');
  if (!sub) return;
  var ld = lastDest();
  if (state.dest.trim()) sub.textContent = state.dest.trim() + ' · 바로 호출';
  else if (ld) sub.textContent = ld + ' · 최근 도착지로 호출';
  else sub.textContent = '도착지를 입력하면 한 번에 호출';
}
function oneTouch() {
  if (!state.dest.trim()) {
    var ld = lastDest();
    if (ld) {
      state.dest = ld;
      var d = $('#dest');
      if (d) d.value = ld;
      state.when = 'now';
      $$('[data-when]').forEach(function (x) {
        var on = x.getAttribute('data-when') === 'now';
        x.classList.toggle('is-on', on);
        x.setAttribute('aria-checked', String(on));
      });
      var row = $('#reserveRow');
      if (row) row.hidden = true;
      renderFare();
      toast('최근 도착지로 불러왔습니다.');
    } else {
      toast('도착지를 먼저 입력해 주세요. 다음부터는 원터치로 호출됩니다.');
      var dest = $('#dest');
      if (dest) {
        dest.focus();
        var places = dest.closest('.places');
        if (places) places.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
      return;
    }
  }
  openOrder();
}

/* ---------------- 교환 시트 ---------------- */
function buildExchangeText() {
  var p = state.exchangePoints;
  var rate = state.xrpRate;
  return [
    '[XRP 교환 신청]',
    '포인트: ' + nf.format(p) + 'P',
    '참고 시세: 1 XRP = ' + nf.format(rate) + '원',
    '예상 수량: 약 ' + xrp2(p / rate) + ' XRP',
    '지갑 주소: ' + ($('#exWallet') ? ($('#exWallet').value.trim() || '—') : '—'),
    '데스티네이션 태그: ' + ($('#exTag') ? ($('#exTag').value.trim() || '—') : '—'),
    '이름/연락처: '
  ].join('\n');
}

function openExchangeSheet() {
  var p = state.exchangePoints;
  if (p < CONFIG.rewards.minPoints) {
    toast('최소 ' + nf.format(CONFIG.rewards.minPoints) + 'P 부터 신청할 수 있습니다.');
    var inp = $('#exPoints');
    if (inp) inp.focus();
    return;
  }
  var wallet = $('#exWallet');
  var addr = wallet ? wallet.value.trim() : '';
  if (!addr) {
    toast('XRP 지갑 주소를 입력해 주세요.');
    if (wallet) wallet.focus();
    return;
  }
  if (addr.length < 20 || addr.charAt(0) !== 'r') {
    toast('XRP 지갑 주소를 확인해 주세요. (r로 시작하는 주소)');
    if (wallet) wallet.focus();
    return;
  }
  var rate = state.xrpRate;
  if ($('#xP')) $('#xP').textContent = nf.format(p) + 'P';
  if ($('#xR')) $('#xR').textContent = '1 XRP = ' + nf.format(rate) + '원';
  if ($('#xOut2')) $('#xOut2').textContent = '약 ' + xrp2(p / rate) + ' XRP';
  if ($('#xW')) $('#xW').textContent = addr;
  if ($('#xT')) $('#xT').textContent = ($('#exTag') && $('#exTag').value.trim()) || '없음 (개인 지갑)';
  var sms = $('#xSms');
  if (sms) sms.href = smsHref(buildExchangeText());
  openOverlay('x');
}

/* ---------------- 유틸 ---------------- */
function smsHref(body) {
  var ios = /iPad|iPhone|iPod/.test(navigator.userAgent);
  return 'sms:' + CONFIG.phone.tel + (ios ? '&' : '?') + 'body=' + encodeURIComponent(body);
}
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
  toastTimer = setTimeout(function () { t.classList.remove('is-on'); }, 2800);
}
function copyText(text, ok) {
  var done = function () { toast(ok || '복사했습니다.'); };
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

/* ---------------- 이벤트 ---------------- */
function bind() {
  /* 탭·화면 이동 */
  $$('[data-go]').forEach(function (b) {
    b.addEventListener('click', function () {
      closeAll();
      setScreen(b.getAttribute('data-go'));
    });
  });
  window.addEventListener('popstate', function (e) {
    setScreen((e.state && e.state.screen) || screenFromHash(), { silent: true, push: false });
  });

  /* 메뉴 */
  var mb = $('#btnMenu');
  if (mb) mb.addEventListener('click', function () { openOverlay('menu'); });
  $$('[data-close]').forEach(function (b) {
    b.addEventListener('click', function () { closeOverlay(b.getAttribute('data-close')); });
  });
  $$('.drawer-nav [data-info]').forEach(function (b) {
    b.addEventListener('click', function () { openInfo(b.getAttribute('data-info')); });
  });
  var noti = $('#btnNoti');
  if (noti) noti.addEventListener('click', function () { openInfo('noti'); });

  /* 서비스 전환 */
  $$('[data-service]').forEach(function (b) {
    b.addEventListener('click', function () {
      var sv = b.getAttribute('data-service');
      state.service = sv;
      if (sv === 'corp') { setScreen('corp'); return; }
      if (sv === 'tow') { setScreen('home'); openInfo('tow'); return; }
      setScreen('home');
    });
  });

  /* 접수 방식 */
  $$('[data-mode]').forEach(function (b) {
    b.addEventListener('click', function () {
      $$('[data-mode]').forEach(function (x) {
        var on = x === b;
        x.classList.toggle('is-on', on);
        x.setAttribute('aria-pressed', String(on));
      });
      var p = $('#places');
      if (p) p.scrollIntoView({ behavior: 'smooth', block: 'center' });
      var d = $('#dest');
      if (d) setTimeout(function () { d.focus({ preventScroll: true }); }, 320);
    });
  });

  /* 지금 / 예약 */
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
    });
  });

  /* 지역 */
  $$('[data-region]').forEach(function (b) {
    b.addEventListener('click', function () {
      state.region = b.getAttribute('data-region');
      renderFare();
    });
  });

  /* 거리 */
  var km = $('#kmRange');
  if (km) km.addEventListener('input', function () {
    state.km = clamp(Number(km.value) || 1, 1, 50);
    renderFare();
  });

  /* 심야 */
  var nt = $('#nightToggle');
  if (nt) nt.addEventListener('click', function () {
    state.night = !state.night;
    renderFare();
  });

  /* 요금 3단 */
  $$('[data-tier]').forEach(function (b) {
    b.addEventListener('click', function () {
      state.tier = b.getAttribute('data-tier');
      renderFare();
    });
  });

  /* 요금 조정 */
  var minus = $('#btnMinus'), plus = $('#btnPlus');
  if (minus) minus.addEventListener('click', function () {
    state.adjust = clamp(state.adjust - 1000, -10000, 20000);
    renderFare();
  });
  if (plus) plus.addEventListener('click', function () {
    state.adjust = clamp(state.adjust + 1000, -10000, 20000);
    renderFare();
  });

  /* 결제 */
  $$('[data-pay]').forEach(function (b) {
    b.addEventListener('click', function () {
      state.pay = b.getAttribute('data-pay');
      renderFare();
    });
  });

  /* 적립금 사용 */
  var up = $('#usePoints');
  if (up) up.addEventListener('click', function () {
    state.usePoints = !state.usePoints;
    renderFare();
    if (state.usePoints) toast('보유 적립금 ' + nf.format(CONFIG.rewards.available) + 'P 를 결제에 사용합니다.');
  });

  /* 출발·도착 */
  var origin = $('#origin'), dest = $('#dest');
  if (origin) origin.addEventListener('input', function () { state.origin = origin.value; });
  if (dest) dest.addEventListener('input', function () { state.dest = dest.value; updateOneTouch(); });

  $$('#destChips [data-dest]').forEach(function (b) {
    b.addEventListener('click', function () {
      state.dest = b.getAttribute('data-dest');
      if (dest) dest.value = state.dest;
      renderFare();
    });
  });

  var swap = $('#btnSwap');
  if (swap) swap.addEventListener('click', function () {
    var o = origin ? origin.value : state.origin;
    var d = dest ? dest.value : state.dest;
    if (!d) { toast('도착지를 먼저 입력해 주세요.'); if (dest) dest.focus(); return; }
    state.origin = d;
    state.dest = o;
    if (origin) origin.value = d;
    if (dest) dest.value = o;
    toast('출발지와 도착지를 바꿨습니다.');
  });

  var addVia = $('#btnAddVia');
  if (addVia) addVia.addEventListener('click', addViaRow);
  var loc = $('#btnLocate');
  if (loc) loc.addEventListener('click', locate);

  /* 요금 상세 */
  var bdb = $('#btnBreakdown');
  if (bdb) bdb.addEventListener('click', function () {
    var el = $('#breakdown');
    var open = el.hidden;
    el.hidden = !open;
    bdb.setAttribute('aria-expanded', String(open));
    bdb.textContent = open ? '요금 상세 접기' : '요금 상세 보기';
  });

  /* 호출 */
  var ot = $('#btnOneTouch');
  if (ot) ot.addEventListener('click', oneTouch);

  var order = $('#btnOrder');
  if (order) order.addEventListener('click', function () {
    if (!state.dest.trim()) {
      toast('도착지를 입력해 주세요.');
      if (dest) { dest.focus(); dest.closest('.places').scrollIntoView({ behavior: 'smooth', block: 'center' }); }
      return;
    }
    openOrder();
  });
  var sCopy = $('#sCopy');
  if (sCopy) sCopy.addEventListener('click', function () { copyText(buildOrderText(), '호출 내용을 복사했습니다.'); });

  /* 추천 */
  ['#btnReferral', '#btnReferral2'].forEach(function (s) {
    var b = $(s);
    if (!b) return;
    b.addEventListener('click', function () {
      var text = '1866-0000 국가대표 대리운전 — 탈 때마다 요금의 10% 포인트 적립, 첫 이용 20,000P. 모아서 리플(XRP) 교환.\nhttps://ecoceo32-coder.github.io/daeri-1866/app/';
      if (navigator.share) {
        navigator.share({ title: '국가대표 1866-0000 리플 주는 대리운전', text: text }).catch(function () { copyText(text, '추천 문구를 복사했습니다.'); });
      } else {
        copyText(text, '추천 문구를 복사했습니다. 원하는 곳에 붙여 넣으세요.');
      }
    });
  });
  var st = $('#btnStructure');
  if (st) st.addEventListener('click', function () { openInfo('structure'); });

  /* 포인트·교환 */
  var exp = $('#exPoints');
  if (exp) exp.addEventListener('input', function () {
    state.exchangePoints = clamp(Math.round(Number(exp.value) || 0), 0, CONFIG.rewards.available);
    renderExchange();
  });
  var exr = $('#exRate');
  if (exr) exr.addEventListener('input', function () {
    state.xrpRate = Math.max(1, Number(exr.value) || CONFIG.rewards.xrpRef);
    renderExchange(); renderPoints(); renderFare();
  });
  $$('[data-pct]').forEach(function (b) {
    b.addEventListener('click', function () {
      var pct = Number(b.getAttribute('data-pct')) || 100;
      state.exchangePoints = Math.floor(CONFIG.rewards.available * pct / 100 / 1000) * 1000;
      renderExchange();
    });
  });
  var bx = $('#btnExchange');
  if (bx) bx.addEventListener('click', openExchangeSheet);
  var xCopy = $('#xCopy');
  if (xCopy) xCopy.addEventListener('click', function () { copyText(buildExchangeText(), '교환 신청 내용을 복사했습니다.'); });

  /* 이용내역 */
  $$('#trips [data-copy]').forEach(function (b) {
    b.addEventListener('click', function () {
      var li = b.closest('.trip');
      var o = li.querySelector('[data-again]');
      if (!o) return;
      copyText('[대리운전 호출]\n출발: ' + o.getAttribute('data-origin') + '\n도착: ' + o.getAttribute('data-dest'), '이전 주문을 복사했습니다.');
    });
  });
  $$('#trips [data-again]').forEach(function (b) {
    b.addEventListener('click', function () {
      var o = b.getAttribute('data-origin'), d = b.getAttribute('data-dest');
      state.origin = o; state.dest = d;
      if (origin) origin.value = o;
      if (dest) dest.value = d;
      state.when = 'now';
      $$('[data-when]').forEach(function (x) {
        var on = x.getAttribute('data-when') === 'now';
        x.classList.toggle('is-on', on);
        x.setAttribute('aria-checked', String(on));
      });
      var row = $('#reserveRow');
      if (row) row.hidden = true;
      setScreen('home');
      renderFare();
      toast('이전 주문을 불러왔습니다. 출발 시간만 확인하세요.');
    });
  });
  $$('.filter button').forEach(function (b) {
    b.addEventListener('click', function () {
      $$('.filter button').forEach(function (x) { x.classList.toggle('is-on', x === b); });
      var kind = b.textContent.trim();
      $$('#trips .trip').forEach(function (li) {
        li.classList.toggle('hide', kind !== '전체' && li.getAttribute('data-kind') !== kind);
      });
    });
  });

  /* 법인 폼 */
  var corpSms = $('#corpSms'), corpCopy = $('#corpCopy');
  function corpText() {
    var n = ($('#corpName') || {}).value || '';
    var m = ($('#corpManager') || {}).value || '';
    var p = ($('#corpPhone') || {}).value || '';
    var s = ($('#corpMemo') || {}).value || '';
    if (!n.trim() && !p.trim() && !s.trim()) return '';
    return ['[법인 상담 문의]', '회사: ' + (n || '—'), '담당: ' + (m || '—'), '연락처: ' + (p || '—'), '요청: ' + (s || '—')].join('\n');
  }
  if (corpSms) corpSms.addEventListener('click', function (e) {
    var t = corpText();
    if (!t) { e.preventDefault(); toast('회사명이나 연락처를 먼저 입력해 주세요.'); return; }
    corpSms.href = smsHref(t);
  });
  if (corpCopy) corpCopy.addEventListener('click', function () {
    var t = corpText();
    if (!t) { toast('회사명이나 연락처를 먼저 입력해 주세요.'); return; }
    copyText(t, '상담 내용을 복사했습니다.');
  });

  /* ESC 닫기 */
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') closeAll();
  });

  bindInstall();
  buildReserveOptions();

  /* 현재 시각이 심야면 기본 켜기 */
  var h = new Date().getHours();
  state.night = (h >= CONFIG.night.from || h < CONFIG.night.to);
}

/* ---------------- 경유지 ---------------- */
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
    wrap.className = 'pl';
    wrap.innerHTML =
      '<span class="dot" style="background:#8FA3BF"></span>' +
      '<label class="pl-body"><span class="pl-label">경유지 ' + (i + 1) + '</span>' +
      '<input type="text" placeholder="경유지를 입력하세요" value="' + escapeAttr(v) + '"></label>' +
      '<button type="button" class="mini-remove" aria-label="경유지 삭제">×</button>';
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

/* ---------------- 현 위치 ---------------- */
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

/* ---------------- 예약 시간 ---------------- */
function buildReserveOptions() {
  var sel = $('#reserveTime');
  if (!sel) return;
  var now = new Date();
  var start = new Date(now.getTime() + 30 * 60000);
  start.setMinutes(Math.ceil(start.getMinutes() / 10) * 10, 0, 0);
  var opts = [];
  for (var i = 0; i < 72; i++) {
    var d = new Date(start.getTime() + i * 10 * 60000);
    var same = d.toDateString() === now.toDateString();
    var tomorrow = new Date(now.getTime() + 24 * 3600 * 1000).toDateString() === d.toDateString();
    var day = same ? '오늘' : (tomorrow ? '내일' : '모레');
    var hh = d.getHours(), mm = d.getMinutes();
    var ap = hh < 12 ? '오전' : '오후';
    var h12 = hh % 12 || 12;
    var label = day + ' ' + ap + ' ' + h12 + ':' + (mm < 10 ? '0' + mm : mm);
    opts.push('<option value="' + label + '">' + label + '</option>');
  }
  sel.innerHTML = opts.join('');
  state.reserve = sel.options.length ? sel.options[0].value : '';
  sel.addEventListener('change', function () { state.reserve = sel.value; });
}

/* ---------------- 설치 (PWA) ---------------- */
var deferredPrompt = null;
function isStandalone() {
  return window.matchMedia('(display-mode: standalone)').matches ||
    window.matchMedia('(display-mode: fullscreen)').matches ||
    window.navigator.standalone === true;
}
function installDismissed() {
  try {
    var t = Number(localStorage.getItem(CONFIG.storage.install) || 0);
    return t && (Date.now() - t) < 7 * 24 * 3600 * 1000;
  } catch (e) { return false; }
}
function bindInstall() {
  var topBtn = $('#installBtn');
  if (isStandalone()) document.documentElement.classList.add('standalone');

  window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault();
    deferredPrompt = e;
  });
  window.addEventListener('appinstalled', function () {
    deferredPrompt = null;
    toast('홈 화면에 추가되었습니다. 앱처럼 실행해 보세요.');
  });

  function go() {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      deferredPrompt.userChoice.then(function () { deferredPrompt = null; });
    } else if (isStandalone()) {
      toast('이미 앱으로 실행 중입니다.');
    } else {
      openInfo('install');
    }
  }
  if (topBtn) topBtn.addEventListener('click', go);

  // 소개 페이지의 "앱 설치하기" 링크(?install=1)로 들어온 경우
  if (/[?&]install=1/.test(location.search)) {
    setTimeout(function () {
      if (isStandalone()) { toast('이미 앱으로 실행 중입니다.'); return; }
      if (deferredPrompt) {
        try { deferredPrompt.prompt(); } catch (e) { openInfo('install'); }
      } else {
        openInfo('install');
      }
    }, 500);
  }
}

/* ---------------- 시작 ---------------- */
document.addEventListener('DOMContentLoaded', function () {
  bind();
  renderFare();
  renderPoints();
  renderExchange();
  updateOneTouch();
  setScreen(screenFromHash(), { push: false, scroll: false });

  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('./sw.js').catch(function () {});
    });
  }
});
