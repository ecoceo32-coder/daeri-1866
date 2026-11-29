/* ============================================================
   데모 어드민 — 접수 내역 조회 / 상태 변경
   ------------------------------------------------------------
   [백엔드 연동 스펙 (프론트 계약)]
   1) 인증
      - 실제 운영에서는 이 잠금 화면을 서버 인증으로 교체한다.
      - 모든 요청 헤더: Authorization: Bearer <admin token> (또는 세션 쿠키 + CSRF)
   2) 목록
      GET /api/requests?type=call|corporate|xrp&status=pending|paid&q=<검색어>&page=1&size=50
      200 → { ok:true, total:123, items:[ { id, type, status, createdAt, data:{...} } ] }
   3) 접수 (사이트 폼)
      POST /api/requests
      body → { type, data:{...}, submittedAt, source:'web' }
      201 → { ok:true, id:'XRP-20261129-001' }   // 서버 채번(동시 접수 중복 방지)
   4) 상태 변경
      PATCH /api/requests/:id  body { status:'paid'|'pending', memo? }
      200 → { ok:true, item:{...} }
   5) 삭제
      DELETE /api/requests/:id  → 204
   6) 내보내기
      GET /api/requests/export?from=YYYY-MM-DD&to=YYYY-MM-DD → text/csv (UTF-8 BOM)
   ※ 아래 코드는 위 API가 없을 때 localStorage 로 동작하는 데모 구현이다.
     fetchRequest()/persistStatus() 두 함수만 교체하면 서버 연동으로 바뀐다.
   ============================================================ */
