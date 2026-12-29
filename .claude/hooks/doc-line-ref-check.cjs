// PostToolUse 훅(Write|Edit): docs/**/*.md 에 코드 줄 번호를 썼는지 검사합니다.
//
// 코드를 고치면 줄이 밀려 문서의 줄 번호가 금방 틀립니다. (.claude/rules/writing-style.md "코드 위치")
// 이번에 쓴 내용만 봅니다. 기존 문서를 한꺼번에 고치게 만들지 않습니다.
// 파일은 이미 저장된 뒤입니다. stderr 와 exit code 2 로 Claude 에게 수정을 요청합니다.

const fs = require('fs');

const DOC_MD = /(^|\/)docs\/.*\.md$/i;
const PATTERNS = [
  // SpotService.java:12, App.tsx:3-5
  /[\w.-]+\.(?:java|gradle|sql|tsx?|jsx?|cjs|mjs|json|ya?ml|sh|css|html|properties):\d+(?:-\d+)?/g,
  // `:738`, `:12-20`
  /`:\d+(?:-\d+)?`/g,
];

function findRefs(text) {
  return [...new Set(PATTERNS.flatMap((p) => text.match(p) || []))];
}

function isDoc(filePath) {
  return DOC_MD.test(filePath.replace(/\\/g, '/'));
}

if (require.main === module) {
  let input;
  try {
    input = JSON.parse(fs.readFileSync(0, 'utf8'));
  } catch {
    process.exit(0); // 입력을 해석할 수 없으면 통과 (훅 오류로 작업이 막히지 않도록)
  }
  const toolInput = input.tool_input || {};
  if (!isDoc(toolInput.file_path || '')) process.exit(0);

  const refs = findRefs(toolInput.content || toolInput.new_string || '');
  if (refs.length === 0) process.exit(0);
  process.stderr.write(
    `줄 번호 검사(${toolInput.file_path}): ${refs.slice(0, 5).join(', ')}\n` +
      '줄 번호를 지우고 파일 경로와 클래스, 메서드, 함수 이름으로 바꿉니다.\n규칙: .claude/rules/writing-style.md\n',
  );
  process.exit(2);
}

module.exports = { findRefs, isDoc };
