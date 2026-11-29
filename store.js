/* ============================================================
   접수 내역 저장소 (localStorage) — index.html / admin.html 공용
   ------------------------------------------------------------
   레코드 형태:
   {
     id: 'XRP-20261129-001',        // 접수번호
     type: 'call'|'corporate'|'xrp',
     status: 'pending'|'paid',       // 대기 | 지급완료
     createdAt: '2026-11-29T05:10:00.000Z',
     data: { ...폼 입력값 }
   }
   ============================================================ */
window.DAERI_STORE = (function () {
  var TYPE_PREFIX = { call: 'CALL', corporate: 'BIZ', xrp: 'XRP' };

  function key() {
    return (window.DAERI_CONFIG && window.DAERI_CONFIG.storageKey) || 'daeri1866.requests.v1';
  }

  function all() {
    try {
      var raw = localStorage.getItem(key());
      var list = raw ? JSON.parse(raw) : [];
      return Array.isArray(list) ? list : [];
    } catch (e) {
      console.warn('[store] 읽기 실패', e);
      return [];
    }
  }

  function save(list) {
    try {
      localStorage.setItem(key(), JSON.stringify(list));
      return true;
    } catch (e) {
      console.warn('[store] 저장 실패', e);
      return false;
    }
  }

  function add(rec) {
    var list = all();
    list.unshift(rec);
    save(list);
    return rec;
  }

  function update(id, patch) {
    var list = all();
    for (var i = 0; i < list.length; i++) {
      if (list[i].id === id) {
        list[i] = Object.assign({}, list[i], patch);
        save(list);
        return list[i];
      }
    }
    return null;
  }

  function remove(id) {
    var list = all().filter(function (r) { return r.id !== id; });
    save(list);
  }

  function ymd(date) {
    var d = date || new Date();
    return '' + d.getFullYear() +
      String(d.getMonth() + 1).padStart(2, '0') +
      String(d.getDate()).padStart(2, '0');
  }

  /**
   * 접수번호 생성: {TYPE}-{YYYYMMDD}-{3자리 일련번호}
   * TODO(백엔드): 서버 채번으로 교체 (동시 접수 시 중복 방지)
   */
  function nextId(type) {
    var prefix = TYPE_PREFIX[type] || 'REQ';
    var stamp = ymd();
    var head = prefix + '-' + stamp + '-';
    var count = all().filter(function (r) { return String(r.id).indexOf(head) === 0; }).length;
    return head + String(count + 1).padStart(3, '0');
  }

  return {
    all: all,
    save: save,
    add: add,
    update: update,
    remove: remove,
    nextId: nextId,
    TYPE_PREFIX: TYPE_PREFIX
  };
})();
