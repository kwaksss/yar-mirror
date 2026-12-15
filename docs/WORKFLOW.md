# 세션 워크플로

이슈 하나에 세션 하나를 연다.
관제 세션(plan)과 개발 세션(dev)으로 역할을 나눈다.
진행 상황은 GitHub 프로젝트 보드와 `docs/handoff/` 에 남긴다.

## 1. 보드 단계

| 단계 | 들어가는 시점 | 옮기는 주체 |
|---|---|---|
| Backlog | 이슈를 만들 때 | 관제 세션 |
| Ready | 우선순위를 정했을 때 | 관제 세션 |
| In progress | 개발 세션이 이슈를 맡을 때 | `/session-start dev` |
| In review | PR 이 열렸을 때 | `/session-end` |
| Done | PR 이 dev 에 병합될 때 | `close-linked-issues` 워크플로 + 보드 자동화 |

## 2. 세션 역할

관제 세션:
- 요구사항을 정리하고 이슈로 쪼갠다.
- 코드를 고치지 않는다.
- 개발 세션의 핸드오프를 모아 개발자에게 보고한다.
- 모델: Opus 5.5 이상, 높은 effort (`/model`, `/effort high`).

개발 세션:
- 이슈 하나만 맡는다. 범위 밖 작업은 "새 이슈 후보"로 남긴다.
- `issue/<번호>-<slug>` 브랜치에서 작업하고 `dev` 로 PR 을 올린다.
- 동시에 여러 개를 열 때는 worktree 를 쓴다. 예: `claude -w issue-12`
- 모델: Opus 5.5 이하, 낮은 effort.

병합:
- 일반 이슈: CI 통과 후 자동 병합된다.
- `needs-human-review` 라벨 또는 구조 변경: 개발자가 확인하고 병합한다.
- 배포는 지금처럼 `dev → main` PR 로 한다.

## 3. 세션 시작과 종료

1. 관제 세션을 연다: `/session-start plan <주제>`
2. 관제 세션에서 이슈를 만들고 Ready 로 옮긴다.
3. 개발 세션을 연다: `/session-start dev <이슈번호>`
4. 개발 세션을 끝낸다: `/session-end`
5. 관제 세션에서 `/session-start plan <주제>` 로 결과를 모아 본다.
6. 관제 세션을 끝낸다: `/session-end`

## 4. 핸드오프

- 위치: `docs/handoff/`. 저장소에 커밋한다. 다른 기기에서도 같은 내용으로 이어 간다.
- `plan-<주제>.md`: 요구사항, Phase, 결정, 다음 인계 지점
- `issue-<번호>.md`: 시작 때 범위, 종료 때 바꾼 것·결정·다음 확인·새 이슈 후보
- 양식은 `.claude/skills/session-start/SKILL.md` 와 `session-end/SKILL.md` 에 있다.

## 5. ADR

설계 결정은 `docs/adr/<주제>.md` 에 남긴다. 규칙은 `.claude/rules/adr.md` 다.

1. 관제 세션이 이슈 본문의 "ADR" 칸을 `필요` 또는 `불필요` 로 정한다.
   - `needs-human-review` 이슈와 대안을 2개 이상 비교할 이슈는 `필요` 다.
2. 개발 세션은 구현 전에 `adr` 스킬로 `제안` 상태 ADR 을 쓴다.
3. `/session-end` 는 `필요` 이슈에 ADR 이 없으면 PR 전에 멈춘다.
4. PR 을 올릴 때 ADR 상태를 `채택` 으로 바꾸고 기능 변경과 같은 PR 에 넣는다.
5. `adr-check.cjs` hook 이 ADR 을 쓸 때마다 양식을 검사한다.

## 6. 준비 (한 번만)

1. gh 토큰에 project 스코프를 더한다: `! gh auth refresh -s project`
2. GitHub 에서 사용자 프로젝트를 만든다.
   - 템플릿: Kanban (Backlog, Ready, In progress, In review, Done 이 이미 있다)
   - 이름: `yar-mirror`
3. 프로젝트 설정 > Workflows 에서 "Item closed → Done" 이 켜져 있는지 확인한다.
4. 프로젝트를 저장소 `kwaksss/yar-mirror` 에 연결한다.
5. 저장소에 `needs-human-review` 라벨을 만든다: `gh label create needs-human-review -c B60205`
6. 자동 병합을 켠다.
   - 저장소 Settings > General > "Allow auto-merge" 를 켠다.
   - `dev` 브랜치 보호 규칙에서 CI 의 `backend`, `mobile` 검사를 필수로 둔다. 필수 검사가 없으면 `--auto` 가 CI 를 기다리지 않는다.
7. 확인한다: `bash .claude/scripts/board.sh list`
