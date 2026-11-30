# 국가대표 1866-0000 · 리플 주는 대리운전 — 웹사이트 / 웹앱

**라이브:** https://ecoceo32-coder.github.io/daeri-1866/ (GitHub Pages · `gh-pages` 브랜치)
어드민: https://ecoceo32-coder.github.io/daeri-1866/admin.html (데모 잠금 비밀번호 `1866`)
저장소: https://github.com/ecoceo32-coder/daeri-1866 (public)

`work/wix_my_site_6_분석.md`의 국가대표 대리운전 강점(20년 업력, KB손해보험 100% 가입, 법인 후불·세금계산서, 일일기사·골프·VIP 의전)을 계승하고,
대표번호 **1866-0000**과 **「리플(XRP) 주는 대리운전」** 브랜딩을 전면에 세운 단일 페이지 사이트 + 접수 웹앱입니다.

## 구성

```
daeri-1866-xrp/
├── index.html      # 메인 랜딩 + 계산기 + 신청 폼(3탭) + 접수 모달
├── admin.html      # 데모 어드민(신규/구분별 카운트·접수 목록·검색·상태 변경·CSV·관제용 1클릭 복사)
├── config.js       # ★ 브랜드명·대표번호·적립률·포인트 가치·참고 시세·첫 이용 보너스
├── store.js        # localStorage 접수 저장소 (index/admin 공용)
├── app.js          # 계산기·폼 검증·모달
├── admin.js        # 어드민 동작 + 백엔드 API 스펙 주석
├── styles.css      # 공용 스타일 (v2 라이트 톤 · 화이트/스카이그레이 + 오션블루·앰버 포인트)
├── favicon.svg
├── robots.txt / .nojekyll
├── img/
│   ├── hero-bright-drive.jpg  # 히어로(밝은 해안 고속도로·화이트 세단) 175KB
│   ├── service-chauffeur.jpg  # 서비스 섹션(문을 열어 주는 전문 기사) 134KB
│   ├── xrp-reward-light.jpg   # 적립 섹션·계산기 배경(스마트폰 리워드 그래프) 89KB
│   ├── hero-sedan.jpg         # (이전 다크 테마 히어로 · 미사용 보관)
│   └── xrp-gold.jpg           # (이전 다크 테마 비주얼 · 미사용 보관)
├── shots/               # 데스크톱·모바일 검증 스크린샷
└── verify.py            # 로컬 검증 스크립트(개발용, 배포 불필요)
```

## 브랜드·정책 값 바꾸기

`config.js` 한 파일만 고치면 사이트 전체(히어로·요약표·계산기·FAQ·폼 안내)와 어드민에 반영됩니다.

```js
rewards: {
  ratePercent: 10,          // 현금 이용 시 이용요금의 10% 적립
  firstBonusPoints: 20000,  // 첫 이용 보너스
  pointKrwValue: 1,         // 1P = 1원 가치 (포인트 기준)
  minConvertPoints: 10000,  // 최소 교환 신청 포인트 (1만 원 상당)
  xrpKrwPrice: 3000         // 계산기 참고 시세(원/XRP) — 실제 교환은 신청 시점 시세
}
```

### 디자인 톤 (2026-11-29 v2 · 라이트 리뉴얼)

Wix 시안(`attachments/2026-11-29/wix_my_site_6_desktop.png`)의 밝은 분위기에 맞춰 다크 테마에서 라이트 톤으로 전면 개편했습니다.

| 역할 | 값 |
| --- | --- |
| 배경 | `#FFFFFF` / 섹션 교차 `#F4F8FB` |
| 본문 텍스트 | `#1B2A41` · 제목 `#0B2545` · 보조 `#5D7189` |
| 메인 포인트 (오션블루) | `#0284C7` / `#0EA5E9` |
| 서브 포인트 (앰버 · 전화 CTA) | `#D97706` / `#F59E0B` |
| 경계선 | `#E3EAF2` |

- 히어로: `img/hero-bright-drive.jpg`(해안 고속도로·화이트 세단) + 좌측 화이트 그라데이션으로 텍스트 대비 확보
- 적립 섹션: `img/xrp-reward-light.jpg` / 서비스 섹션: `img/service-chauffeur.jpg` — 섹션 머리와 나란히 배치(`.split-head`)
- 색·간격은 `styles.css` 상단 `:root` 변수만 바꾸면 전체에 반영됩니다. 기능 ID·이벤트는 변경하지 않았습니다.

### 요금·적립 안내 멘트 (2026-11-30 반영)

- **전국 어디서나 24시간 기사 배정** — 히어로 배지·핵심 안내 밴드·신뢰 스트립·요약표·FAQ에 반영(기존 ‘서울·경기 전 지역’ 문구 대체)
- **요금 15,000원부터(기본/서울 기준)** / **경기 20,000원부터** — 히어로, 히어로 아래 핵심 안내 밴드(`.keyband`), 요약표, 서비스 카드, 계산기 안내문, JSON-LD `priceRange`·`makesOffer`, `config.js` `pricing` 반영
- **현금 이용 시 10% 적립** — 적립 문구는 모두 ‘현금 이용(결제) 시’ 기준으로 통일. 카드·법인 후불의 적립률은 문구에 넣지 않고, 법인 FAQ는 “계약 시 적립 조건 협의”로 표기

### 포인트 ↔ XRP 정책 (2026-11-29 확정 방향)

