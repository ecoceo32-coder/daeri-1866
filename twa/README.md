# TWA(Trusted Web Activity) 패키징 준비

`/app/`은 PWA로 동작하며(next: manifest.json · sw.js · 아이콘 48~512 · 스크린샷),
Bubblewrap CLI로 그대로 Android 앱(AAB/APK)으로 감쌀 수 있는 상태입니다.

## 지금 이미 갖춰진 것

| 요건 | 상태 |
| --- | --- |
| 웹 앱 매니페스트 (`app/manifest.json`) | name, short_name, start_url, scope, display=standalone, theme/background color, icons 48~512 + maskable 512, screenshots, shortcuts |
| 서비스워커 (`app/sw.js`) | v4 · 앱 셸 오프라인 캐시 · 범위 밖(약관 페이지)은 가로채지 않음 |
| HTTPS | GitHub Pages 제공 |
| 모바일 390px 풀스크린 앱 UI | `/app/` 5탭(첫화면·이용내역·적립내역·XRP교환·법인/VIP) |
| 스토어 심사 필수 페이지 | `/privacy.html` · `/terms.html` · `/location-terms.html` · `/account-deletion.html` |
| 디지털 에셋 링크 | `.well-known/assetlinks.json` (지문·패키지명 확정 전 자리표시자) |
| Bubblewrap 설정 | `twa/twa-manifest.json` |

## TWA로 실제 빌드하려면 (순서)

1. **서명 키 생성** — 대표님이 직접 보관하는 키로 만듭니다. (`twa/android.keystore`는 저장소에 올리지 마세요.)
   ```bash
   keytool -genkeypair -v -keystore twa/android.keystore -alias android \
     -keyalg RSA -keysize 2048 -validity 10000
   ```
2. **지문 확인** — Google Play Console → 앱 설정 → 앱 무결성(Play 앱 서명)에서 나오는 SHA-256 지문(또는 keytool 결과)을
   `.well-known/assetlinks.json`의 `sha256_cert_fingerprints`와 `twa/twa-manifest.json`의 `fingerprints`에 넣습니다.
   패키지명(`kr.daeri1866.app`)은 Play Console에 앱을 만들 때 최종 확정하는 값이며, 바꾸면 두 파일을 함께 고칩니다.
3. **assetlinks 호스팅 위치** — TWA는 **호스트 루트**의 `https://<도메인>/.well-known/assetlinks.json`만 확인합니다.
   지금처럼 `ecoceo32-coder.github.io/daeri-1866/` 하위 경로면 루트에 놓을 수 없으므로, 둘 중 하나가 필요합니다.
   - (권장) `daeri-1866` 페이지에 자체 도메인(예: `1866-0000.co.kr`)을 연결하고 루트 `/.well-known/assetlinks.json`을 이 저장소에 둔 그대로 서비스
   - 또는 GitHub 계정 사이트 저장소 `ecoceo32-coder/ecoceo32-coder.github.io`를 만들어 루트에 `.well-known/assetlinks.json` 게시
4. **Bubblewrap 빌드**
   ```bash
   npm i -g @bubblewrap/cli
   bubblewrap init --manifest ./twa/twa-manifest.json
   bubblewrap build
   # → app-release-bundle.aab, app-release-signed.apk
   ```
5. **Play Console 업로드** — 내부 테스트 → 심사 제출. 아래 링크를 Play Console에 입력합니다.
   - 개인정보처리방침: `https://<도메인>/privacy.html`
   - 데이터 삭제 요청 URL: `https://<도메인>/account-deletion.html`
   - 앱 액세스: 로그인 없이 이용 가능(로그인 기능 도입 시 테스트 계정 안내)
   - 위치 권한: 출발지 자동 설정 용도로만 사용(백그라운드 위치 권한 미사용)

## 출시 전에 남은 외부 절차 (요약)

- Google Play 개발자 계정(등록비 1회) · Apple Developer Program(연 $99) 가입
- 통신판매업 신고(대리운전 서비스 유료 결제)
- 위치기반서비스사업자 신고 (방송통신위원회 — 위치정보법)
- 개인정보 처리방침·약관의 대표 검토(사업자 정보·수집 항목·보관 기간 확정)
- 배차 관제(콜마너/코나투스 등) API 연동 및 회원·결제·포인트 원장 서버 구축
- App Store용 iOS 빌드: PWA를 WKWebView/Capacitor로 감싸는 별도 프로젝트 필요(현재 이 저장소에는 Android TWA 설정만 있음)
