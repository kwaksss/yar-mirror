---
paths:
  - "**/*.md"
---
# 문서 문체

ASD-STE100(Simplified Technical English) 문체에 80% 정도 맞춰 한국어로 쓴다.

- 한 문장에 한 가지 생각만 쓴다.
- 한 문장은 40자 안쪽으로 쓴다.
- 꾸밈말, 감탄, 빈 인사말과 맺음말은 뺀다.
- 같은 대상은 끝까지 같은 단어로 부른다.
- 숫자, 날짜, 조건, 예외는 빠짐없이 그대로 둔다.
- 해야 할 일은 동사로 분명하게 쓴다.
- 읽기 어색할 만큼 딱딱하면 조금 풀어 쓴다.

## 코드 위치

- 줄 번호를 쓰지 않는다. 코드를 고치면 줄이 밀려 금방 틀린다.
- 위치는 파일 경로와 이름으로 쓴다. 예: `SpotService.createSpot`, `mobile/src/api/client.ts`
- 클래스, 메서드, URL, 테이블 이름은 원문 그대로 쓴다.
- `.claude/hooks/doc-line-ref-check.cjs`가 `docs/**/*.md`에서 검사한다.

## 윤문

대상은 이슈 본문과 PR 본문이다. 절차는 `commit-to-pr` skill의 "윤문"을 따른다.
`humanize-korean` 플러그인이 없으면 건너뛰고 보고에 적는다.

## 검증

- 기존 문장을 고친 뒤 숫자, 날짜, 조건이 빠지지 않았는지 원문과 비교한다.
- 문체만 바꾸고 내용은 바꾸지 않는다.

## 적용하지 않는 곳

- 코드 블록, 명령어, 설정값, 인용한 오류 메시지
- 제품 배경처럼 맥락 설명이 중요한 문단 (예: `docs/PRD.md`)
- 코드 주석 (`backend/CLAUDE.md`의 주석 규칙을 따른다)
- `docs/adr/`, `docs/decisions/`의 한 문장 40자 제한 (`.claude/rules/adr.md`의 문체 절, `decision-doc` skill을 따른다)
