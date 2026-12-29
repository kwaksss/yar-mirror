# #28 feat: 스팟 상세 화면 좋아요 버튼과 좋아요 수 표시
브랜치: claude/issue-28-like-button-298849 (worktree 브랜치) · 선행: #27

## 시작 (2026-12-15)
- 범위: 상세 화면 하트 버튼과 좋아요 수, `likeSpot`/`unlikeSpot` API, 타입.
- 범위 밖: 지도 미리보기 시트 좋아요 수(#29), 인기 스팟 화면, 백엔드(#27).
- 지킬 규칙: `mobile/AGENTS.md`(Expo v57 문서 확인). #27 병합 전에는 PR 을 draft 로 둔다.
- API 계약: `POST`/`DELETE /spots/{id}/likes` → `{spotId, likeCount, likedByMe}`. `GET /spots/{id}` 에 `likeCount`, `likedByMe` 가 더해진다.

## 진행 메모
- 보드를 In progress 로 옮기지 못했다. `board.sh move` 가 프로젝트 필드 수정 권한 오류를 냈다.
- 실패 알림은 상세 화면의 기존 오류 표시처럼 버튼 아래 글자로 보여 준다.
- worktree 경로에서는 jest `testMatch` 글롭이 테스트를 못 찾는다. `testRegex` 임시 설정으로 돌렸다.

## 새 이슈 후보
- jest `testMatch` 가 점으로 시작하는 폴더(`.claude/worktrees`) 아래에서 동작하지 않는다.

## 종료
(session-end 가 채운다)
