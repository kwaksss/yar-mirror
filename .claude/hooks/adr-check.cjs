// PostToolUse 훅: docs/adr/*.md 를 쓰거나 고친 뒤 양식을 검사합니다.
//
// 검사: 머리말 상태, 필수 제목, 대안 1개 이상, 대안마다 장점/단점/선택하지 않은 이유, 남은 {{ }} 자리표시.
// 결과: 문제가 있으면 stderr 에 목록을 쓰고 exit 2 로 Claude 에 알립니다. 파일은 이미 저장된 상태입니다.
// 제외: docs/adr/TEMPLATE.md
//
// 단독 검사: node .claude/hooks/adr-check.cjs --file docs/adr/<주제>.md

const fs = require('fs');
const path = require('path');

const REQUIRED = ['## 배경', '## 결정', '## 이유', '## 대안', '## 결과', '### 기대 효과', '### 감수할 점', '### 재검토 조건'];
const PER_ALTERNATIVE = ['#### 장점', '#### 단점', '#### 선택하지 않은 이유'];
const STATUS = /^- 상태: (제안|채택|대체됨\(→ .+\))\s*$/m;

function check(text) {
  const problems = [];
  const lines = text.split(/\r?\n/);
  const headings = lines.filter((l) => l.startsWith('#')).map((l) => l.trimEnd());

  if (!/^# \S/.test(lines[0] || '')) problems.push('첫 줄이 "# 제목" 이 아닙니다.');
  if (!STATUS.test(text)) problems.push('머리말 "- 상태: 제안 | 채택 | 대체됨(→ 파일명)" 이 없습니다.');
  for (const h of REQUIRED) {
    if (!headings.includes(h)) problems.push(`"${h}" 제목이 없습니다.`);
  }

  // 대안 블록: "### 대안" 부터 다음 "##"/"###" 제목 전까지
  const starts = lines.map((l, i) => (l.startsWith('### 대안') ? i : -1)).filter((i) => i >= 0);
  if (starts.length === 0) problems.push('"### 대안 N: 이름" 이 하나도 없습니다. "지금 구조 유지"도 대안입니다.');
  for (const s of starts) {
    let e = s + 1;
    while (e < lines.length && !/^#{2,3} /.test(lines[e])) e++;
    const block = lines.slice(s, e).map((l) => l.trimEnd());
    for (const h of PER_ALTERNATIVE) {
      if (!block.includes(h)) problems.push(`"${lines[s].trim()}" 에 "${h}" 가 없습니다.`);
    }
  }

  if (text.includes('{{')) problems.push('채우지 않은 {{ }} 자리표시가 남아 있습니다.');
  return problems;
}

function isAdr(filePath) {
  const p = filePath.replace(/\\/g, '/');
  return /(^|\/)docs\/adr\/[^/]+\.md$/.test(p) && path.basename(p) !== 'TEMPLATE.md';
}

function run(filePath) {
  if (!filePath || !isAdr(filePath) || !fs.existsSync(filePath)) return 0;
  const problems = check(fs.readFileSync(filePath, 'utf8'));
  if (problems.length === 0) return 0;
  process.stderr.write(
    `ADR 양식 검사(${filePath}):\n` + problems.map((p) => `- ${p}`).join('\n') + '\n규칙: .claude/rules/adr.md, 양식: docs/adr/TEMPLATE.md\n',
  );
  return 2;
}

if (require.main === module) {
  const i = process.argv.indexOf('--file');
  if (i > 0) process.exit(run(process.argv[i + 1]));

  let input;
  try {
    input = JSON.parse(fs.readFileSync(0, 'utf8'));
  } catch {
    process.exit(0); // 입력을 해석할 수 없으면 통과 (훅 오류로 작업이 막히지 않도록)
  }
  process.exit(run((input.tool_input || {}).file_path));
}

module.exports = { check, isAdr };
