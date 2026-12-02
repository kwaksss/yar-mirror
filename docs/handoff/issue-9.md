# #9 지도에 경로선 그리기
브랜치: issue/9-route-polyline · 계획: plan-walking-guide.md

## 시작 (2026-12-02)
- 범위: `KakaoMapView` 에 경로 좌표 prop 을 더한다.
  - 값이 없으면 경로선을 지운다.
  - 네이티브(`kakaoMapHtml.ts`)와 웹(`KakaoMapView.web.tsx`) 둘 다 그린다.
  - 경로가 들어오면 경로 전체가 보이게 지도 범위를 맞춘다.
- 범위 밖: 경로 API 호출, 화면 흐름(#10), 백엔드(#8)
- 지킬 규칙: `mobile/CLAUDE.md` 는 비어 있다.
  - 문서는 `.claude/rules/writing-style.md` 문체를 따른다.
  - 완료 전 `npm run typecheck`, `npm test -- --ci` 를 통과시킨다.
- 메모: worktree 가 main 기준이라 `origin/dev` 에서 브랜치를 새로 만들었다.

## 진행 (2026-12-02)
- `KakaoMapView` 에 `route?: readonly LatLng[] | null` prop 을 더했다.
  - 유효한 점이 2개 미만이면 경로선을 지운다.
  - 지도 HTML 에 `MirrorSpot.setRoute(points)` 를 더했다.
  - 경로선은 `kakao.maps.Polyline` 로 그리고 `setBounds` 로 범위를 맞춘다(여백 48px).
  - `routePayload.ts` 가 좌표를 문자열로 바꾼다. 좌표가 같으면 다시 그리지 않는다.
- `npm run typecheck` 를 통과했다.
- jest 18개 묶음, 121개가 통과했다. worktree 임시 설정으로 돌렸다(아래 후보 1).
- 웹 눈 확인을 Chrome 으로 했다. 임시 코드는 되돌렸다.
  - 경로를 넣으면 경로선이 그려지고 지도가 경로 전체로 옮겨진다.
  - 경로를 빼면 경로선이 지워진다.
  - 콘솔 오류는 없었다.

## 확인 필요
- 실기기(또는 에뮬레이터)에서 경로선 눈 확인. 개발자가 한다.

## 새 이슈 후보
1. worktree 에서 `npm test -- --ci` 가 테스트를 0건 찾는다.
   - 원인: 경로의 `.claude` 점 폴더를 `testMatch` 글롭이 건너뛴다.
   - 우회: `testMatch` 대신 `testRegex` 를 쓴 임시 설정으로 돌렸다.
   - CI 는 이 경로를 쓰지 않아 영향이 없다.
2. (#10 참고) 지도 화면은 위치를 받을 때마다 `center` 를 바꾼다.
   - 그때 `setCenter` 가 경로 범위 맞추기를 덮어쓴다.
   - 웹 확인에서 첫 로드 때 이 현상을 봤다.
   - #10 에서 안내 중에는 위치 따라가기를 끌지 정해야 한다.
3. (#10 참고) 범위 맞추기 여백 48px 은 위쪽 검색창을 고려하지 않는다.
   - 경로 시작점이 검색창 가까이에 붙는다.
   - 필요하면 #10 에서 여백을 prop 으로 받게 한다.

## 종료
(session-end 가 채운다)
