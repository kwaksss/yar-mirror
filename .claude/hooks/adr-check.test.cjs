// 실행: node --test .claude/hooks/adr-check.test.cjs
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const { check, isAdr } = require('./adr-check.cjs');

const template = fs.readFileSync(path.join(__dirname, '../../docs/adr/TEMPLATE.md'), 'utf8');
const filled = template.replace(/\{\{[^}]*\}\}/g, '값');

test('양식을 모두 채운 ADR은 문제가 없다', () => {
  assert.deepStrictEqual(check(filled), []);
});

test('자리표시가 남으면 알린다', () => {
  assert.ok(check(template).some((p) => p.includes('자리표시')));
});

test('대안이 없으면 알린다', () => {
  const noAlternative = filled.replace(/### 대안 1[\s\S]*?(?=## 결과)/, '');
  assert.ok(check(noAlternative).some((p) => p.includes('대안 N')));
});

test('대안에 선택하지 않은 이유가 없으면 알린다', () => {
  const noReason = filled.replace('#### 선택하지 않은 이유', '');
  assert.ok(check(noReason).some((p) => p.includes('선택하지 않은 이유')));
});

test('상태 값이 정해진 셋이 아니면 알린다', () => {
  assert.ok(check(filled.replace('- 상태: 제안', '- 상태: 진행중')).some((p) => p.includes('상태')));
});

test('docs/adr 아래 md만 검사하고 TEMPLATE은 뺀다', () => {
  assert.strictEqual(isAdr('D:\\yar-mirror\\docs\\adr\\spot-upload.md'), true);
  assert.strictEqual(isAdr('docs/adr/TEMPLATE.md'), false);
  assert.strictEqual(isAdr('docs/handoff/issue-1.md'), false);
});
