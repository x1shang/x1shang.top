// node --test tools/test-assertions.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

function build(t, entries) {
  const root = mkdtempSync(join(tmpdir(), 'x1shang-assertions-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const dir = join(root, 'content', 'assertions');
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(root, 'tips.json'), '[]');
  writeFileSync(join(root, 'index.html'), '<body><main id="main" tabindex="-1"></main></body>');
  for (const [id, fields] of Object.entries(entries)) {
    writeFileSync(join(dir, `${id}.md`), `---\ntitle: ${id}\ndate: 2026-12-13\n${fields}\n---\nBody`);
  }
  const script = fileURLToPath(new URL('build-content.mjs', import.meta.url));
  const result = spawnSync(process.execPath, [script, '--root', root, '--quiet'], { encoding: 'utf8' });
  return { ...result, page: id => readFileSync(join(root, 'assertions', id, 'index.html'), 'utf8') };
}

test('断言默认状态、六种状态、连续修订与静态链接', t => {
  const { status, stderr, page } = build(t, {
    first: 'number: 16\nstatus: REVISED\nsupersededBy: second\ntime: 13:21',
    second: 'number: 17\nstatus: REVISED\nsupersededBy: last',
    last: 'number: 18\nstatus:',
    empty: 'titleColor: red',
    hold: 'status: ONHOLD', expired: 'status: EXPIRED', failed: 'status: FAILED', pending: 'status: PENDING',
  });
  assert.equal(status, 0, stderr);
  for (const [id, value] of Object.entries({ first: 'REVISED', last: 'PASS', empty: 'PASS', hold: 'ONHOLD', expired: 'EXPIRED', failed: 'FAILED', pending: 'PENDING' })) {
    assert.ok(page(id).includes(`data-status="${value}">${value}</span>`));
  }
  assert.match(page('first'), /2026\.12\.13 13:21/);
  assert.ok(page('first').includes('href="../../assertions/second/">↳ Superseded by #017'));
  assert.ok(page('second').includes('href="../../assertions/last/">↳ Superseded by #018'));
  assert.doesNotMatch(page('last'), /Superseded by/);
  assert.match(page('empty'), /<h1 class="assertion-red">empty/);
});

test('构建拒绝无效状态、重复编号、缺失新版与循环修订', t => {
  for (const [entries, message] of [
    [{ a: 'status: UNKNOWN' }, /断言状态无效/],
    [{ a: 'number: 1', b: 'number: 1' }, /编号无效或重复/],
    [{ a: 'status: REVISED' }, /需要填写 supersededBy/],
    [{ a: 'status: REVISED\nsupersededBy: b' }, /不存在的新版/],
    [{ a: 'status: REVISED\nsupersededBy: b', b: 'status: REVISED\nsupersededBy: a' }, /形成循环/],
  ]) {
    const { status, stderr } = build(t, entries);
    assert.notEqual(status, 0);
    assert.match(stderr, message);
  }
});
