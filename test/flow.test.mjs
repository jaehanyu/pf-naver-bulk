// 개선 유저플로우의 core: 작업 묶음, 할 일 목록(행동 먼저), 태그 정규화·칩 필터, 홈 상태, ZIP, 형식 1 → 2 이전
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createSnapshot } from '../src/core/model/snapshot.js';
import { createTagBook, addTags, tagsOf, normalizeTag, makeTag, matchTagFilter, tagKeys, tagValues, deserializeTagBook } from '../src/core/model/tags.js';
import { createChangeset, draftBatch, renameBatch, itemsOf, markExported, awaitingBatches, pending, removeChange, serializeChangeset, deserializeChangeset } from '../src/core/model/changeset.js';
import { ACTIONS, ACTION_IDS, actionsByProduct, candidates, describe, applyAction, missingFields, effectiveTags } from '../src/core/model/actions.js';
import { reconcile, markBatchApplied } from '../src/core/model/reconcile.js';
import { createProject, projectStatus, serializeProject, deserializeProject, adoptSnapshot } from '../src/core/project.js';
import { exportChanges, bundleFiles, safeFileName } from '../src/core/io/exporter.js';
import { makeZip, readZip, crc32 } from '../src/core/io/zip.js';
import { BULK_TEMPLATES } from '../src/core/schema/bulk/index.js';

function world() {
  const s = createSnapshot({ takenAt: '2026-10-16T00:00:00Z' });
  s.campaigns.set('cmp-1', { campaignId: 'cmp-1', name: '오덴세', campaignType: '1' });
  s.campaigns.set('cmp-2', { campaignId: 'cmp-2', name: '레고트', campaignType: '2' });
  s.adgroups.set('grp-1', { adgroupId: 'grp-1', campaignId: 'cmp-1', name: '글라스_PC', adgroupType: '1', onOff: '0', delTm: '' });
  s.adgroups.set('grp-2', { adgroupId: 'grp-2', campaignId: 'cmp-1', name: '글라스_MO', adgroupType: '1', onOff: '0', delTm: '' });
  s.adgroups.set('grp-9', { adgroupId: 'grp-9', campaignId: 'cmp-2', name: '매트', adgroupType: '2', onOff: '0', delTm: '' });
  s.ads.set('nad-1', { adId: 'nad-1', adgroupId: 'grp-1', subject: '켜진 소재', description: '설명', onOff: '0', delTm: '' });
  s.ads.set('nad-2', { adId: 'nad-2', adgroupId: 'grp-1', subject: '꺼진 소재', description: '설명', onOff: '1', delTm: '' });
  s.ads.set('nad-3', { adId: 'nad-3', adgroupId: 'grp-2', subject: '켜진 소재2', description: '설명', onOff: '0', delTm: '' });
  s.shoppingAds.set('nad-s1', { adId: 'nad-s1', adgroupId: 'grp-9', adProductName: '욕실 매트', onOff: '0', delTm: '' });
  const book = createTagBook();
  addTags(book, 'grp-1', ['프로모션:추석', '채널:PC']);
  addTags(book, 'grp-2', ['프로모션:추석', '채널:MO']);
  addTags(book, 'cmp-2', '브랜드:레고트');
  return { s, book };
}

test('태그 정규화: 공백·전각 콜론·빈 값', () => {
  assert.equal(normalizeTag(' 프로모션 :  추석 '), '프로모션:추석');
  assert.equal(normalizeTag('프로모션：추석'), '프로모션:추석');
  assert.equal(normalizeTag('그냥태그'), '그냥태그');
  assert.equal(normalizeTag('키:'), '');
  assert.equal(makeTag('담당자', ' 김 '), '담당자:김');
  const b = deserializeTagBook({ entries: [{ id: 'x', tags: ['프로모션: 추석', '프로모션:추석'] }] });
  assert.deepEqual(tagsOf(b, 'x'), ['프로모션:추석'], '예전에 갈라진 태그가 합쳐진다');
});

