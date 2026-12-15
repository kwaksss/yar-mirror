# #27 feat: 스팟 좋아요 테이블과 누르기·취소 API
브랜치: issue/27-spot-likes (로컬 claude/issue-27-spot-likes-4f3e5f) · 계획: 없음 (이슈 본문이 기준)

## 시작 (2026-12-15)
- 범위: `spot_likes` 테이블(V2), `SpotLike` 엔티티와 리포지토리, `POST`/`DELETE /spots/{id}/likes`, 상세의 `likeCount`·`likedByMe`, 목록의 `likeCount`.
- 범위 밖: 목록의 `likedByMe`, 인기 스팟 Top 3, 모바일 화면(#28, #29), 즐겨찾기.
- 지킬 규칙: `backend/CLAUDE.md`를 읽었다.
- 스키마는 새 Flyway 파일로만 바꾼다.
- 응답 JSON은 모바일과의 계약이라 `SpotControllerContractTest`를 함께 고친다.

## 작업 메모
- 로컬 브랜치는 worktree가 만든 `claude/issue-27-spot-likes-4f3e5f`다.
- 원격 브랜치는 규칙대로 `issue/27-spot-likes`다.
- push 명령: `git push -u origin HEAD:issue/27-spot-likes`
- 좋아요 넣기는 `INSERT ... ON CONFLICT DO NOTHING`이다. 동시에 두 번 눌러도 오류 없이 행이 하나다.
- 상세 조회(`GET /spots/{id}`)가 로그인 사용자 id를 받도록 바뀌었다. `likedByMe`를 계산하려면 필요하다.
- 업로드 확인(`confirm-upload`) 응답도 `SpotDetailResponse`라 `likeCount`, `likedByMe`가 함께 나온다.
- `ApplicationWiringTest`에 `SpotLikeRepository` 목을 더했다. JPA 없이 뜨는 테스트라 필요하다.

## 결정

### 2026-12-15 좋아요는 별도 테이블 spot_likes 로만 센다 (황민우)

**고민한 선택지**
- A. `spots` 에 `like_count` 컬럼만 둔다.
- B. 별도 테이블 `spot_likes(user_id, spot_id, created_at)` 만 둔다.
- C. B 의 테이블과 `spots.like_count` 컬럼을 둘 다 둔다.

**생각의 흐름**
1. 누가 눌렀는지 알아야 중복을 막을 수 있다.
   계정당 하나만 세려면 누른 사람 id 가 있어야 한다.
2. 누른 사람에게는 빈 하트가 아니라 꽉 찬 하트를 보여 줘야 한다.
   그러려면 내가 눌렀는지 알아야 한다.
3. 그래서 누가 어느 스팟을 눌렀는지 남기는 테이블이 필요하다.
4. `spots` 에 좋아요 수 컬럼도 둘지 고민했다.
   규모가 작으면 없어도 된다고 보았다.

**고른 것**
- B. `spot_likes` 테이블만 둔다. `spots.like_count` 컬럼은 지금 넣지 않는다.

**이유**
- 중복 방지: PK `(user_id, spot_id)` 로 한 사람이 한 스팟에 한 번만 누를 수 있다.
- 꽉 찬 하트: `user_id` 로 내가 눌렀는지(`likedByMe`) 알 수 있다.
- 지금 규모에서는 좋아요 수 컬럼이 없어도 된다.

**버린 것과 이유**
- A: 누가 눌렀는지 몰라서 중복을 막을 수 없고, 꽉 찬 하트도 보여 줄 수 없다.
- C: 규모가 작아서 지금은 필요 없다.

**되돌리는 비용 (나중에 C 로 바꿀 때)**
- 작다.
- 새 Flyway 파일로 `spots.like_count` 컬럼을 더하고, 기존 값은 `spot_likes` 를 세서 채운다.
- 누르기와 취소 때 컬럼도 함께 바꾸게 서비스를 고친다.
- 응답 JSON(`likeCount`)은 그대로라 모바일은 고치지 않아도 된다.

## 종료 (2026-12-15)
- PR: #34 (개발자 확인 필요, `needs-human-review`)
- 바꾼 것:
  - 스팟에 좋아요를 누르고 취소할 수 있다. 경로는 `POST`/`DELETE /spots/{id}/likes`다.
  - 같은 스팟을 두 번 눌러도 좋아요는 하나다.
  - 스팟 상세에 `likeCount`, `likedByMe`가 나온다.
  - 스팟 목록에 `likeCount`가 나온다. 좋아요가 없으면 0이다.
  - `./gradlew test`가 통과한다.
- 결정:
  - 좋아요는 별도 테이블 `spot_likes`로만 센다. 이유는 위 "결정" 절에 있다.
- 다음에 확인할 것:
  - [ ] Docker를 켜고 V2 마이그레이션이 로컬 DB에 적용되는지 본다.
  - [ ] `ddl-auto=validate`로 서버가 뜨는지 본다.
  - [ ] 같은 사용자가 두 번 눌러도 `spot_likes` 행이 하나인지 본다.
  - [ ] PR #34 리뷰와 병합을 기다린다.
  - [ ] 병합 뒤 #28, #29 세션이 dev를 받고 draft를 푼다.
  - [ ] 보드에서 #27을 In review로 옮긴다. 지금은 권한 대기다.
- 새 이슈 후보:
  - 보드 쓰기 권한: `hmu0428` 계정은 Project #3 상태를 바꿀 수 없다. 곽인성 님께 요청 중이다.
