// 실행: node --test .claude/hooks/doc-line-ref-check.test.cjs
const test = require('node:test');
const assert = require('node:assert');
const { findRefs, isDoc } = require('./doc-line-ref-check.cjs');

test('코드 줄 번호를 찾는다', () => {
  assert.deepStrictEqual(findRefs('SpotService.java:12, App.tsx:3-5, `:738`'), ['SpotService.java:12', 'App.tsx:3-5', '`:738`']);
});

test('포트, 시각, 메서드 이름은 줄 번호로 보지 않는다', () => {
  assert.deepStrictEqual(findRefs('localhost:5433, 14:30, `SpotService.createSpot`, postgis:16-3.4'), []);
});

test('docs 아래 md 만 검사한다', () => {
  assert.ok(isDoc('D:\\yar-mirror\\docs\\adr\\a.md'));
  assert.ok(isDoc('docs/PRD.md'));
  assert.ok(!isDoc('README.md'));
  assert.ok(!isDoc('docs/a.sql'));
});