test('칩 필터: 같은 키는 하나라도, 다른 키는 모두, 제외', () => {
  const t = ['프로모션:추석', '채널:PC'];
  assert.ok(matchTagFilter(t, { include: ['프로모션:추석', '채널:PC', '채널:MO'] }));
  assert.ok(!matchTagFilter(t, { include: ['프로모션:추석', '채널:MO'] }));
  assert.ok(!matchTagFilter(t, { include: ['프로모션:추석'], exclude: ['채널:PC'] }));
  assert.ok(matchTagFilter(t, {}));
  const { book } = world();
  assert.deepEqual(tagKeys(book), ['브랜드', '채널', '프로모션']);
  assert.deepEqual(tagValues(book, '채널'), ['MO', 'PC']);
});

test('할 일 목록: 표가 스키마·대상과 맞고, 상품별로 묶인다', () => {
  assert.equal(ACTION_IDS.length, 11);
  assert.deepEqual([...actionsByProduct().keys()], ['파워링크', '쇼핑검색']);
  const subject = ACTIONS['ad.create'].fields.find((f) => f.key === 'subject');
  assert.equal(subject.maxLen, BULK_TEMPLATES['pl.ad.create'].columns.find((c) => c.key === 'subject').maxLen, '글자 수는 스키마에서 온다');
  assert.equal(ACTIONS['ad.create'].fields.find((f) => f.key === 'mobileUrl').required, false, '모바일 URL 은 비우면 PC 와 같게');
  assert.deepEqual(missingFields('ad.create', { subject: '제목' }), ['설명', 'PC URL']);
});

test('후보: 끄기는 켜진 것만, 켜기는 꺼진 것만, 그룹·캠페인 태그를 물려받는다', () => {
  const { s, book } = world();
  const off = candidates(s, book, 'ad.off', { include: ['프로모션:추석'] });
  assert.deepEqual(off.map((r) => r.id).sort(), ['nad-1', 'nad-3']);
  assert.deepEqual(candidates(s, book, 'ad.on').map((r) => r.id), ['nad-2']);
  assert.deepEqual(candidates(s, book, 'ad.off', { include: ['채널:PC'] }).map((r) => r.id), ['nad-1']);
  const r = off.find((x) => x.id === 'nad-1');
  assert.deepEqual(r.tags.own, []);
  assert.deepEqual(r.tags.inherited, ['프로모션:추석', '채널:PC']);
  const shop = candidates(s, book, 'ss.adPromo', { include: ['브랜드:레고트'] });
  assert.deepEqual(shop.map((x) => x.id), ['nad-s1'], '캠페인 태그도 물려받는다');
  assert.deepEqual(candidates(s, book, 'ad.create').map((x) => x.id).sort(), ['grp-1', 'grp-2'], '소재 추가 대상은 파워링크 그룹만');
  assert.deepEqual(candidates(s, book, 'ss.groupPromo').map((x) => x.id), ['grp-9']);
  assert.deepEqual(candidates(s, book, 'ad.off', { text: '소재2' }).map((x) => x.id), ['nad-3']);
  assert.deepEqual(effectiveTags(book, { id: 'grp-1', adgroupId: 'grp-1', campaignId: 'cmp-1' }).own, ['프로모션:추석', '채널:PC']);
});

test('미리보기 문장', () => {
  const { s, book } = world();
  assert.equal(describe('ad.off', candidates(s, book, 'ad.off', { include: ['프로모션:추석'] })), '광고그룹 2개의 소재 2개를 끕니다');
  assert.equal(describe('ad.create', candidates(s, book, 'ad.create')), '광고그룹 2개에 소재를 1개씩, 모두 2개 추가합니다');
  const both = [...candidates(s, book, 'ad.off'), { id: 'x', adgroupId: 'grp-9', campaignId: 'cmp-2' }];
  assert.match(describe('ad.off', both), /^캠페인 2개 · 광고그룹 3개의 소재 3개를 끕니다$/);
  assert.equal(describe('ad.off', []), '');
});

