# 크리스마스 트리 앱 — 기술 스택 정리

> 위치: `christmas-tree/` · 패키지: `com.xmastree.app`
> 한마디로 **"Canvas/JS 단일 파일 게임을 WebView로 감싼 Java 안드로이드 앱 + Gradle/GitHub Actions 자동 릴리즈"**

---

## 1. 앱 본체 (화면 · 게임 로직)

| 항목 | 내용 |
|---|---|
| 렌더링 | **HTML5 Canvas 2D API** (직접 draw) |
| 언어 | **바닐라 JavaScript** (프레임워크·빌드툴 없음) |
| 구조 | `app/src/main/assets/index.html` **단일 파일**에 HTML · CSS · JS 전부 |
| 외부 라이브러리 | **없음** (유일한 외부 리소스: Google Fonts `Space Grotesk` CSS 1줄) |
| 이미지 | 얼굴 사진 등은 **base64 Data URI**로 HTML에 인라인 임베드 → 네트워크 의존 X |
| 저장소 | 브라우저 **`localStorage`** (기기 승인 상태 등) |
| 입력 | Pointer 이벤트 기반 **플로팅 조이스틱** (`touch-action:none`) |

구현된 것: 의사 3D 마을(원근 투영 + 둥근 월드 곡률), 캐릭터/동반자/강아지 이동·추적, 리액션 휠·말풍선·ⓐ 상호작용 칩, 시계 HUD·미니맵·낮/밤 틴트, 눈/파티클, 방(크리스마스·사진·집·편지) 장면 등.

---

## 2. 안드로이드 래퍼 (네이티브)

| 항목 | 내용 |
|---|---|
| 언어 | **Java** (Kotlin 아님) |
| 핵심 클래스 | `MainActivity.java`, `Updater.java` |
| 뷰 | **WebView** 전체화면 → `file:///android_asset/index.html` 로드 |
| JS ↔ 네이티브 | `WebView.addJavascriptInterface(..., "AndroidApp")` 브리지 (`appVersion()`, `checkUpdate()`, `window.onUpdateAvailable/onUpToDate`) |
| 앱 내 업데이트 | GitHub Releases API 조회 → 새 APK 다운로드 → **`PackageInstaller`** 세션 설치 |
| SDK | `compileSdk 35` · `targetSdk 35` · `minSdk 26` (Android 8.0+) |
| 자바 버전 | **Java 17** |

---

## 3. 빌드 · 서명

| 항목 | 내용 |
|---|---|
| 빌드 시스템 | **Gradle (Kotlin DSL, `.kts`)** |
| Android Gradle Plugin | **8.9.1** |
| Gradle Wrapper | **8.14.3** |
| 플러그인 | `com.android.application` |
| 서명 | 공유 keystore `app/signing/xmas.keystore` 로 모든 빌드 **동일 서명** (앱 내 업데이트 호환 필수) |
| 버전 | `versionName = "1.<buildNumber>"`, `versionCode = 1 + buildNumber` — CI의 `-PbuildNumber=<run_number>` 로 자동 증가 |

---

## 4. CI / 배포 (GitHub Actions)

워크플로우: `.github/workflows/xmas.yml`

```
push (대상 브랜치, christmas-tree/** 변경 시)
      ↓
Temurin JDK 17 설정
      ↓
./gradlew assembleDebug -PbuildNumber=<run_number>
      ↓
APK 복사 → ChristmasTree-1.<N>.apk
      ↓
gh release create  xmas-v1.<N>   (GitHub Releases 자동 업로드)
```

- 브랜치에 push할 때마다 **버전 자동 증가 + 릴리즈 자동 생성**.
- 앱의 **"업데이트 확인"** 버튼/자동 체크가 이 릴리즈(`xmas-v*` 태그)를 읽어 최신 APK로 업데이트.
- (PhotoClean 앱의 `v2.1.x` 릴리즈와 태그로 분리.)

---

## 5. 개발 · 검증 도구 (로컬/세션)

| 도구 | 용도 |
|---|---|
| **Playwright + Chromium** | 실제 브라우저로 Canvas 렌더링/상호작용 스크린샷 검증 |
| **Node.js** (`node --check`) | `<script>` 추출 후 JS 문법 검증 |
| **Python + Pillow (PIL)** | 사진 얼굴 크롭·리사이즈 → base64 인코딩 |

---

## 6. 아키텍처 한눈에

