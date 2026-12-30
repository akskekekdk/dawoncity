# 성수동 팀 지침 (담당 넷 공통)

성수동 느낌의 가상 동네. 붉은 벽돌 2~6층 건물이 줄지어 선 좁은 2차로 길, 리모델링한 공장과 창고(톱니 지붕·철골·녹슨 철판), 큰길을 가로지르는 고가철도와 열차, 뒤로 솟은 지식산업센터 유리 타워가 핵심이다. 실존 상호·브랜드·건물 이름은 쓰지 않는다.

## 소유 경계 (자기 파일만 고친다)
| 담당 | 파일 | 짓는 것 | 단계(B.stage) |
|---|---|---|---|
| 거리 | `ss_streets.js` `ss_rail.js` `ss_props.js` | 건물 밖 땅 위 전부, 고가철도·열차 포함 | 01_ground 02_markings 03_rail 04_train 05_utility 06_green 07_vehicles 08_people |
| 벽돌 | `ss_brick.js` | kind=brick 필지 전부(간판 제외) | 01_mass 02_brickwork 03_glazing 04_shopfront 05_roof 06_steel 07_services 08_ivy_weather |
| 공장·타워 | `ss_factories.js` | kind=factory·tower·apt 전부(간판 제외) | 01_mass 02_roof 03_skin 04_openings 05_remodel 06_detail |
| 간판 | `ss_signage.js` | 모든 간판·글자·그래픽·벽화 | 01_frames 02_panels 03_feature_walls 04_projecting 05_lettering 06_street 07_rail_murals 08_towers |

리드만 고치는 파일: `ss_layout.js`(숫자) `ss_kit.js`(도구) `ss_main.js`(조립) `index.html` 과 그 밖의 모든 게임 파일. 고쳐야 할 것이 있으면 직접 고치지 말고 보고서에 적는다. git 명령(커밋·체크아웃·스태시)은 쓰지 않는다.

## 규칙
- 먼저 `js/ss_layout.js` 와 `js/ss_kit.js` 를 끝까지 읽는다. 숫자(치수·길·필지·층고)는 `SS.K / SS.alleys / SS.lanes / SS.blocks / SS.lots` 에서만 가져온다. 복사해 적지 않는다.
- 파일 모양: `(function(){ 'use strict'; var SS=window.SS; if(!SS||!SS.module) return; … SS.module('streets',{units,build,solids,update}); })();` 모듈 이름은 streets/rail/props/brick/factories/signage. brick·factories 는 이 이름이어야 회색 상자가 꺼진다.
- 그림은 전부 Builder `B` 로 그린다(재질·메시를 새로 만들지 않는다). 움직이는 것(열차 등)만 자기 메시를 만들어 `ctx.root` 에 넣고 `update` 에서 움직인다(재질은 `SS.mats()`).
- `build(u,B,near)`: near=true 는 58m 안, false 는 178m 까지. **near=false 는 건물 한 채 80삼각형 이하**(벽 덩어리·지붕·창을 큰 띠로), 소품은 큰 것만(나무·전봇대) 또는 아무것도 안 그린다.
- 삼각형 예산(near): 벽돌 한 채 3,500 이하(큰길가 눈높이 1층에 집중, lod 1·2 필지는 1,500 이하), 공장 5,000 이하, 타워 2,500 이하, 간판 한 필지 400 이하, 나무 450 이하, 사람 260 이하, 차 500 이하. 한 필지 build 는 8ms 이하(휴대폰에서 끊기지 않게). 한 화면 `tris_loaded` 합계 45만 이하(다 모였을 때).
- 반복 부재(차·사람·자전거·나무·화분·의자·실외기·창 유닛)는 `SS.block` + `B.put`. 자주색 0xff00ff 로 칠한 면은 put 의 tint 색으로 바뀐다.
- 난수는 `SS.rng('이름'+u.id)` 처럼 씨앗 고정. `Math.random` 금지.
- 색: 정점 색은 화면에서 훨씬 밝게 나온다(0x6d6d6d 가 화면에서 0xa8 쯤). 아스팔트는 0x1c1c1e~0x2a2a2c, 붉은 벽돌은 `SS.BRICK` 값에 0.5~0.7배를 곱해야 사진 같은 색이 된다. 반드시 찍어 보고 맞춘다. 벽돌색은 바꿔도 g/r .36~.72, b/g .62~.93 안에 있어야 셰이더가 벽돌 무늬를 입힌다. 어두운 회색 바닥(최대-최소<.075)은 아스팔트 무늬, 밝은 바닥은 보도블록 무늬가 자동으로 붙는다.
- 반사는 g(유리)·k(금속)만. 반투명 재질은 없다: 안이 보여야 하는 가게는 유리를 빼고 창틀만 두거나 열린 문으로 한다.
- 완벽하면 가짜로 보인다: 창마다 미세한 어긋남, 벽돌 색 편차, 빗물 자국, 녹물처럼 원인이 있는 더러움.
- 겹친 면이 깜박이지 않게 바닥 위 얇은 것은 0.012m 이상, 벽 위 붙는 것은 0.02m 이상 띄운다.
- 큰길 한가운데(|x−1610|<3.6)와 보도 안쪽 1.2m 통로에는 부딪히는 것을 두지 않는다. 차가 실제로 다니는 길이라 차도 안에 서 있는 차·물건은 금지(가장자리 주차는 폭 6m 이상 골목의 `RING·OUT` 길에서만, 길 가운데서 1.9m 이상 비우고 — 비지 않으면 놓지 않는다). 건물 앞(−z) 쪽으로 튀어나오는 것은 0.9m 이하, 사람 머리(2.1m) 아래에서는 0.35m 이하.
- 충돌은 `solids(u,COL)`: 큰 덩어리와 기둥·전봇대·화분·벤치만. 필지는 `SS.solidLot(o)`.
- 마을 화면은 폰 세로 화면이고, 가장 많이 보는 것은 3인칭(위 7m에서 내려다봄)과 1인칭(눈높이 1.5m)이다. **1층·보도·바닥이 제일 중요하다.** 겨울에도 나무는 노란 은행나무(이 동네의 상징).

## 확인 방법 (한 번에 약 2~5초)
```
cd /tmp/claude-0/s/919639389697/scratchpad/ssview/<자기 이름 폴더 만들기>
node ../view.js 이름 --only streets,brick S1 S2 S3 P,1614,240 1612,1.6,200,1616,2,215
python3 ../mont.py 합친그림.png 이름_0.png 이름_1.png
```
카메라: `P,x,z`=게임 3인칭, `S1`=드론, `S2`=눈높이, `S3`=망원, 또는 `x,y,z,tx,ty,tz[,fov]`. `--h 21` 이면 밤. 화면에서 +x 는 왼쪽이다. 찍은 그림은 Read 로 직접 보고 **최소 4번 고친다**. 자기 것만 볼 때와 전체를 함께 볼 때 둘 다 확인한다(다른 담당 파일이 도중에 깨져 있으면 `--only` 로 뺀다).

## 끝나면 보고
단계별로 만든 것 / 단계별 삼각형 수 / 가장 오래 걸린 build ms / 확인한 카메라와 그림 경로 / 남은 문제·리드에게 부탁할 것. 확인하지 못한 것은 못 했다고 쓴다.
