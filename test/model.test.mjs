// 태그 사전·변경 집합·검증
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createTagBook, addTags, removeTag, tagsOf, selectIds, tagIndex, absorbSuggestions, serializeTagBook, deserializeTagBook } from '../src/core/model/tags.js';
import { createChangeset, addChange, removeChange, pending, byTemplate, summarize, dedupeUpdates, setStatus } from '../src/core/model/changeset.js';
import { validateAll, charLen } from '../src/core/validate/validator.js';
import { createSnapshot } from '../src/core/model/snapshot.js';

function fakeSnapshot() {
  const s = createSnapshot();
  s.campaigns.set('cmp-1', { campaignId: 'cmp-1', name: '추석', campaignType: '1' });
  s.adgroups.set('grp-1', { adgroupId: 'grp-1', campaignId: 'cmp-1', name: '소파', adgroupType: '1', delTm: '' });
  s.adgroups.set('grp-2', { adgroupId: 'grp-2', campaignId: 'cmp-1', name: '쇼핑', adgroupType: '2', delTm: '' });
  for (let i = 1; i <= 4; i++) s.ads.set(`nad-${i}`, { adId: `nad-${i}`, adgroupId: 'grp-1', subject: `제목${i}`, description: '설명', onOff: '0', delTm: '' });
  return s;
}

test('태그 사전: 추가·제거·선택·색인', () => {
  const b = createTagBook();
  addTags(b, 'grp-1', ['프로모션:추석', '채널:PC']);
  addTags(b, 'grp-2', '프로모션:추석');
  addTags(b, 'grp-3', ['프로모션:설', '채널:PC']);
  assert.deepEqual(selectIds(b, { all: ['프로모션:추석'] }).sort(), ['grp-1', 'grp-2']);
  assert.deepEqual(selectIds(b, { all: ['프로모션:추석'], any: ['채널:PC'] }), ['grp-1']);
  assert.deepEqual(selectIds(b, { none: ['프로모션:추석'] }), ['grp-3']);
  assert.equal(tagIndex(b).get('프로모션').get('추석'), 2);
  removeTag(b, 'grp-2', '프로모션:추석');
  assert.deepEqual(tagsOf(b, 'grp-2'), []);
  assert.equal(absorbSuggestions(b, [{ id: 'nad-1', tag: '라벨:VIP' }, { id: 'nad-1', tag: '라벨:VIP' }]), 1);
  const r = deserializeTagBook(JSON.parse(JSON.stringify(serializeTagBook(b))));
  assert.deepEqual(tagsOf(r, 'grp-1'), ['프로모션:추석', '채널:PC']);
});

test('변경 집합: 쌓기·지우기·요약·템플릿별 묶기·중복 On/Off 정리', () => {
  const cs = createChangeset();
  addChange(cs, 'ad.onoff', { adgroupId: 'grp-1', adId: 'nad-1', onOff: 'OFF' });
  addChange(cs, 'ad.onoff', { adId: 'nad-1', onOff: 'on' });
  const c = addChange(cs, 'ad.create', { adgroupId: 'grp-1', subject: '추석 특가 소파', description: '최대 40% 할인, 10년 품질 보증 이벤트', pcUrl: 'http://a.com', mobileUrl: 'http://a.com' }, { tags: ['프로모션:추석'] });
  assert.equal(summarize(pending(cs)), '소재 On/Off 2건, 소재 추가 1건');
  dedupeUpdates(cs);
  assert.equal(pending(cs).filter((x) => x.op === 'ad.onoff').length, 1);
  assert.equal(pending(cs).find((x) => x.op === 'ad.onoff').fields.onOff, 'on');
  assert.equal(byTemplate(pending(cs)).get('pl.ad.create').length, 1);
  removeChange(cs, c.seq);
  assert.equal(pending(cs).length, 1);
  setStatus(cs, pending(cs).map((x) => x.seq), 'exported');
  assert.equal(pending(cs).length, 0);
  assert.throws(() => addChange(cs, 'keyword.url', {}), /알 수 없는 작업/);
});

test('검증: 필수·글자수·URL·ID 형식·치환 횟수·그룹당 소재 한도', () => {
  const s = fakeSnapshot();
  const cs = createChangeset();
  addChange(cs, 'ad.create', { adgroupId: 'grp-1', subject: '열다섯자를넘기는아주긴제목입니다', description: '짧음', pcUrl: 'a.com', mobileUrl: 'http://a.com' });
  addChange(cs, 'ad.create', { adgroupId: 'grp-1', subject: '정상 제목', description: '<키워드> <키워드> <키워드> <키워드> 치환이 너무 많은 설명문', pcUrl: 'http://a.com', mobileUrl: 'http://a.com' });
  addChange(cs, 'ad.onoff', { adId: 'xx-1', onOff: 'maybe' });
  addChange(cs, 'adgroupExt.create', { adgroupId: 'grp-1', promo1: '열글자를넘기는홍보문구입니다' });
  const v = validateAll(pending(cs), { snapshot: s });
  const [r1, r2, r3, r4] = v.results;
  assert.ok(r1.errors.some((e) => e.startsWith('subject:')));
  assert.ok(r1.errors.some((e) => e.startsWith('description:')));
  assert.ok(r1.errors.some((e) => e.startsWith('pcUrl:')));
  assert.ok(r1.errors.some((e) => e.includes('한도')), '기존 4 + 추가 2 > 5');
  assert.ok(r2.errors.some((e) => e.includes('치환')));
  assert.ok(r3.errors.some((e) => e.startsWith('adId:')));
  assert.ok(r3.errors.some((e) => e.startsWith('onOff:')));
  assert.ok(r4.errors.some((e) => e.startsWith('promo1:')));
  assert.ok(r4.warnings.some((w) => w.includes('쇼핑몰 상품형이 아님')));
  assert.equal(v.ok, false);
  assert.equal(charLen('가나다 abc'), 7);
});

test('검증: 정상 데이터는 오류 0', () => {
  const s = fakeSnapshot();
  const cs = createChangeset();
  addChange(cs, 'ad.create', { adgroupId: 'grp-1', subject: '추석 특가 소파', description: '최대 40% 할인, 10년 품질 보증 이벤트', pcUrl: 'https://a.com/p', mobileUrl: 'https://m.a.com/p' });
  addChange(cs, 'ad.onoff', { adgroupId: 'grp-1', adId: 'nad-2', onOff: 'off' });
  addChange(cs, 'ext.delete', { ownerId: 'grp-2' });
  const v = validateAll(pending(cs), { snapshot: s });
  assert.equal(v.errorCount, 0, JSON.stringify(v.results));
  assert.ok(v.ok);
});