- **평소 적립은 포인트만**: 현금 이용 시 이용요금의 10% + 첫 이용 20,000P를 모두 `P`로 적립. `1P = 1원 가치`.
- **XRP 교환은 나중에 신청**: 모아 둔 포인트를 교환 신청할 때, **신청 시점(접수일)의 XRP 시세**로 환산해 지급.
  `교환 XRP = 포인트 × pointKrwValue ÷ 신청 시점 XRP 시세(원)` — 예) 20,000P ÷ 3,000원 = 약 6.67 XRP
- 계산기의 메인 숫자는 **적립 포인트**이고, XRP는 `참고: 입력 시세 기준 약 X.XX XRP`로 부가 표시만 합니다.
- 그래서 `1P = 1XRP` 같은 고정 비율 문구는 사이트 어디에도 없습니다(verify.py가 검사).

## 로컬 실행

```bash
cd work/daeri-1866-xrp
python3 -m http.server 8000
# http://localhost:8000/          → 사이트
# http://localhost:8000/admin.html → 데모 어드민 (비밀번호 1866)
```

자동 검증(선택, 개발 환경에 playwright 필요):

```bash
python3 verify.py   # 1280×800 / 390×844 렌더, 콘솔오류·계산기·폼·어드민 점검, shots/ 갱신
```

## 배포 (GitHub Pages 등)

모든 경로가 상대경로(`./`)라서 폴더를 그대로 올리면 동작합니다.

1. 저장소 생성 후 `index.html`, `admin.html`, `config.js`, `store.js`, `app.js`, `admin.js`, `styles.css`, `favicon.svg`, `.nojekyll`, `robots.txt`, `img/` 를 루트에 업로드
2. Settings → Pages → Branch `main` / `root` 지정
3. 도메인 확정 후 `config.js`의 `siteUrl`에 `https://...` 입력 → canonical·og:url 자동 생성
4. `index.html`의 `og:image`, JSON-LD `image`를 절대 URL로 교체
5. `admin.html`은 검색 노출을 막아 두었지만(`noindex`), 실제 운영에서는 서버 인증 뒤로 옮길 것

## 어드민 관제용 1클릭 복사

- 개인 호출(`call`) 접수 행과 상세 모달에 **[📋 관제용 복사]** 버튼이 있습니다.
- 누르면 아래 한 줄이 클립보드에 복사되고, 버튼이 1.5초간 **✅ 복사됨**으로 바뀝니다.

  ```
  [출발지] → [도착지] / 연락처: [전화번호] / 차종·비고: [내용] / 예상요금: [금액]
  ```

- `차종`은 `data.car`/`data.carType`, `비고`는 `data.memo`를 합쳐 넣고, 없으면 `-`입니다.
- `예상요금`은 `data.estimateFee`(또는 `fee`·`amount`)가 있으면 `25,000원` 형태로, 없으면 `-`입니다.
  사이트 호출 폼은 요금을 받지 않으므로 관제에서 확인해 채우는 값입니다.
- `navigator.clipboard.writeText`가 막히는 환경(HTTP·구형 모바일)에서는 `textarea + execCommand('copy')` fallback으로 동작합니다.
- 상단에는 전체·대기·완료·포인트 교환 카운트와 함께 **신규(최근 24시간)·개인 호출·법인·포인트 교환** 건수가 표시됩니다.

## 접수 데이터 흐름 (현재 = 데모)

- 사이트 폼 제출 → `localStorage['daeri1866.requests.v1']`에 저장 → 접수번호 발급 → 확인 모달
- `admin.html`이 같은 브라우저 저장소를 읽어 목록/상태를 보여 줌
- 따라서 **다른 기기·다른 방문자의 접수는 서로 보이지 않습니다.** 실제 서비스 전에는 백엔드 필요

### 백엔드 API 스펙 (admin.js 상단 주석과 동일)

| 메서드 | 경로 | 용도 |
|---|---|---|
| GET | `/api/requests?type=&status=&q=&page=&size=` | 목록·검색 |
| POST | `/api/requests` | 사이트 폼 접수(서버 채번) |
| PATCH | `/api/requests/:id` | 상태 변경 `{status:'paid'|'pending'}` |
| DELETE | `/api/requests/:id` | 삭제 |
| GET | `/api/requests/export` | CSV |

모든 요청에 관리자 인증(세션 또는 `Authorization: Bearer <token>`)이 필요합니다.

## 확인이 필요한 값 (게시 전)

- **1866-0000** 번호의 실제 개통·연결 여부
- 상호·대표자·사업자등록번호·주소 (분석 문서의 `(주)국가대표 / 김성환 / 599-86-02759 / 서울특별시 노원구 동일로207길 23, 4층 414호`)
- 적립률 10%(현금 이용 기준)·첫 이용 20,000P·1P=1원 가치·최소 10,000P·교환은 신청 시점 시세 정산·지급 소요(영업일 1~3일) 등 정책 문구
- 기본(서울) 15,000원~ / 경기 20,000원~ 요금 기준, 전국 24시간 배차 범위

## 접근성·SEO

- `word-break: keep-all`, h1→h2 구조, 모든 이미지 대체텍스트, 폼 label 연결, 키보드 탭 전환(←/→), 모달 포커스 트랩
- JSON-LD `LocalBusiness` + `FAQPage`, OG/Twitter 카드, `format-detection: telephone=yes`, `tel:1866-0000` 링크(헤더·히어로·모바일 하단바·푸터)
- `prefers-reduced-motion` 대응
