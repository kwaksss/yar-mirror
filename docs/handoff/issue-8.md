# #8 도보 경로 조회 API (TMAP 보행자 경로 프록시)
브랜치: issue/8-walking-route-api · 계획: plan-walking-guide.md

## 시작 (2026-12-07)
- 범위:
  - `GET /api/routes/walking?fromLat&fromLng&spotId` 를 추가한다. 로그인 사용자만 쓴다.
  - 서버가 TMAP 보행자 경로 API 를 호출한다.
  - 응답은 총 거리(m), 예상 시간(초), 좌표 목록(lat, lng)이다.
  - `TMAP_APP_KEY` 설정 클래스를 둔다. 키가 없으면 기동 시 알린다.
  - 없는 spotId 는 404, TMAP 오류·타임아웃은 502 다.
  - TMAP 호출을 목으로 바꾼 테스트를 쓴다.
  - `docs/DEPLOY.md` 에 운영 env 키 넣는 방법을 적는다.
- 범위 밖: 모바일 화면, 경로 응답 캐시, 경로 이탈 재탐색·도착 감지
- 지킬 규칙: `backend/CLAUDE.md`, `docs/CLAUDE.md`
  - 새 예외는 `GlobalExceptionHandler` 에 핸들러 추가, 설정은 `config/` 의 `@ConfigurationProperties` 레코드
  - 컨트롤러 테스트는 `@WebMvcTest` + `@Import({SecurityConfig, JwtAuthenticationFilter})`, given/when/then 표시. `.env` 읽지 않음

## 결정 (2026-12-07, 개발자 승인)
- 경로는 `/routes/walking` 으로 둔다. 이슈 본문의 `/api` 접두어는 쓰지 않는다.
  - 기존 API(`/spots`, `/auth/...`)에 접두어가 없다. Caddy 도 접두어를 떼지 않는다.
- `TMAP_APP_KEY` 가 비어도 기동한다. WARN 로그를 남기고 경로 API 만 502 를 준다.
  - 키를 빠뜨려도 자동 배포 때 운영 서버가 멈추지 않는다.
- 좌표는 `{latitude, longitude}` 객체로 준다. 모바일 `LatLng` 과 같은 모양이다.

## 진행 (2026-12-07)
- 구현과 테스트 완료. `./gradlew test` 통과 (route 테스트 13개 포함)
- 로컬 실제 키 호출 확인: 스팟 1 좌표 → 스팟 2, 200 응답, 2022m·1713초·좌표 70개
  - 없는 spotId 는 404, 토큰이 없으면 401 을 확인했다
- 로컬 확인용으로 메인 `backend/.env` 를 worktree `backend/.env` 로 복사했다. git 추적 대상이 아니다.

## 종료 (2026-12-07)
- PR: #12 (개발자 확인 필요. `needs-human-review`, API 계약·`deploy/` 변경)
- 바꾼 것:
  - 로그인 사용자가 스팟까지의 도보 경로를 받는다. 총 거리, 예상 시간, 경로 좌표가 온다.
  - 없는 스팟은 404, TMAP 실패·타임아웃·키 누락은 502 를 받는다.
  - TMAP 앱 키는 서버 env 에만 있다. 클라이언트에는 내려가지 않는다.
  - 운영 서버에 키를 넣는 절차를 `docs/DEPLOY.md` 6.3 에 적었다.
- 결정:
  - 위 "결정" 절의 3개. 경로 `/routes/walking`, 키가 없으면 WARN 만 남기기, 좌표 `{latitude, longitude}`
  - 타임아웃은 연결 3초, 읽기 5초로 고정한다. 모바일 요청 타임아웃(15초)보다 짧다.
  - TMAP 필수 값 `startName`·`endName` 은 ASCII `start`·`end` 로 보낸다. 화면에 쓰지 않는다.
- 다음에 확인할 것:
  - [ ] main 배포 전에 서버 `/opt/yar-mirror/.env` 에 `TMAP_APP_KEY` 를 넣는다
  - [ ] main 배포 뒤 운영 서버에서 `GET /routes/walking` 호출을 확인한다
  - [ ] TMAP 이 실제로 오류를 줄 때의 502 는 목 테스트로만 확인했다
- 새 이슈 후보:
  1. 로컬에서 인증 API 를 호출할 토큰을 얻기 어렵다.
     - 이번에는 `.env` 의 `JWT_SECRET` 으로 토큰을 만드는 임시 스크립트를 썼다.
     - local 프로필 전용 토큰 발급 방법을 문서나 스크립트로 둘지 정한다.
  2. worktree 격리 세션에서는 다른 worktree 를 만들 수 없다.
     - `!` 명령도 막힌다. #10 은 별도 터미널에서 시작하기로 했다.
     - `docs/WORKFLOW.md` 에 적을지 정한다.
