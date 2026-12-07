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

## 종료
(session-end 가 채운다)
