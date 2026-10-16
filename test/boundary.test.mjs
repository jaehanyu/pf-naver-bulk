// 정합성 점검 1: core 는 ui 를 import 하지 않는다. 숫자 한도는 limits.js 밖에서 선언하지 않는다.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));

async function walk(dir) {
  const out = [];
  for (const e of await readdir(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) out.push(...await walk(p));
    else if (/\.(m?js)$/.test(e.name)) out.push(p);
  }
  return out;
}

test('core 는 ui 를 import 하지 않는다', async () => {
  for (const f of await walk(join(ROOT, 'src', 'core'))) {
    const src = await readFile(f, 'utf8');
    for (const m of src.matchAll(/from\s+['"]([^'"]+)['"]/g)) {
      assert.ok(!/\/ui\//.test(m[1]) && !/^\.\.\/\.\.\/ui/.test(m[1]), `${f} 가 ui 를 import: ${m[1]}`);
    }
    assert.ok(!/\bdocument\b|\bwindow\b|\blocalStorage\b/.test(src.replace(/\/\/.*$/gm, '')), `${f} 가 DOM/브라우저 전역을 사용`);
  }
});

test('한도 숫자는 limits.js 에만 있다', async () => {
  const banned = [/\b10000\b/, /\b100000\b/, /\b1000\b/, /\b45\b/, /\b25\b/, /\b70\b/];
  for (const f of await walk(join(ROOT, 'src'))) {
    if (/limits\.js$|\.generated\.js$/.test(f)) continue;
    const src = (await readFile(f, 'utf8')).replace(/\/\/.*$/gm, '');
    for (const re of banned) assert.ok(!re.test(src), `${f} 에 한도 숫자 ${re} 가 직접 쓰임`);
  }
});
