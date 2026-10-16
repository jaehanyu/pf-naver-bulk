// 읽기 층: 샘플 4종(docs/sample, 커밋 제외)을 끝까지 읽고 연결까지 되는가. 샘플 없으면 합성 데이터로.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { decodeBytes } from '../src/core/io/decode.js';
import { parseDelimited, parsePaste } from '../src/core/io/parse.js';
import { detectMasterType, rowsToRecords, readMasterFile } from '../src/core/io/master.js';
import { createSnapshot, adView, adgroupView, listAds, listShoppingAds, serializeSnapshot, deserializeSnapshot } from '../src/core/model/snapshot.js';

const SAMPLE_DIR = new URL('../docs/sample/', import.meta.url);

test('해독: UTF-8, BOM, CP949 를 구분한다', () => {
  const utf8 = new TextEncoder().encode('광고그룹\t소재');
  assert.equal(decodeBytes(utf8).encoding, 'utf-8');
  assert.equal(decodeBytes(new Uint8Array([0xef, 0xbb, 0xbf, ...utf8])).text, '광고그룹\t소재');
  const cp949 = new Uint8Array([0xb1, 0xa4, 0xb0, 0xed, 0x8c, 0x63]); // "광고똠" (똠 은 확장 영역)
  const d = decodeBytes(cp949);
  assert.equal(d.encoding, 'cp949');
  assert.equal(d.text, '광고똠');
});

test('나누기: CSV 따옴표·쉼표·CRLF, TSV 빈 칸', () => {
  assert.deepEqual(parseDelimited('a,"b,c","d""e"\r\n1,,3\r\n', ','), [['a', 'b,c', 'd"e'], ['1', '', '3']]);
  assert.deepEqual(parseDelimited('x\ty\t\r\n', '\t'), [['x', 'y', '']]);
  assert.deepEqual(parsePaste('제목\t값\n\n가\t1\n'), [['제목', '값'], ['가', '1']]);
});

test('종류 판별: 열 수 + ID 접두어', () => {
  const ad = [['1', 'grp-a001-01-1', 'nad-a001-01-1', '20', '제목', '설명', 'http://a', 'http://m', '0', '2024-01-01T00:00:00Z', '']];
  assert.equal(detectMasterType(ad).type, 'Ad');
  const bad = [ad[0].slice(0, 10)];
  assert.equal(detectMasterType(bad).type, null);
  const recs = rowsToRecords(ad, 'Ad');
  assert.equal(recs[0].subject, '제목');
  assert.equal(recs[0].delTm, '');
  assert.throws(() => rowsToRecords([ad[0].concat(['extra'])], 'Ad'), /열 수/);
});

test('null 문자열은 빈 값으로', () => {
  const row = [['1', 'cmp-a001-01-1', '캠페인', '1', '1', '0', '', '', '2024-01-01T00:00:00Z', '', '0', 'null']];
  assert.equal(rowsToRecords(row, 'Campaign')[0].sharedBudgetId, '');
});

test('샘플 4종 읽기 → 스냅샷 연결 (docs/sample 있을 때만)', async () => {
  if (!existsSync(SAMPLE_DIR)) { console.log('  (건너뜀: docs/sample 없음)'); return; }
  const names = (await readdir(SAMPLE_DIR)).filter((n) => n.endsWith('.tsv'));
  const files = [];
  for (const n of names) files.push(readMasterFile(await readFile(new URL(n, SAMPLE_DIR)), { fileName: n }));
  const types = files.map((f) => f.type).sort();
  assert.deepEqual(types, ['Ad', 'Adgroup', 'Campaign', 'ShoppingProduct']);
  assert.ok(files.every((f) => f.encoding === 'utf-8'));
  const s = createSnapshot({ files });
  assert.equal(s.customerIds.length, 1);
  const ads = listAds(s);
  assert.ok(ads.length > 0);
  assert.ok(ads.every((a) => a.adgroupName && a.campaignName), '모든 소재에 그룹명·캠페인명이 붙는다');
  const g = adgroupView(s, ads[0].adgroupId);
  assert.ok(g.isPowerlink);
  assert.ok(listShoppingAds(s).every((a) => a.adgroupName));
  const round = deserializeSnapshot(JSON.parse(JSON.stringify(serializeSnapshot(s))));
  assert.equal(round.ads.size, s.ads.size);
  assert.deepEqual(adView(round, ads[0].adId), ads[0]);
  console.log(`  캠페인 ${s.campaigns.size}, 그룹 ${s.adgroups.size}, 소재 ${s.ads.size}, 쇼핑소재 ${s.shoppingAds.size}`);
});
