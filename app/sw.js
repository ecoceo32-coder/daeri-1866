/* ============================================================
   국가대표 대리운전 1866-0000 · 서비스워커
   - 앱 셸은 미리 캐시해서 오프라인에서도 열립니다.
   - 문서 요청은 네트워크 우선, 실패하면 캐시된 index.html.
   - 그 밖의 같은 출처 자원은 캐시 우선 + 백그라운드 갱신.
   ============================================================ */
'use strict';

var VERSION = 'daeri-app-v4-20261219-01';
var SHELL = [
  './',
  './index.html',
  './styles.css?v=4.0',
  './app.js?v=4.0',
  './manifest.json',
  './icons/favicon.svg',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-512-maskable.png',
  './img/hero-bright-drive.jpg'
];

var OFFLINE_HTML =
  '<!doctype html><html lang="ko"><meta charset="utf-8">' +
  '<meta name="viewport" content="width=device-width,initial-scale=1">' +
  '<title>오프라인 · 국가대표 대리운전</title>' +
  '<body style="margin:0;font-family:-apple-system,\'Apple SD Gothic Neo\',\'Malgun Gothic\',sans-serif;background:#F4F8FD;color:#0F1B2E">' +
  '<div style="max-width:420px;margin:18vh auto;padding:24px;background:#fff;border:1px solid #E5ECF6;border-radius:20px;text-align:center">' +
  '<p style="font-size:12px;font-weight:800;color:#1A6DFF;letter-spacing:.14em;margin:0 0 8px">OFFLINE</p>' +
  '<h1 style="font-size:21px;margin:0 0 8px">지금은 오프라인입니다</h1>' +
  '<p style="font-size:13px;line-height:1.7;color:#64748B;margin:0 0 18px">앱 화면을 불러오지 못했지만, 전화는 그대로 걸 수 있습니다.<br>전국 24시간 기사 배정.</p>' +
  '<a href="tel:1866-0000" style="display:block;padding:16px;border-radius:14px;background:linear-gradient(135deg,#2A7BFF,#1558DA);color:#fff;font-weight:800;text-decoration:none">1866-0000 로 전화하기</a>' +
  '</div></body></html>';

self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(VERSION).then(function (cache) {
      return cache.addAll(SHELL).catch(function () {
        // 일부 자원이 없어도 설치는 계속한다
        return Promise.all(SHELL.map(function (url) {
          return cache.add(url).catch(function () { return null; });
        }));
      });
    }).then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.map(function (k) {
        if (k !== VERSION) return caches.delete(k);
        return null;
      }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function (event) {
  var req = event.request;
  if (req.method !== 'GET') return;

  var url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // 앱 범위(…/app/) 밖의 요청 — 약관·소개 페이지 등은 서비스워커가 가로채지 않는다
  var scopePath = new URL(self.registration.scope).pathname;
  if (url.pathname.indexOf(scopePath) !== 0) return;

  // 문서(화면 이동): 네트워크 우선 → 캐시 → 오프라인 안내
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req).then(function (res) {
        var copy = res.clone();
        caches.open(VERSION).then(function (c) { c.put('./index.html', copy); });
        return res;
      }).catch(function () {
        return caches.match('./index.html').then(function (hit) {
          return hit || new Response(OFFLINE_HTML, { headers: { 'Content-Type': 'text/html; charset=utf-8' } });
        });
      })
    );
    return;
  }

  // 그 밖: 캐시 우선 + 백그라운드 갱신
  event.respondWith(
    caches.match(req).then(function (hit) {
      var network = fetch(req).then(function (res) {
        if (res && res.status === 200 && res.type === 'basic') {
          var copy = res.clone();
          caches.open(VERSION).then(function (c) { c.put(req, copy); });
        }
        return res;
      }).catch(function () { return hit; });
      return hit || network;
    })
  );
});

self.addEventListener('message', function (event) {
  if (event.data === 'skipWaiting') self.skipWaiting();
});
