# #29 feat: 지도 미리보기 시트에 좋아요 수 표시
브랜치: issue/29-preview-like-count · 선행: #27

## 시작 (2026-12-15)
- 범위: `Spot` 에 `likeCount` 를 더하고, 미리보기 시트에 `♥ 12` 알약으로 보여 준다.
- 범위 밖: 좋아요 누르기, 상세 화면 갱신, 인기 스팟, 백엔드.
- 지킬 규칙: `mobile/AGENTS.md` (Expo v57 문서 확인), `CLAUDE.local.md` 커밋 규칙.
- API 계약: `GET /spots` 각 스팟에 `likeCount`(number)가 붙는다. 좋아요가 없으면 0이다.
- #27 이 병합되기 전까지 PR 은 draft 로 둔다.

## 메모
- `spot.ts` 는 #28 과 같은 줄(`distanceMeters` 바로 아래)에 `likeCount` 를 넣었다.
- 테스트 픽스처 6개 파일에도 `likeCount` 를 넣었다. 타입 검사를 통과하려면 필요하다.
- 보드 이동(`board.sh move`)은 프로젝트 쓰기 권한이 없어 실패했다.
- worktree 경로에 `.claude` 가 있어 `npx jest --ci` 가 테스트를 못 찾는다. `--testMatch "**/src/**/*.test.[jt]s?(x)"` 를 붙여 돌렸다.

## 종료
(session-end 가 채운다)