```
┌─────────────────────────────────────────────┐
│  Android (Java)                              │
│  MainActivity  ──addJavascriptInterface──►   │
│     │  WebView (전체화면)                     │
│     │     └─ file:///android_asset/index.html │
│     │           = HTML + CSS + Canvas2D + JS  │
│     │             (게임/마을/캐릭터 전부)       │
│     └─ Updater → GitHub Releases → 설치       │
└─────────────────────────────────────────────┘
          ▲                         │
          │ gh release(xmas-v*)     │ push
          │                         ▼
   GitHub Actions (Gradle 8.9.1 / JDK17 / assembleDebug)
```

---

## 7. 현재 구성 (기능 · 구조)

단일 `index.html` 안에서 `MODE` 상태로 **허브(마을)** 와 **방 장면들**을 전환하는 캔버스 게임.

### 7.1 접근 게이트 (기기 승인)
- 앱 첫 실행 시 잠금 화면. **기기 ID 허용목록**(`APPROVED_DEVICES`)에 있는 기기만 열림.
- 승인되면 `localStorage`에 기억(처음 1회만 확인). 관리자 PIN/활성화 코드 없이 **소스 허용목록 전용**.

### 7.2 허브 = 동물의숲식 마을 (MODE: hub)
- **의사 3D 투영**(`proj`) + **둥근 월드 곡률**(`curveY`) → 지평선이 좌우로 휘는 입체감.
- **팔로우 카메라**: 플레이어는 화면 중앙 고정, 월드가 스크롤.
- **이동**: 플로팅 조이스틱 드래그. 끝까지 밀면 **달리기(×1.55)** + 발밑 눈먼지 파티클.
- **동행**: 여자(조작) + 남자 + 강아지가 옆·뒤로 따라옴(깊이 정렬로 겹침 처리).
- **건물**: 입장 가능 4채(🎄크리스마스·📷사진·🏢집·💌편지) + 장식 건물 10채(안내소·박물관·재봉소·카페·캠핑 텐트·주민 주택). 건물 양식 함수로 외형 분화(`bldRound/shop/stone/cottage/museum/services/tent/cafe/able/house`).
- **지형**: 잔디·눈·흙길·모래 해변·강(가운데 길이 다리)·연못 — 원근 스트립(`fillGroundQuad`)으로 칠함.
- **조경**: 눈나무·야자수·수국 덤불·장미/노랑 튤립·벤치·가로등·눈사람·바위·울타리·라탄 테이블.
- **UI/HUD**: 상단 둥근 **시계 위젯**(시:분+요일/날짜+해/달, 실시간 **낮/밤 하늘·오버레이 틴트**), 우하단 **미니맵**, 하단 힌트, 눈 내림.

### 7.3 동물의숲식 상호작용 (리서치→반영→검증 3에이전트로 구현)
- **라디얼 리액션 휠**: 😀 버튼 → 플레이어 중심 8칸 이모지 원형 메뉴 → 머리 위 이모지 말풍선 팝업.
- **근접 상호작용 + 꼬리 말풍선**: 동반자/벤치/나무 근처에서 **ⓐ 칩** 표시 → 탭 시 흰 말풍선 한국어 대사.
- **NookPhone식 토스트**: 진입 시 "🎄 크리스마스까지 D-xx" 슬라이드 알림.

### 7.4 방 장면 (건물 진입 시)
- **크리스마스**: 글자가 모여 회전하는 트리 + 장식·캐럴(기존 핵심 연출).
- **집(자이)**: 실제 **오산 헤리티지 자이(Xi)** — 회색 고층 단지 + "SPECIAL LIFE WITH Xi" 게이트 + 간판·배너·도로.
- **사진**: 벽에 액자(너·강아지).
- **편지**: 편지지 메시지("우리 짱짱 다윤 화이팅해 …").
- 방마다 바닥에서 캐릭터 걷기, `←`/아래로 나가기.

### 7.5 캐릭터 이미지
- 여자·남자·강아지 얼굴을 사진에서 **크롭→리사이즈→base64** 로 HTML에 임베드, 원형 클립으로 캐릭터 머리에 표시.

### 7.6 앱 내 업데이트
- 실행 시 네이티브가 최신 릴리즈 확인 → **새 버전이 있을 때만** 업데이트 버튼 노출(`onUpdateAvailable`/`onUpToDate` 훅). 다운로드→`PackageInstaller` 설치.

### 7.7 개발 흐름
`index.html` 편집 → `node --check` 문법 검증 → **Playwright**로 렌더링/상호작용 스크린샷 확인 → 커밋·push → **GitHub Actions**가 APK 빌드 후 Releases에 올림 → 앱 "업데이트"로 수령.

---

_문서 생성: Claude Code_
