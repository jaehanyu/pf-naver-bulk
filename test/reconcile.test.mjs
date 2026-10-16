import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createSnapshot } from '../src/core/model/snapshot.js';
import { createChangeset, addChange, setStatus, pending } from '../src/core/model/changeset.js';
import { createTagBook, tagsOf } from '../src/core/model/tags.js';
import { reconcile, markApplied } from '../src/core/model/reconcile.js';

function snap(ads) {
  const s = createSnapshot();
  s.adgroups.set('grp-1', { adgroupId: 'grp-1', campaignId: 'cmp-1', name: '소파', adgroupType: '1', delTm: '' });
  for (const a of ads) s.ads.set(a.adId, { onOff: '0', delTm: '', ...a });
  return s;
}

test('되돌아오기: 새 소재 ID 대조 → 태그 자동 부여, On/Off 확인, 홍보문구는 확인 불가, 사라진 ID 감지', () => {
  const before = snap([{ adId: 'nad-1', adgroupId: 'grp-1', subject: '옛 소재', description: '무료배송 10년 보증' }, { adId: 'nad-9', adgroupId: 'grp-1', subject: '지워질 소재', description: '설명' }]);
  const cs = createChangeset();
  addChange(cs, 'ad.create', { adgroupId: 'grp-1', subject: '추석 특가 소파', description: '최대 40% 할인,  10년 품질 보증', pcUrl: 'http://a', mobileUrl: 'http://a' }, { tags: ['프로모션:추석'] });
  addChange(cs, 'ad.onoff', { adId: 'nad-1', onOff: 'off' });
  addChange(cs, 'ad.create', { adgroupId: 'grp-1', subject: '실패할 소재', description: '아직 안 올라온 설명입니다 길게', pcUrl: 'http://a', mobileUrl: 'http://a' });
  addChange(cs, 'adgroupExt.create', { adgroupId: 'grp-1', promo1: '추석 특가' });
  setStatus(cs, pending(cs).map((x) => x.seq), 'exported');

  const after = snap([
    { adId: 'nad-1', adgroupId: 'grp-1', subject: '옛 소재', description: '무료배송 10년 보증', onOff: '1' },
    { adId: 'nad-1204', adgroupId: 'grp-1', subject: '추석 특가 소파', description: '최대 40% 할인, 10년 품질 보증' },
  ]);
  const book = createTagBook();
  const r = reconcile({ changeset: cs, snapshot: after, previous: before, tagBook: book });
  assert.deepEqual(r.applied.map((x) => x.seq).sort(), [1, 2]);
  assert.equal(cs.items[0].resultId, 'nad-1204');
  assert.deepEqual(tagsOf(book, 'nad-1204'), ['프로모션:추석']);
  assert.equal(r.unmatched[0].seq, 3);
  assert.equal(r.unverifiable[0].seq, 4);
  assert.deepEqual(r.vanished.map((v) => v.id), ['nad-9']);
  markApplied(cs, 4);
  assert.equal(cs.items[3].status, 'applied');
});
