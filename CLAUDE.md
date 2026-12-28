# CLAUDE.md — christmas-tree (다윤의 숲) 프로젝트 지침

## 프로젝트
- `christmas-tree/` : Three.js r128 기반 3D 마을 게임. Android WebView에서 `file://` 로 로드.
- 게임 자산 위치: `christmas-tree/app/src/main/assets/` (`index.html`, `js/*.js`).
- 모듈은 `G3.register(name,{build,update})` 로 등록하고, 실행 순서는 `index.html` 끝쪽 인라인 로더의 `SCRIPTS` 배열 순서(순차 로드).
- 새 JS 파일은 `index.html`의 `SCRIPTS` 배열(`["js/x.js",대략KB]` 또는 경로 문자열)에 순서대로 추가한다. `<script src>` 태그를 추가하지 않는다(로딩 화면/퍼센트가 배열 기준).
- 월드: x∈[-300,300], z 0~약 1054. 화면이 좌우 반전되어 있음(+x가 화면 왼쪽).
- 물띠(6개)로 끊긴 땅들은 신시가지·옛 마을의 N–S 대로 다리(`layout_net.js` bridges, x≈±150·468·812·1092·1296)로 이어져 차·택시가 건넌다. 수영도 가능.

## 작업 규칙
- 개발 브랜치: `release_dawoncity`. 다른 브랜치에는 푸시하지 않는다.
- 사용자가 요청하기 전에는 PR을 만들지 않는다.
- 커밋 메시지 끝에 항상 다음 두 줄을 붙인다.
  ```
  Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>
  Claude-Session: https://claude.ai/code/session_011VyqfhaxeeA9uu9SkdpWSZ
  ```
- 사용자 개인정보(이메일 등)는 외부 서비스로 보내지 않는다. 저장소 산출물에 모델 이름을 넣지 않는다.
- 사용자에게 보고할 때는 한국어로, 검증하지 못한 것은 못 했다고 그대로 쓴다.
- 진행 기록은 `docs/overnight_progress.md` 에 이어서 적는다.
- **작업이 모두 끝나면 항상 검증 → 푸시 → 앱 업데이트까지 한다(사용자가 매번 요청하지 않아도).** 순서: ① 서브에이전트가 모두 끝났는지 확인하고, 디렉터가 직접 다시 측정한다(`window.__loadDone` 이 참일 때까지 기다린 뒤 콘솔 오류 0, `GHNaN` 0, 건물 25 간격 위반 0, 도로 연결, `vehBad` 증가 없음, 로딩 화면 정상, 하천·다리 정상). ② 검증을 통과한 변경만 `release_dawoncity` 에 커밋·푸시한다(`christmas-tree/` 변경이 포함돼야 빌드와 릴리스가 만들어져 앱에서 업데이트 버튼이 뜬다). ③ GitHub Actions 빌드 성공과 릴리스(`xmas-v1.N`)·APK 업로드를 확인한다. ④ 사용자에게 버전을 알린다. 검증에 실패하면 푸시하지 말고 실패 내용을 보고한다. 에이전트가 작업 중일 때의 중간 커밋 금지 규칙은 그대로다. 앱의 업데이트 확인 대상은 `Updater.java` 의 `dawoncity` 저장소이고, 앱 안에서 실제로 업데이트 버튼이 뜨는지는 기기에서 확인하지 못하므로 그렇다고 보고한다.
- **푸시 완료 보고에는 버전(v)을 함께 쓴다.** 앱 버전은 GitHub Actions 실행 번호로 정해진다(`.github/workflows/xmas.yml`: `-PbuildNumber=$((run_number+200))`, APK 이름 `ChristmasTree-1.N.apk`, 릴리스 태그 `xmas-v1.N`). 푸시 뒤 `gh api repos/akskekekdk/dawoncity/actions/runs?head_sha=<커밋 해시>` 로 그 커밋의 실행을 찾아 `v1.<run_number+200>` 형식으로(빌드 번호 = Actions 실행 번호 + 200, 예: 실행 5 → v1.205) 커밋 해시와 함께 알린다. 실행이 아직 없으면 "빌드 대기 중", 워크플로우 대상 브랜치가 아니라 실행이 없으면 "빌드 없음(v 미정)"이라고 그대로 쓴다. 번호를 추측하지 않는다. 빌드가 실패하면 실패했다고 쓴다.


