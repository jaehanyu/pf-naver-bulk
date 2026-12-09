// 정합성 점검 2: 스키마가 실물(템플릿 파일, gist 스냅샷)과 같은가.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { MASTERS, MASTER_SPEC, SUPPORTED_MASTERS } from '../src/core/schema/master/index.js';
import { BULK_TEMPLATES, BULK_TEMPLATE_IDS } from '../src/core/schema/bulk/index.js';

const ROOT = new URL('..', import.meta.url);

test('마스터: keys 수 = gist 열 수', () => {
  for (const key of SUPPORTED_MASTERS) {
    assert.equal(MASTERS[key].keys.length, MASTER_SPEC[key].fields.length, key);
    assert.equal(new Set(MASTERS[key].keys).size, MASTERS[key].keys.length, `${key} keys 중복`);
  }
});

test('마스터: 1차 범위 열 수가 샘플 실물과 일치', () => {
  assert.equal(MASTERS.Campaign.columnCount, 12);
  assert.equal(MASTERS.Adgroup.columnCount, 19);
  assert.equal(MASTERS.Ad.columnCount, 11);
  assert.equal(MASTERS.ShoppingProduct.columnCount, 29);
});

test('대량관리: 8종 등록, 안내문 6행, 데이터는 7행부터', () => {
  assert.deepEqual(BULK_TEMPLATE_IDS, ['pl.ad.create', 'pl.ad.onoff', 'pl.keyword.create', 'pl.keyword.bid', 'pl.keyword.onoff', 'ss.adgroupExt.create', 'ss.adExt.create', 'ss.ext.delete']);
  for (const t of Object.values(BULK_TEMPLATES)) {
    assert.equal(t.guideLines.length, 6, t.id);
    assert.ok(t.guideLines[4].includes('7행부터'), `${t.id} 5행 안내문`);
    assert.ok(t.columns.every((c) => c.key), t.id);
  }
});

test('대량관리: 안내문 원문이 템플릿 파일과 바이트 단위로 같다 (파일 있을 때만)', async () => {
  const dec = new TextDecoder('euc-kr');
  const dirs = { powerlink: 'templates/NAVER SA_BULK_SA/', shopping: 'templates/NAVER SA_BULK_SSA/' };
  for (const t of Object.values(BULK_TEMPLATES)) {
    const url = new URL(dirs[t.product] + t.fileBase + '.csv', ROOT);
    if (!existsSync(url)) { console.log(`  (건너뜀: ${t.fileBase}.csv 없음)`); continue; }
    const text = dec.decode(await readFile(url));
    assert.deepEqual(text.split('\r\n').slice(0, 6), [...t.guideLines], t.id);
  }
});
