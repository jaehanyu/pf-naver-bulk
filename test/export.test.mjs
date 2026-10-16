// 내보내기: CP949 왕복, 안내문 6행 보존, 열 순서, 따옴표, 분할, 인코딩 불가 글자
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { encodeCp949, decodeCp949, canEncodeCp949, findUnencodable } from '../src/core/io/encode-cp949.js';
import { exportChanges, csvCell, buildCsvText } from '../src/core/io/exporter.js';
import { createChangeset, addChange, pending } from '../src/core/model/changeset.js';
import { BULK_TEMPLATES } from '../src/core/schema/bulk/index.js';
import { LIMITS } from '../src/core/config/limits.js';

const dec = { decode: decodeCp949 };

test('CP949: 한글·기호·영문 왕복, 이모지는 거부', () => {
  const s = '광고그룹ID(필수),제목 ― "따옴표" ① ㈜ 똠방각하 ABC 123 ~!@#';
  assert.ok(canEncodeCp949(s));
  assert.equal(dec.decode(encodeCp949(s)), s);
  assert.equal(decodeCp949(new Uint8Array([0x8c, 0x63])), '똠');
  assert.equal(canEncodeCp949('좋아요 👍'), false);
  assert.deepEqual(findUnencodable('a👍b'), [{ index: 1, char: '👍' }]);
  assert.throws(() => encodeCp949('👍'), /CP949/);
});

test('CP949: 템플릿 원문을 다시 쓰면 원본 바이트와 같다 (파일 있을 때만)', async () => {
  const url = new URL('../templates/NAVER SA_BULK_SA/파워링크_소재 On-Off 수정.csv', import.meta.url);
  if (!existsSync(url)) return;
  const orig = new Uint8Array(await readFile(url));
  const text = dec.decode(orig);
  assert.deepEqual([...encodeCp949(text)], [...orig]);
});

test('CSV 셀: 쉼표·따옴표·줄바꿈은 감싼다', () => {
  assert.equal(csvCell('a'), 'a');
  assert.equal(csvCell('a,b'), '"a,b"');
  assert.equal(csvCell('a"b'), '"a""b"');
  assert.equal(csvCell(''), '');
});

test('내보내기: 템플릿별 파일, 안내문 6행 + 7행부터 데이터, 열 순서', () => {
  const cs = createChangeset();
  addChange(cs, 'ad.onoff', { adgroupId: 'grp-1', adId: 'nad-1', onOff: 'OFF' });
  addChange(cs, 'ad.create', { adgroupId: 'grp-1', subject: '추석 특가 소파', description: '최대 40% 할인, 10년 품질 보증', pcUrl: 'http://a.com', mobileUrl: 'http://m.a.com' });
  addChange(cs, 'ad.onoff', { adId: 'nad-2', onOff: 'on' });
  const files = exportChanges(pending(cs), { now: new Date(2026, 9, 16, 9, 5) });
  assert.equal(files.length, 2);
  const onoff = files.find((f) => f.templateId === 'pl.ad.onoff');
  assert.equal(onoff.name, '파워링크_소재 On-Off 수정_2026-10-16_0905.csv');
  const lines = dec.decode(onoff.bytes).split('\r\n');
  assert.deepEqual(lines.slice(0, 6), [...BULK_TEMPLATES['pl.ad.onoff'].guideLines]);
  assert.equal(lines[6], 'grp-1,nad-1,off');
  assert.equal(lines[7], ',nad-2,on');
  assert.equal(lines[8], '');
  const create = files.find((f) => f.templateId === 'pl.ad.create');
  const l7 = dec.decode(create.bytes).split('\r\n')[6];
  assert.equal(l7, 'grp-1,추석 특가 소파,"최대 40% 할인, 10년 품질 보증",http://a.com,http://m.a.com,');
  assert.deepEqual(create.seqs, [2]);
});

test('내보내기: 10,000행 넘으면 분할', () => {
  const t = BULK_TEMPLATES['ss.ext.delete'];
  const items = Array.from({ length: LIMITS.BULK_MAX_ROWS_PER_FILE + 1 }, (_, i) => ({ seq: i + 1, templateId: t.id, op: 'ext.delete', fields: { ownerId: `grp-${i}` } }));
  const files = exportChanges(items);
  assert.equal(files.length, 2);
  assert.equal(files[0].rows, LIMITS.BULK_MAX_ROWS_PER_FILE);
  assert.equal(files[1].rows, 1);
  assert.ok(files[0].name.endsWith('_1of2.csv'));
  assert.equal(buildCsvText(t, items.slice(0, 1)).split('\r\n').length, 8);
});

test('내보내기: 인코딩 불가 글자는 줄·열을 알려주고 멈춘다', () => {
  const cs = createChangeset();
  addChange(cs, 'ad.create', { adgroupId: 'grp-1', subject: '특가 👍', description: '최대 40% 할인, 10년 품질 보증', pcUrl: 'http://a.com', mobileUrl: 'http://a.com' });
  assert.throws(() => exportChanges(pending(cs)), (e) => e.problems?.[0]?.column === 'subject' && e.problems[0].seq === 1);
});