test('작업 묶음: 작성 → 내보냄 → 대조로 일부/완료, 수동 확인', () => {
  const { s, book } = world();
  const cs = createChangeset();
  assert.equal(draftBatch(cs, { create: false }), null);
  applyAction(cs, 'ad.off', candidates(s, book, 'ad.off', { include: ['프로모션:추석'] }));
  applyAction(cs, 'ad.create', candidates(s, book, 'ad.create', { include: ['채널:PC'] }),
    { subject: '추석 특가', description: '명절 선물로 좋은 글라스 5종 최대 40% 할인', pcUrl: 'https://a.com' }, { tags: ['프로모션:추석'] });
  applyAction(cs, 'ss.groupPromo', candidates(s, book, 'ss.groupPromo'), { promo1: '무료배송' }, { tags: ['무시됨'] });
  const d = draftBatch(cs);
  renameBatch(cs, d.id, ' 추석 종료 10/16 ');
  assert.equal(d.name, '추석 종료 10/16');
  const items = itemsOf(cs, d.id);
  assert.equal(items.length, 4);
  const add = items.find((x) => x.op === 'ad.create');
  assert.equal(add.fields.mobileUrl, 'https://a.com', '모바일 URL 비우면 PC 와 같게');
  assert.deepEqual(add.tags, ['프로모션:추석']);
  assert.deepEqual(items.find((x) => x.op === 'adgroupExt.create').tags, [], '새 ID 가 안 생기는 일에는 태그를 싣지 않는다');

  const files = exportChanges(pending(cs), { now: new Date(2026, 9, 16, 9, 5) });
  markExported(cs, d.id, files, { at: '2026-10-16T01:00:00Z' });
  assert.equal(d.status, 'exported');
  assert.equal(d.files.length, 3);
  assert.equal(pending(cs).length, 0);
  assert.equal(draftBatch(cs, { create: false }), null, '내보낸 뒤 작성 중 묶음은 없다');
  removeChange(cs, items[0].seq);
  assert.equal(itemsOf(cs, d.id).length, 4, '내보낸 할 일은 지울 수 없다');

  // 업로드 뒤 새 보고서: 끄기 2건 반영, 새 소재 생김. 홍보문구는 확인 불가 → 일부 확인
  const after = createSnapshot({ takenAt: '2026-10-17T00:00:00Z' });
  for (const [k, v] of s.adgroups) after.adgroups.set(k, v);
  after.ads.set('nad-1', { ...s.ads.get('nad-1'), onOff: '1' });
  after.ads.set('nad-2', s.ads.get('nad-2'));
  after.ads.set('nad-3', { ...s.ads.get('nad-3'), onOff: '1' });
  after.ads.set('nad-77', { adId: 'nad-77', adgroupId: 'grp-1', subject: '추석 특가', description: '명절 선물로 좋은 글라스 5종 최대 40% 할인', onOff: '0', delTm: '' });
  const r = reconcile({ changeset: cs, snapshot: after, previous: s, tagBook: book, at: '2026-10-17T00:00:00Z' });
  assert.equal(r.applied.length, 3);
  assert.deepEqual(tagsOf(book, 'nad-77'), ['프로모션:추석']);
  assert.equal(d.status, 'partial');
  assert.deepEqual(r.batches, [{ id: d.id, name: '추석 종료 10/16', status: 'partial', done: 3, total: 4 }]);
  markBatchApplied(cs, d.id, '2026-10-17T01:00:00Z');
  assert.equal(d.status, 'applied');
  assert.equal(awaitingBatches(cs).length, 0);
  // 다음 할 일은 새 묶음으로
  applyAction(cs, 'ad.on', candidates(after, book, 'ad.on'));
  assert.notEqual(draftBatch(cs).id, d.id);
});

test('홈 상태: 작성 중, 확인 대기(며칠째·보고서 필요), 다음에 받을 보고서', () => {
  const { s, book } = world();
  const p = createProject();
  assert.equal(projectStatus(p).hasSnapshot, false);
  adoptSnapshot(p, s); p.tagBook = book;
  s.files = [{ type: 'Campaign' }, { type: 'Adgroup' }, { type: 'ShoppingProduct' }];
  applyAction(p.changeset, 'ad.off', candidates(s, book, 'ad.off'));
  let st = projectStatus(p, Date.parse('2026-10-16T02:00:00Z'));
  assert.equal(st.draft.count, 2);
  assert.equal(st.snapshotStale, false);
  const d = draftBatch(p.changeset);
  markExported(p.changeset, d.id, exportChanges(pending(p.changeset)), { at: '2026-10-16T03:00:00Z' });
  st = projectStatus(p, Date.parse('2026-10-19T04:00:00Z'));
  assert.equal(st.draft, null);
  assert.equal(st.awaiting.length, 1);
  assert.equal(st.awaiting[0].days, 3);
  assert.equal(st.awaiting[0].needsReport, true, '내보낸 뒤 받은 보고서가 없다');
  assert.equal(st.snapshotStale, true);
  assert.deepEqual(st.nextDownload.masters.map((m) => m.type), ['Campaign', 'Adgroup', 'Ad', 'ShoppingProduct'], '확인 대기 묶음 때문에 소재 마스터가 추가된다');
  assert.equal(st.nextDownload.since, '2026-10-16T00:00:00Z');
});