## 서브에이전트
- 정의 파일은 `.claude/agents/*.md` (frontmatter에 name / description / tools / model).
- **디렉터 = 메인 세션.** 전체 로드맵을 관리하고 작업을 나눠 배분하며, 에이전트 결과가 서로 충돌하는지 최종 판단한다. 직접 코드를 짜기보다 "누구에게 무엇을 맡길지"에 집중한다. 서브에이전트는 스스로를 재시작하지 못하므로 디렉터가 라운드를 돌린다(최대 5라운드, 오류가 연속 2라운드 늘면 중단). 같은 파일을 건드릴 에이전트는 동시에 돌리지 않는다.
- 구현 담당(코드 수정 가능):
  - `time-season` ⏰ 실시간 시계, 날씨, 계절 이벤트, 물고기·곤충 출현표
  - `world-terrain` 🏝️ 건물·도로·산·바다·호수·하천·해저터널·타일맵·나무/꽃 성장·지형 편집·맵 생성 (구 naver-map-builder 포함)
  - `dialogue-narrative` 💬 성격별 말투, 대사 풀, 상황별 대사 트리거
  - `housing-decor` 🏠 건물 외관·간판·가구 배치·그리드 스냅·인테리어 점수·용도별 외관
  - `minigame-designer` 🎣 건물 안 미니게임, 낚시, 곤충 채집, 화석 발굴·감정 (구 game-designer 포함, 먼저 `docs/experiences_catalog.md`와 대조, 한 번에 하나)
  - `save-data` 💾 저장 구조, 키 규칙, 버전 마이그레이션
  - `sound-designer` 🎵 시간대별 BGM 설계, 효과음 목록·합성 구현 (AudioContext 추적 필수)
- 명세·검증 담당(게임 코드 수정 금지):
  - `art-director` 🎨 스타일 가이드, 팔레트, 스프라이트·모델 명세와 프롬프트. `docs/art/` 문서만 쓴다.
  - `qa-balance` 🧪 시뮬레이션으로 30일 재화 흐름 등 밸런스 검증, 다른 에이전트 결과 독립 재측정. 스크래치패드와 `docs/qa/`만 쓴다.
  - `code-reviewer` 🔍 읽기 전용(Read/Grep/Glob). 의존성·실행 순서·성능·충돌 위험 점검.
- 코드를 짜는 에이전트와 검증하는 에이전트를 분리한다(자기 작업을 스스로 채점하지 않는다). 구현 에이전트의 검증 수치도 디렉터가 `qa-balance`/직접 재실행으로 다시 확인한다.
- 서브에이전트는 결과를 디렉터에게만 보고한다(한 일 / 바뀐 파일 / 검증 수치 / 못 한 것). 라운드가 모두 끝나면 디렉터가 한 번에 통합 보고한다.
- 이전 에이전트(`agent-manager`, `naver-map-builder`, `graphics-enhancer`, `game-designer`)는 위 구성으로 대체되었다. 그래픽 효과는 `art-director`가 명세를, 담당 영역 에이전트(`time-season` 하늘·날씨, `world-terrain` 지형·물, `housing-decor` 건물)가 구현을 맡는다.
- 서브에이전트가 작업 중일 때는 그 편집을 중간에 커밋하지 않는다. 끝난 뒤 결과를 검증하고 커밋한다.
- 이번 세션에서만 쓸 에이전트는 파일을 커밋하지 말고 호출할 때 지침을 프롬프트로 넘긴다.

