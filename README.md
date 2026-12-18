# 국가대표 1866-0000 · 리플 주는 대리운전 — 공식 앱(웹앱/PWA) & 앱 소개 페이지

**앱(라이브):** https://ecoceo32-coder.github.io/daeri-1866/app/ (GitHub Pages · `gh-pages` 브랜치)
**앱 소개 페이지:** https://ecoceo32-coder.github.io/daeri-1866/
**저장소:** https://github.com/ecoceo32-coder/daeri-1866

2026-12-19 「대리운전은 무조건 앱으로 만든다. 앱 기준으로 다시 수정해줘」 지시에 따라
웹 폼 접수 중심 홈페이지를 **공식 앱 랜딩 + 모바일 앱(PWA/TWA) 기준** 구조로 전면 개편했습니다.

## 구성

```
daeri-1866/
├── index.html              # 공식 앱 소개(랜딩) — 앱 열기·설치 안내·기능·화면·요금·약관 링크
├── styles.css              # 랜딩 스타일 (앱과 같은 화이트·스카이블루)
├── legal.css               # 약관·정책 문서 공통 스타일
├── privacy.html            # 개인정보처리방침
├── terms.html              # 서비스 이용약관
├── location-terms.html     # 위치기반서비스 이용약관
├── account-deletion.html   # 계정 및 데이터 삭제 안내 (스토어 데이터 삭제 URL)
├── img/app-*.png           # 앱 화면 스크린샷 (랜딩용, 780×1688)
├── app/                    # ★ 공식 앱 (PWA · TWA 패키징 대상)
│   ├── index.html          #   5탭: 첫화면(원터치 호출·요금)·이용내역·적립내역·XRP교환·법인/VIP
│   ├── app.js / styles.css #   앱 로직·스타일 (v4.0)
│   ├── manifest.json       #   PWA 매니페스트 (icons 48~512, maskable, screenshots, shortcuts)
│   ├── sw.js               #   서비스워커 v4 (앱 셸 오프라인 캐시)
│   ├── icons/              #   아이콘 48·72·96·144·192·384·512 · maskable 512 · apple-touch
│   ├── shots/              #   manifest screenshots (780×1688)
│   └── img/                #   앱 히어로 이미지
├── .well-known/assetlinks.json  # TWA Digital Asset Links (지문 자리표시자)
├── twa/                    # Bubblewrap 설정(twa-manifest.json) + 절차 README
├── sitemap.xml / robots.txt / llms.txt
├── favicon.svg
└── (레거시) admin.html / admin.js / store.js / config.js / app.js / intake.js
            — 구 웹 폼 접수(로컬 저장소 데모)용 잔여 파일. 랜딩·앱에서는 사용하지 않음.
```

## 앱 핵심 기능 (2026-12-19 v4.0)

- **원터치 호출** — 첫 화면 상단 버튼. 최근 도착지가 있으면 그대로 확인 시트를 열고, 없으면 도착지 입력으로 안내. 호출 시 도착지를 기기에 저장.
- **예상 요금 계산** — 서울 15,000원~ / 경기 20,000원~, 거리(1~50km), 심야 20%(22~04시), 빠른·일반·실속 3단, 요금 조정.
- **10% 포인트 적립** — 현금 결제 시 이용요금의 10%, 첫 이용 20,000P, 1P = 1원, 적립금 사용.
- **XRP 교환** — 10,000P부터, 참고 시세, 지갑주소·데스티네이션 태그, 문자·복사·전화 신청.
- **이용내역** — 최근 이용 내역, 다시 부르기, 주문 복사.
- **법인·VIP** — 월 후불·세금계산서 상담 내용 문자·복사·전화.
- **앱 설치** — Chrome `beforeinstallprompt` → 설치, 미지원·iOS는 설치 안내 시트. `?install=1`로 설치 안내 바로 열기 지원.
- **약관** — 앱 푸터·드로어에서 개인정보처리방침·이용약관·위치기반서비스 이용약관·계정 및 데이터 삭제 안내 링크.

## 배포

GitHub Pages(`gh-pages` 브랜치)가 라이브입니다. 수정 후 `main`과 `gh-pages`를 함께 푸시합니다.

```bash
git add -A && git commit -m "..."
git push origin main
git push origin main:gh-pages --force   # gh-pages = main 과 동일 트리
```

## TWA(Play 스토어) 준비

`twa/README.md` 참고 — 서명 키 → SHA-256 지문을 `.well-known/assetlinks.json`·`twa/twa-manifest.json`에 반영 → 도메인 루트에서 assetlinks 서비스(자체 도메인 연결 권장) → `bubblewrap init && bubblewrap build`.

## 브랜드·정책 값

- 상호 (주)국가대표 · 대표 김성환 · 사업자등록번호 599-86-02759 · 서울특별시 노원구 동일로207길 23, 4층 414호 · 대표번호 1866-0000
- 포인트: 현금 이용 시 이용요금의 10% 적립, 첫 이용 20,000P, 1P = 1원 가치, 최소 교환 10,000P, 교환 신청 접수일 XRP 시세로 환산, 영업일 1~3일 지급, 참고 시세 3,000원/XRP.
- 요금: 서울 15,000원부터, 경기 20,000원부터, 심야(22~04시) 20% 할증, 탁송 서울·경기 25,000원부터.
- 적립은 현금 결제 기준이며 카드·법인 후불은 계약 시 협의.
- 법률 문서의 시행일은 2026-12-19(버전 1.0)이며, 출시 전 대표 검토가 필요합니다.
