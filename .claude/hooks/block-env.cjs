// PreToolUse 훅: .env 계열 파일 접근을 차단합니다. (.env.example 은 허용)
//
// 검사 대상: Read/Edit/Write/NotebookEdit 의 파일 경로, Glob 의 pattern/path,
//           Grep 의 path/glob, Bash/PowerShell 의 command 문자열.
// 차단 방식: stderr 에 사유를 출력하고 exit code 2 로 종료하면 도구 호출이 취소됩니다.
//
// 한계: 문자열에 ".env" 토큰이 드러나는 경우만 잡습니다. 셸 변수/따옴표 쪼개기(.e""nv),
//       와일드카드(.en*)로 우회하는 명령이나 Grep 을 디렉터리 전체에 돌리는 경우는 못 막습니다.

const fs = require('fs');

let input;
try {
  input = JSON.parse(fs.readFileSync(0, 'utf8'));
} catch {
  process.exit(0); // 입력을 해석할 수 없으면 통과 (훅 오류로 작업이 막히지 않도록)
}

const toolInput = input.tool_input || {};
const toolName = input.tool_name || '';

const candidates = [
  toolInput.file_path,
  toolInput.notebook_path,
  toolInput.path,
  toolInput.glob,
  toolInput.command,
];
// Glob 의 pattern 은 경로 패턴이지만, Grep 의 pattern 은 검색할 "내용"이라 제외합니다.
if (toolName === 'Glob') candidates.push(toolInput.pattern);

// ".env", ".env.local", ".env*" 등. 앞은 경로 구분자/공백/따옴표/연산자, 뒤는 이름이 이어지지 않는 경계.
const ENV_TOKEN = /(?:^|[\\/\s"'`=:;|&(<>*])(\.env(?:\.[\w-]+)*)(?![\w-])/gi;

function findBlockedToken(text) {
  for (const match of text.matchAll(ENV_TOKEN)) {
    const token = match[1].toLowerCase();
    if (token.endsWith('.example')) continue; // .env.example 은 허용
    return match[1];
  }
  return null;
}

for (const value of candidates) {
  if (typeof value !== 'string') continue;
  const hit = findBlockedToken(value);
  if (hit) {
    process.stderr.write(
      `.env 파일(${hit}) 접근은 차단되어 있습니다. 실제 값이 필요하면 사용자가 직접 확인하세요. ` +
        `(.env.example 은 허용, 설정: .claude/hooks/block-env.cjs)\n`,
    );
    process.exit(2);
  }
}

process.exit(0);