## 건물 배치 규칙 (필수)
- **간격**: 모든 건물은 자기 중심 기준 반경 25 안에 다른 건물이 일부라도 있으면 안 된다. 건물 A의 중심에서 건물 B의 발자국(hw×hd 사각형)까지 최단거리 ≥ 25 이고, B의 중심에서 A의 발자국까지도 ≥ 25. 건물 크기와 무관한 고정값이다. 새 건물·재배치 모두 이 규칙을 지킨다.
- **전 건물 적용·맵 확장**: 예외 없이 모든 건물에 적용한다. 규칙 때문에 현재 맵(x∈[-300,300], z 0~약 1054)에 다 못 들어가는 건물은 맵을 넓혀서 주변 도로와 함께 추가한다. 월드 경계, 지면, 물, 미니맵 범위, 충돌 경계, 택시·버스 경로가 새 범위를 따라야 한다.
- **입구 진입로**: 모든 건물의 입구(door)에는 대로에서 뻗어 나온 작은 길(골목·진입로)이 있어야 한다. 막다른 길 없이 도로망(`ROADS2`)과 연결하고 우측주행을 유지한다.
- **문 방향·진입로**: bld_kit 건물(fm_/fa_/lux_)은 문이 가장 가까운 도로를 향하도록 90° 단위로 돌린다(`LAYOUT.siteInfo[id]` yaw·sw=hw/hd 교환, bld_kit 이 그룹 회전·문·COL 상자·BLD_REG 를 함께 처리). 그 밖 모듈의 건물은 회전하지 않고 도로가 문 쪽(−z)에 오는 자리를 먼저 고른다. 모든 문에는 가장 가까운 도로까지 진입로(spur)가 있어야 하고 문 앞 3~4m는 비어 있어야 한다(수상 가옥 boat3·home21 제외).
- **우선순위**: 연결·입구 방향·진입로가 25m 간격보다 우선한다(필요하면 25m 규칙을 어긴다).
- **검증**: 전수 쌍 검사로 규칙 위반 0, 모든 입구→대로 연결, 건물이 물·도로 위에 없음을 확인한다.

## 구현된 시스템 (요약)
- 충돌: `COL` (circle/box/water/bridge/door/resolve/move/inWater). 수영 시 `COL.move(...,{swim:true})`.
- 도로·교통: `window.ROADS/ROADS2`, `js/citynet.js`(도로망), `js/traffic.js`(`TRAFFIC.nearestRoad/roadPath/adopt/release`, `driveRoute`).
- 택시 `js/taxi.js`: 도로 그래프 경로(`planRoad`) + 격자 A* 폴백. 목적지가 물/장애물이면 가까운 빈 땅으로 스냅.
- 마을버스 `js/bus.js`: 6개 노선, 30개 정류장, 버스 12대. 탑승/하차 훅은 `index.html`.
- 수영 `js/swim.js`, 이케아 가구 `js/ikea.js`, 핀치 줌(`CAM_ZOOM` 0.45–2.6), 미니맵 도로·정류장 표시.
- 도로 주변 지면은 `ROAD_LIFT`(0.17)로 올려 캐릭터 하반신이 묻히지 않게 함.
- 오디오: 모든 AudioContext를 추적해 앱이 백그라운드/종료될 때 전부 정지(`index.html`, `MainActivity.java`).

## 검증 방법
- `T2.bx/cy/cn/sp` 로 만든 물건은 마을 전체가 **같은 geometry 하나를 함께 쓴다**. geometry(정점·index)를 그 자리에서 고치지 말고 `clone()` 해서 그 물건에만 넣는다(안 그러면 마을의 원기둥·공이 전부 사라진다).
- 배치·땅·도로를 바꾸면 `node christmas-tree/tools/make_groundmap.js`(발 높이표, 약 8분) → `make_solidmap.js`(충돌표, 약 5분) 순서로 다시 돌린다.
- Playwright(Chromium, swiftshader)로 페이지를 열어 `page.evaluate`로 상태를 확인한다. 테스트 스크립트는 저장소 밖 스크래치패드에 둔다.
- 변경 후 확인: 콘솔 오류 0, 걷기/도로 이동 시 `INSOLID`·`GHNaN` 0, 차량 `vehBad` 0.
- 무거운 전수 테스트(택시 912개 목적지 전체 등)는 한 번에 돌리지 말고 표본·작은 청크로 나눠서 단독 실행한다.

## 알려진 미해결
- 택시 경로 표본 검사에서 일부 위반: 가는 기둥(r 0.1–0.4) 근처 통과 지점 (-45,84), (-16,26), (23,28), (37,210), (-151,765), (3,621). 북쪽 육지(z>900) 건물은 남쪽 출발 시 경로 없음.
- 하천(신갈천 같은 강)은 아직 없음.
- 남쪽 중심부(x±60, z<160)의 손배치 건물 밀집은 그대로.
