# docs 안내

## 문서 목록
- `PRD.md`: 제품 요구사항
- `PLAN.md`: 전체 개발 계획
- `DEPLOY.md`: 배포 절차와 진행 상황. 0장이 현재 위치다.
- `CLOUDFLARE.md`: Cloudflare 설정 기록
- `WORKFLOW.md`: 관제·개발 세션과 프로젝트 보드 운영 방식
- `handoff/`: 세션 핸드오프 문서. `plan-<주제>.md`, `issue-<번호>.md`
- `adr/`: 설계 결정 기록(ADR). 양식은 `adr/TEMPLATE.md`, 규칙은 `.claude/rules/adr.md`
- `decisions/`: 기능을 마친 뒤 결정 과정을 블로그 형식으로 정리한 문서. `decision-doc` skill로 쓴다
- `troubleshooting/`: 배포·운영 중 겪은 문제와 해결 기록. 목록은 `troubleshooting/README.md`
- `DEPLOY-DECISION.md`: 이전 결정 기록(EC2 + S3안). 지금은 쓰지 않는다.
- `todo-0922.md`, `work-log-0921.md`: 과거 작업 메모

## 작업 재개
- "어디서부터 시작?" 질문을 받으면 `DEPLOY.md` 0장을 먼저 읽는다.
- 답할 때 "다음에 여기서 시작"의 첫 항목과 "확인 필요" 항목을 같이 알린다.

## 작업 종료
- "오늘은 여기까지" 요청을 받으면 `DEPLOY.md` 0장을 갱신한다.
- 갱신 규칙은 `.claude/rules/docs-procedure.md`를 따른다.
