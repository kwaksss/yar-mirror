---
name: session-start
description: 관제 세션(plan) 또는 개발 세션(dev)을 시작한다. 맡은 이슈와 범위, 지켜야 할 규칙을 확인하고 핸드오프 문서에 적는다. "/session-start plan <주제>", "/session-start dev #12", "세션 시작" 요청에 쓴다.
---

# session-start

인자: `plan <주제-slug>` 또는 `dev <이슈번호>`.
인자가 없으면 어느 세션인지 개발자에게 묻는다.
전체 흐름은 `docs/WORKFLOW.md` 에 있다.

## 공통

1. `git status --short --branch` 와 현재 경로를 확인한다.
2. `bash .claude/scripts/board.sh list` 로 보드를 본다.
   - 실패하면 멈춘다. `docs/WORKFLOW.md` 준비 절차를 안내한다.

## plan: 관제 세션

관제 세션은 코드를 고치지 않는다.
요구사항을 정리하고, 이슈로 쪼개고, 개발 세션 결과를 모은다.

1. `docs/handoff/plan-<주제>.md` 를 읽는다. 없으면 아래 양식으로 만든다.
2. 이 계획에 걸린 이슈의 `docs/handoff/issue-<번호>.md` 를 모두 읽는다.
3. 개발자에게 아래를 보고한다.
   - 지금 Phase 와 다음 인계 지점
   - 상태별 이슈: In review(병합 대기), In progress, Ready
   - 개발 세션이 남긴 "새 이슈 후보"와 충돌·막힘
   - 지금 개발자가 할 일 (병합 확인, 결정 필요 항목)

관제 세션이 하는 일:
- 요구사항을 이슈로 쪼갠다. 이슈 하나는 세션 하나로 끝나는 크기다.
- 같은 기능이라도 실행 환경(backend/mobile)이나 배포 시점이 다르면 이슈를 나눈다.
- 큰 작업은 Phase 로 나누고, Phase 마다 인계 지점을 정한다.
- 이슈는 개발자 승인 후 `gh issue create` 로 만들고 `board.sh add <번호>` 로 Backlog 에 넣는다.
- 우선순위를 정해 `board.sh move <번호> Ready` 로 옮긴다. 순서는 개발자 승인을 받는다.
- 시스템 구조에 영향이 있는 이슈에는 `needs-human-review` 라벨을 붙인다.
  - 예: DB 스키마, API 계약, 인증, `deploy/`, CI, 의존성 추가

이슈 본문 양식:

```markdown
## 목표
<한두 문장>

## 범위
- <할 일>

## 범위 밖
- <하지 않을 일>

## 완료 조건
- [ ] <확인 방법>

## ADR
<필요 | 불필요>. <이유 한 줄>

계획: docs/handoff/plan-<주제>.md
```

ADR 칸은 `.claude/rules/adr.md`의 "언제 쓰는가" 기준으로 채운다.
`needs-human-review` 라벨을 붙인 이슈는 `필요`다.

plan 핸드오프 양식:

```markdown
# <주제>
<요구사항 한 문단>

## 0. 현재 위치 (YYYY-MM-DD 기준)
- Phase: <번호와 이름>
- 다음 인계 지점: <무엇이 끝나면 새 관제 세션으로 넘기는지>

## Phase
1. <Phase 이름>: #<이슈>, #<이슈>

## 결정
- YYYY-MM-DD <결정과 이유>

## 확인 필요
- <개발자가 확인할 항목>
```

## dev: 개발 세션

개발 세션은 이슈 하나만 맡는다.
이슈 범위를 벗어나는 작업은 하지 않는다.

1. `gh issue view <번호>` 로 이슈를 읽는다.
2. 보드 상태가 Ready 인지 확인한다. 아니면 개발자에게 묻는다.
3. 작업 위치를 확인한다.
   - 다른 세션과 겹치지 않게 worktree 에서 작업한다. 지금 경로가 메인 체크아웃(`D:\yar-mirror`)이면 개발자에게 알린다.
   - 브랜치는 `issue/<번호>-<짧은-slug>` 다. 없으면 `git fetch origin && git switch -c issue/<번호>-<slug> origin/dev` 로 만든다.
4. `bash .claude/scripts/board.sh move <번호> "In progress"` 로 옮긴다.
5. 이슈가 닿는 쪽의 규칙을 읽는다: `backend/CLAUDE.md`, `mobile/CLAUDE.md`, `docs/CLAUDE.md`.
6. `docs/handoff/issue-<번호>.md` 를 만든다. 이미 있으면 읽고 이어서 쓴다.
7. 이슈의 "ADR" 칸을 본다.
   - `필요`면 범위에 ADR 작성을 넣는다. 구현 전에 `adr` 스킬로 `제안` 상태 ADR 을 쓴다.
   - 칸이 없는 이슈인데 `needs-human-review` 라벨이 있으면 `필요`로 본다.
8. 개발자에게 범위, 범위 밖, 완료 조건, ADR 필요 여부를 3~5줄로 보고하고 작업을 시작한다.

issue 핸드오프 양식:

```markdown
# #<번호> <이슈 제목>
브랜치: issue/<번호>-<slug> · 계획: plan-<주제>.md

## 시작 (YYYY-MM-DD)
- 범위: <이번 세션이 할 일>
- 범위 밖: <하지 않을 일>
- 지킬 규칙: <읽은 CLAUDE.md 와 핵심 한두 개>
- ADR: <docs/adr/<주제>.md | 불필요>

## 종료
(session-end 가 채운다)
```

작업 중 규칙:
- 범위 밖 문제를 찾으면 고치지 않는다. 핸드오프 "새 이슈 후보"에 적는다.
- 범위가 너무 크다고 판단되면 멈추고 개발자에게 이슈 분할을 제안한다.