test('형식 1 프로젝트를 읽으면 묶음으로 옮겨진다', () => {
  const v1 = {
    format: 1, snapshot: null, previousSnapshot: null, tagBook: { entries: [] }, lastReconcile: null,
    changeset: { nextSeq: 4, items: [
      { seq: 1, op: 'ad.onoff', templateId: 'pl.ad.onoff', fields: { adId: 'nad-1', onOff: 'off' }, tags: [], at: '2026-10-15T00:00:00Z', status: 'exported', exportedAt: '2026-10-15T01:00:00Z' },
      { seq: 2, op: 'ad.onoff', templateId: 'pl.ad.onoff', fields: { adId: 'nad-2', onOff: 'off' }, tags: [], at: '2026-10-15T00:00:00Z', status: 'applied' },
      { seq: 3, op: 'ad.onoff', templateId: 'pl.ad.onoff', fields: { adId: 'nad-3', onOff: 'on' }, tags: [], at: '2026-10-16T00:00:00Z', status: 'pending' },
    ] },
  };
  const p = deserializeProject(v1);
  const cs = p.changeset;
  assert.equal(cs.batches.length, 2);
  const old = cs.batches.find((b) => b.name === '이전 기록');
  assert.equal(old.status, 'partial');
  assert.deepEqual(itemsOf(cs, old.id).map((x) => x.seq), [1, 2]);
  assert.deepEqual(itemsOf(cs, draftBatch(cs).id).map((x) => x.seq), [3]);
  const round = deserializeProject(JSON.parse(JSON.stringify(serializeProject(p))));
  assert.equal(round.format, 2);
  assert.deepEqual(serializeChangeset(round.changeset), serializeChangeset(cs));
  assert.throws(() => deserializeProject({ format: 99 }), /형식/);
  assert.deepEqual(deserializeChangeset(serializeChangeset(cs)).batches, cs.batches);
});

test('ZIP: 한글 파일 이름, CRC, 다시 읽기, 묶음 이름으로 파일명', () => {
  const a = new TextEncoder().encode('hello');
  assert.equal(crc32(a), 0x3610a686);
  const z = makeZip([{ name: '파워링크_소재 On-Off 수정.csv', bytes: a }, { name: 'b.csv', bytes: new Uint8Array([1, 2, 3]) }], { now: new Date(2026, 9, 16, 9, 5, 0) });
  const back = readZip(z);
  assert.deepEqual(back.map((f) => f.name), ['파워링크_소재 On-Off 수정.csv', 'b.csv']);
  assert.ok(back.every((f) => f.crcOk));
  assert.deepEqual([...back[0].bytes], [...a]);
  const bundle = bundleFiles([{ name: 'x.csv', bytes: a }], '추석 종료 10/16', { now: new Date(2026, 9, 16, 9, 5) });
  assert.equal(bundle.name, '추석 종료 10_16_2026-10-16_0905.zip');
  assert.equal(safeFileName('a\\b:c*d?"e<f>g|h'), 'a_b_c_d__e_f_g_h');
  assert.equal(safeFileName('  '), '작업');
});

test('업로드 위치: 템플릿 파일 이름에서 캠페인 유형·작업 유형', () => {
  assert.deepEqual({ ...BULK_TEMPLATES['pl.ad.create'].upload }, { campaignType: '파워링크', workType: '단일형 소재 등록' });
  assert.deepEqual({ ...BULK_TEMPLATES['ss.ext.delete'].upload }, { campaignType: '쇼핑검색', workType: '확장소재(홍보문구) 삭제' });
});