(function () {
  'use strict';

  var CFG = window.DAERI_CONFIG || {};
  var STORE = window.DAERI_STORE;
  var nf = new Intl.NumberFormat('ko-KR');
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var fmt = function (n) { return nf.format(Math.round(Number(n) || 0)); };
  var nfXrp = new Intl.NumberFormat('ko-KR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  var fmtXrp = function (n) { return nfXrp.format(Math.round((Number(n) || 0) * 100) / 100); };

  var TYPE_LABEL = { call: '개인 호출', corporate: '법인 후불', xrp: '포인트→XRP 교환' };
  var state = { filter: 'all', q: '', items: [] };

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function fmtDate(iso) {
    var d = new Date(iso);
    if (isNaN(d)) return '-';
    var p = function (n) { return String(n).padStart(2, '0'); };
    return d.getFullYear() + '.' + p(d.getMonth() + 1) + '.' + p(d.getDate()) + ' ' + p(d.getHours()) + ':' + p(d.getMinutes());
  }

  function maskWallet(w) {
    w = String(w || '');
    if (w.length < 12) return w;
    return w.slice(0, 6) + '…' + w.slice(-5);
  }

  function summaryOf(rec) {
    var d = rec.data || {};
    if (rec.type === 'call') {
      var s = (d.from || '') + ' → ' + (d.to || '');
      if (d.memo) s += ' · ' + d.memo;
      return s;
    }
    if (rec.type === 'corporate') {
      return (d.company || '') + ' · ' + (d.volume || '') + ' · 세금계산서 ' + (d.tax || '-');
    }
    return fmt(d.points) + 'P 교환 신청 · ' + maskWallet(d.wallet) +
      (d.estimateXrp != null ? ' · 참고 약 ' + fmtXrp(d.estimateXrp) + ' XRP' : '');
  }

  function whoOf(rec) {
    var d = rec.data || {};
    if (rec.type === 'corporate') return { main: d.company || '-', sub: d.name || '' };
    return { main: d.name || '-', sub: d.exchange || '' };
  }

  /* ---------------- 관제 프로그램 수기 입력용 문구 ---------------- */
  /* 예상요금: 접수 데이터에 금액이 있으면 그 값을, 없으면 '-' */
  function feeOf(d) {
    var v = d.estimateFee != null ? d.estimateFee : (d.fee != null ? d.fee : d.amount);
    if (v == null || String(v).trim() === '') return '-';
    var n = Number(String(v).replace(/[^0-9.]/g, ''));
    if (!isFinite(n) || n <= 0) return String(v);
    return fmt(n) + '원';
  }

  /* [출발지] → [도착지] / 연락처: [전화번호] / 차종·비고: [내용] / 예상요금: [금액] */
  function controlText(rec) {
    var d = rec.data || {};
    var car = d.car || d.carType || '';
    var memo = d.memo || '';
    var carMemo = [car, memo].filter(function (x) { return String(x == null ? '' : x).trim(); }).join(' · ') || '-';
    return (d.from || '-') + ' → ' + (d.to || '-') +
      ' / 연락처: ' + (d.phone || '-') +
      ' / 차종·비고: ' + carMemo +
      ' / 예상요금: ' + feeOf(d);
  }

  /* HTTP·구형 모바일 대비: clipboard API → textarea fallback */
  function legacyCopy(text) {
    var ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.top = '0';
    ta.style.left = '-9999px';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    var ok = false;
    try {
      ta.focus();
      ta.select();
      ta.setSelectionRange(0, ta.value.length);   // iOS
      ok = document.execCommand('copy');
    } catch (e) {
      ok = false;
    }
    document.body.removeChild(ta);
    return ok;
  }

  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text).then(
        function () { return true; },
        function () { return legacyCopy(text); }
      );
    }
    return Promise.resolve(legacyCopy(text));
  }

  function copyControl(id, btn) {
    var rec = findRec(id);
    if (!rec) return;
    var text = controlText(rec);
    copyText(text).then(function (ok) {
      if (!ok) {
        toast('복사에 실패했습니다. 상세 화면의 문구를 직접 선택해 주세요.');
        return;
      }
      toast('관제용 문구를 복사했습니다.');
      if (!btn) return;
      if (!btn.getAttribute('data-label')) btn.setAttribute('data-label', btn.textContent);
      btn.textContent = '✅ 복사됨';
      btn.classList.add('copied');
      clearTimeout(btn._copyTimer);
      btn._copyTimer = setTimeout(function () {
        btn.textContent = btn.getAttribute('data-label');
        btn.classList.remove('copied');
      }, 1500);
    });
  }

  /* ---------------- 데이터 ---------------- */
  function load() {
    state.items = STORE.all();
    renderStats();
    renderTable();
  }

  function renderStats() {
    var items = state.items;
    $('#statAll').innerHTML = fmt(items.length) + '<small>건</small>';
    $('#statPending').innerHTML = fmt(items.filter(function (r) { return r.status !== 'paid'; }).length) + '<small>건</small>';
    $('#statPaid').innerHTML = fmt(items.filter(function (r) { return r.status === 'paid'; }).length) + '<small>건</small>';
    $('#statXrp').innerHTML = fmt(items.filter(function (r) { return r.type === 'xrp'; }).length) + '<small>건</small>';

    // 신규(최근 24시간) + 구분별 카운트 — 상단에서 한눈에
    var now = Date.now();
    var isNew = function (r) {
      var t = new Date(r.createdAt).getTime();
      return isFinite(t) && now - t <= 24 * 3600000;
    };
    $('#statNew').textContent = fmt(items.filter(isNew).length);
    $('#statCall').textContent = fmt(items.filter(function (r) { return r.type === 'call'; }).length);
    $('#statCorp').textContent = fmt(items.filter(function (r) { return r.type === 'corporate'; }).length);
    $('#statXrpType').textContent = fmt(items.filter(function (r) { return r.type === 'xrp'; }).length);
  }

  function filtered() {
    return state.items.filter(function (r) {
      var f = state.filter;
      if (f === 'pending' && r.status === 'paid') return false;
      if (f === 'paid' && r.status !== 'paid') return false;
      if (['call', 'corporate', 'xrp'].indexOf(f) >= 0 && r.type !== f) return false;

      if (state.q) {
        var d = r.data || {};
        var hay = [r.id, d.name, d.phone, d.company, d.email, d.wallet, d.from, d.to].join(' ').toLowerCase();
        if (hay.indexOf(state.q.toLowerCase()) < 0) return false;
      }
      return true;
    });
  }

  function renderTable() {
    var list = filtered();
    var tbody = $('#tbody');
    var wrap = $('#tableWrap');
    var empty = $('#emptyState');

    tbody.innerHTML = '';
    if (!state.items.length) {
      wrap.hidden = true;
      empty.hidden = false;
      $('#seedBtn').hidden = false;
      return;
    }
    empty.hidden = true;
    wrap.hidden = false;
    $('#seedBtn').hidden = true;

    if (!list.length) {
      tbody.innerHTML = '<tr><td colspan="8" style="text-align:center;color:#6b7a92;padding:40px 10px">조건에 맞는 접수 내역이 없습니다.</td></tr>';
      return;
    }

    list.forEach(function (rec) {
      var who = whoOf(rec);
      var paid = rec.status === 'paid';
      var tr = document.createElement('tr');
      tr.innerHTML =
        '<td class="id">' + esc(rec.id) + '</td>' +
        '<td><span class="type ' + esc(rec.type) + '">' + esc(TYPE_LABEL[rec.type] || '-') + '</span></td>' +
        '<td><div class="who">' + esc(who.main) + (who.sub ? '<span>' + esc(who.sub) + '</span>' : '') + '</div></td>' +
        '<td>' + esc((rec.data || {}).phone || '-') + '</td>' +
        '<td><div class="summary">' + esc(summaryOf(rec)) + '</div></td>' +
        '<td><time datetime="' + esc(rec.createdAt) + '">' + fmtDate(rec.createdAt) + '</time></td>' +
        '<td><span class="status ' + (paid ? 'paid' : 'pending') + '">' + (paid ? '지급완료' : '대기') + '</span></td>' +
        '<td><div class="row-actions">' +
          (rec.type === 'call'
            ? '<button class="mini copy" type="button" data-act="copy" data-id="' + esc(rec.id) + '">📋 관제용 복사</button>'
            : '') +
          '<button class="mini primary" type="button" data-act="toggle" data-id="' + esc(rec.id) + '">' + (paid ? '대기로' : '지급완료') + '</button>' +
          '<button class="mini" type="button" data-act="detail" data-id="' + esc(rec.id) + '">상세</button>' +
          '<button class="mini danger" type="button" data-act="delete" data-id="' + esc(rec.id) + '">삭제</button>' +
        '</div></td>';
      tbody.appendChild(tr);
    });
  }

  /* ---------------- 동작 ---------------- */
  var toastTimer;
  function toast(msg) {
    var el = $('#toast');
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove('show'); }, 2400);
  }

  function findRec(id) {
    return state.items.filter(function (r) { return r.id === id; })[0];
  }

  function toggleStatus(id) {
    var rec = findRec(id);
    if (!rec) return;
    var next = rec.status === 'paid' ? 'pending' : 'paid';
    // TODO(백엔드): PATCH /api/requests/:id  body { status: next } 로 교체
    STORE.update(id, { status: next, updatedAt: new Date().toISOString() });
    load();
    toast(rec.id + ' → ' + (next === 'paid' ? '지급완료' : '대기') + '로 변경했습니다.');
    if ($('#detailModal').classList.contains('open')) openDetail(id);
  }

  function removeRec(id) {
    var rec = findRec(id);
    if (!rec) return;
    if (!confirm('접수 ' + rec.id + ' 를 삭제할까요?\n삭제한 내역은 되돌릴 수 없습니다.')) return;
    // TODO(백엔드): DELETE /api/requests/:id
    STORE.remove(id);
    load();
    closeDetail();
    toast('삭제했습니다.');
  }

  function openDetail(id) {
    var rec = findRec(id);
    if (!rec) return;
    var d = rec.data || {};
    var rows = [['접수번호', rec.id], ['구분', TYPE_LABEL[rec.type] || '-'], ['접수일시', fmtDate(rec.createdAt)], ['상태', rec.status === 'paid' ? '지급완료' : '대기']];
    Object.keys(d).forEach(function (k) {
      var label = {
        name: '이름', phone: '연락처', company: '회사명', email: '이메일', from: '출발지', to: '도착지',
        when: '이용 예정', people: '인원', memo: '요청 사항', volume: '월 예상 건수', tax: '세금계산서',
        points: '교환 신청 포인트', pointsKrw: '포인트 원화 가치', refPrice: '참고 시세(원/XRP)',
        estimateXrp: '교환 예상(참고)', settlePolicy: '정산 기준', wallet: '지갑주소', wallet2: '지갑주소 재확인',
        tag: '데스티네이션 태그', exchange: '거래소/지갑'
      }[k] || k;
      var v = d[k];
      if (k === 'estimateXrp') v = '약 ' + fmtXrp(v) + ' XRP';
      if (k === 'points') v = fmt(v) + 'P';
      if (k === 'pointsKrw') v = fmt(v) + '원 상당';
      if (k === 'refPrice') v = fmt(v) + '원 / 1XRP';
      rows.push([label, v]);
    });

    $('#detailTitle').textContent = rec.id;
    $('#detailSub').textContent = TYPE_LABEL[rec.type] + ' · ' + (rec.status === 'paid' ? '지급완료' : '대기');
    var body = $('#detailBody');
    body.innerHTML = rows.map(function (r) {
      return '<div class="d-row"><dt>' + esc(r[0]) + '</dt><dd>' + esc(r[1] == null ? '' : r[1]) + '</dd></div>';
    }).join('');
    $('#detailToggle').textContent = rec.status === 'paid' ? '대기로 되돌리기' : '지급완료로 변경';
    $('#detailToggle').setAttribute('data-id', rec.id);

    // 대리운전 호출(개인) 건은 상세에서도 관제용 복사
    var copyBtn = $('#detailCopy');
    if (rec.type === 'call') {
      copyBtn.hidden = false;
      copyBtn.setAttribute('data-id', rec.id);
      copyBtn.setAttribute('data-label', '📋 관제용 복사');
      copyBtn.textContent = '📋 관제용 복사';
      copyBtn.classList.remove('copied');
    } else {
      copyBtn.hidden = true;
    }
    $('#detailModal').classList.add('open');
  }

  function closeDetail() { $('#detailModal').classList.remove('open'); }

  /* ---------------- CSV 내보내기 ---------------- */
  function exportCsv() {
    if (!state.items.length) { toast('내보낼 접수 내역이 없습니다.'); return; }
    // TODO(백엔드): GET /api/requests/export
    var head = ['접수번호', '구분', '상태', '접수일시', '이름/회사', '연락처', '이메일', '내용'];
    var lines = [head.join(',')];
    state.items.forEach(function (r) {
      var who = whoOf(r);
      var row = [r.id, TYPE_LABEL[r.type] || '', r.status === 'paid' ? '지급완료' : '대기',
        fmtDate(r.createdAt), who.main, (r.data || {}).phone || '', (r.data || {}).email || '', summaryOf(r)];
      lines.push(row.map(function (c) {
        return '"' + String(c == null ? '' : c).replace(/"/g, '""').replace(/\r?\n/g, ' ') + '"';
      }).join(','));
    });

    var blob = new Blob(['\ufeff' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    var d = new Date();
    var stamp = d.getFullYear() + String(d.getMonth() + 1).padStart(2, '0') + String(d.getDate()).padStart(2, '0');
    a.href = url;
    a.download = 'daeri1866-requests-' + stamp + '.csv';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
    toast('CSV 파일을 내려받았습니다.');
  }

  /* ---------------- 샘플 데이터 ---------------- */
  function seedDemo() {
    var now = Date.now();
    var samples = [
      {
        id: 'CALL-20261129-001', type: 'call', status: 'pending', createdAt: new Date(now - 42 * 60000).toISOString(),
        data: { name: '김민수', phone: '010-2451-7788', from: '강남역 5번 출구', to: '잠실 레이크팰리스', when: '', people: '1~2명', estimateFee: 25000, memo: '짐이 많아 트렁크 넓은 차량 요청' }
      },
      {
        id: 'BIZ-20261129-001', type: 'corporate', status: 'pending', createdAt: new Date(now - 3 * 3600000).toISOString(),
        data: { company: '(주)에이비비', name: '정주필', phone: '010-3306-4218', email: 'ecoceo32@gmail.com', volume: '월 11~30건', tax: '필요', memo: '임원 의전 위주, 공항 픽업 가능 여부 문의' }
      },
      {
        id: 'XRP-20261129-001', type: 'xrp', status: 'paid', createdAt: new Date(now - 26 * 3600000).toISOString(),
        data: { name: '박서연', phone: '010-8823-1042', points: 26000, pointsKrw: 26000, refPrice: 3000, estimateXrp: 8.6667, settlePolicy: '신청 시점(접수일) 시세 기준 정산', wallet: 'rN7n7otQDd6FczFgLdSqtcsAUxDkw6fzRH', wallet2: 'rN7n7otQDd6FczFgLdSqtcsAUxDkw6fzRH', exchange: '업비트', tag: '1029384', memo: '12월 1일 이후 지급 희망' }
      }
    ];
    var list = STORE.all();
    var added = 0;
    samples.forEach(function (s) {
      if (!list.some(function (r) { return r.id === s.id; })) { list.push(s); added++; }
    });
    STORE.save(list);
    load();
    toast(added ? '샘플 데이터 ' + added + '건을 넣었습니다.' : '샘플 데이터가 이미 있습니다.');
  }

  /* ---------------- 잠금 ---------------- */
  function initLock() {
    var lock = $('#lockScreen');
    var input = $('#passInput');
    var err = $('#lockErr');

    if (sessionStorage.getItem('daeri1866.admin') === '1') {
      lock.hidden = true;
      return;
    }
    function tryUnlock() {
      var pass = (CFG.adminPasscode || '1866');
      if (input.value === pass) {
        sessionStorage.setItem('daeri1866.admin', '1');
        lock.hidden = true;
        err.textContent = '';
        load();
      } else {
        err.textContent = '비밀번호가 맞지 않습니다.';
        input.select();
      }
    }
    $('#unlockBtn').addEventListener('click', tryUnlock);
    input.addEventListener('keydown', function (e) { if (e.key === 'Enter') tryUnlock(); });
    setTimeout(function () { input.focus(); }, 100);
  }

  /* ---------------- 이벤트 ---------------- */
  function init() {
    initLock();
    load();

    $$('.chip').forEach(function (chip) {
      chip.addEventListener('click', function () {
        state.filter = chip.getAttribute('data-filter');
        $$('.chip').forEach(function (c) { c.setAttribute('aria-pressed', String(c === chip)); });
        renderTable();
      });
    });

    $('#searchInput').addEventListener('input', function () {
      state.q = this.value.trim();
      renderTable();
    });

    $('#tbody').addEventListener('click', function (e) {
      var btn = e.target.closest('button[data-act]');
      if (!btn) return;
      var id = btn.getAttribute('data-id');
      var act = btn.getAttribute('data-act');
      if (act === 'toggle') toggleStatus(id);
      else if (act === 'detail') openDetail(id);
      else if (act === 'delete') removeRec(id);
      else if (act === 'copy') copyControl(id, btn);
    });

    $('#detailClose').addEventListener('click', closeDetail);
    $('#detailModal').addEventListener('click', function (e) { if (e.target === this) closeDetail(); });
    $('#detailToggle').addEventListener('click', function () { toggleStatus(this.getAttribute('data-id')); });
    $('#detailCopy').addEventListener('click', function () { copyControl(this.getAttribute('data-id'), this); });
    window.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') closeDetail();
    });

    $('#refreshBtn').addEventListener('click', function () { load(); toast('새로고침했습니다.'); });
    $('#exportBtn').addEventListener('click', exportCsv);
    $('#seedBtn').addEventListener('click', seedDemo);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
