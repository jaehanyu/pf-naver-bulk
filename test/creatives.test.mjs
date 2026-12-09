// 표의 소재 칸: 광고그룹·캠페인·소재 줄마다 ID 대신 소재 글을 보여 주는 요약
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { createSnapshot } from '../src/core/model/snapshot.js';
import { createTagBook } from '../src/core/model/tags.js';
import { candidates, tagCandidates } from '../src/core/model/actions.js';
import { creativeSummary, creativesOfGroup, rowKind, CREATIVE_PREVIEW } from '../src/core/model/creatives.js';
import { readMasterFile } from '../src/core/io/master.js';

function world() {
  const s = createSnapshot();
  s.campaigns.set('cmp-1', { campaignId: 'cmp-1', name: '오덴세', campaignType: '1', delTm: '' });
  s.campaigns.set('cmp-2', { campaignId: 'cmp-2', name: '레고트 쇼핑', campaignType: '2', delTm: '' });
  s.adgroups.set('grp-1', { adgroupId: 'grp-1', campaignId: 'cmp-1', name: '글라스', adgroupType: '1', onOff: '0', delTm: '' });
  s.adgroups.set('grp-2', { adgroupId: 'grp-2', campaignId: 'cmp-1', name: '빈 그룹', adgroupType: '1', onOff: '0', delTm: '' });
  s.adgroups.set('grp-9', { adgroupId: 'grp-9', campaignId: 'cmp-2', name: '매트', adgroupType: '2', onOff: '0', delTm: '' });
  s.ads.set('nad-1', { adId: 'nad-1', adgroupId: 'grp-1', subject: '시손느 글라스', description: '핸드메이드 글라스 5종', onOff: '0', delTm: '' });
  s.ads.set('nad-2', { adId: 'nad-2', adgroupId: 'grp-1', subject: '추석 특가', description: '최대 40% 할인', onOff: '1', delTm: '' });
  s.ads.set('nad-3', { adId: 'nad-3', adgroupId: 'grp-1', subject: '선물 세트', description: '패키지 구성', onOff: '0', delTm: '' });
  s.ads.set('nad-x', { adId: 'nad-x', adgroupId: 'grp-1', subject: '지워진 소재', description: '', onOff: '0', delTm: '2026-10-01T00:00:00Z' });
  s.shoppingAds.set('nad-s1', { adId: 'nad-s1', adgroupId: 'grp-9', adProductName: '', productName: '욕실 매트', onOff: '0', delTm: '' });
  s.shoppingAds.set('nad-s2', { adId: 'nad-s2', adgroupId: 'grp-9', adProductName: '노출용 매트', productName: '원래 매트', onOff: '0', delTm: '' });
  return s;
}

test('줄 종류 판별', () => {
  assert.equal(rowKind({ id: 'grp-1', adgroupId: 'grp-1', campaignId: 'cmp-1' }), 'adgroup');
  assert.equal(rowKind({ id: 'cmp-1', campaignId: 'cmp-1' }), 'campaign');
  assert.equal(rowKind({ id: 'nad-1', adgroupId: 'grp-1', campaignId: 'cmp-1' }), 'creative');
});

test('광고그룹 줄: 소재 수·켜진 수·제목 몇 개, 삭제된 소재 제외', () => {
  const s = world();
  const g = creativeSummary(s, { id: 'grp-1', adgroupId: 'grp-1', campaignId: 'cmp-1' });
  assert.equal(g.count, 3);
  assert.equal(g.on, 2);
  assert.equal(g.titles.length, CREATIVE_PREVIEW);
  assert.equal(g.more, 3 - CREATIVE_PREVIEW, '서로 다른 제목 3종 중 미리보기 밖의 수');
  const s2 = world(); // 색인은 보고서마다 한 번 만든다 — 보고서는 가져온 뒤 바뀌지 않으므로 새 보고서로 본다
  s2.ads.set('nad-4', { adId: 'nad-4', adgroupId: 'grp-1', subject: '시손느 글라스', description: '다른 설명', onOff: '0', delTm: '' });
  const dup = creativeSummary(s2, { id: 'grp-1', adgroupId: 'grp-1', campaignId: 'cmp-1' });
  assert.equal(dup.count, 4);
  assert.equal(dup.titles[0], '시손느 글라스 ×2', '같은 제목은 합쳐서 ×n');
  assert.ok(!g.all.includes('지워진 소재'));
  assert.equal(creativeSummary(s, { id: 'grp-2', adgroupId: 'grp-2', campaignId: 'cmp-1' }).count, 0);
  const shop = creativeSummary(s, { id: 'grp-9', adgroupId: 'grp-9', campaignId: 'cmp-2' });
  assert.deepEqual(shop.all, ['욕실 매트', '노출용 매트'], '쇼핑은 노출 상품명, 없으면 원래 상품명');
});

test('캠페인 줄: 광고그룹 수·소재 수', () => {
  const s = world();
  assert.deepEqual(creativeSummary(s, { id: 'cmp-1', campaignId: 'cmp-1' }), { kind: 'campaign', groups: 2, ads: 3, adsOn: 2 });
  assert.deepEqual(creativeSummary(s, { id: 'cmp-2', campaignId: 'cmp-2' }), { kind: 'campaign', groups: 1, ads: 2, adsOn: 2 });
});

test('소재 줄: 제목과 설명, 같은 글은 한 번만', () => {
  const s = world();
  const book = createTagBook();
  const ad = candidates(s, book, 'ad.off').find((r) => r.id === 'nad-1');
  assert.deepEqual(creativeSummary(s, ad), { kind: 'creative', title: '시손느 글라스', detail: '핸드메이드 글라스 5종' });
  const sh = candidates(s, book, 'ss.adPromo').find((r) => r.id === 'nad-s1');
  assert.deepEqual(creativeSummary(s, sh), { kind: 'creative', title: '욕실 매트', detail: '' });
  const sh2 = candidates(s, book, 'ss.adPromo').find((r) => r.id === 'nad-s2');
  assert.equal(creativeSummary(s, sh2).detail, '원래 매트');
});

test('작업·태그 화면이 만드는 줄이 그대로 맞물린다', () => {
  const s = world();
  const book = createTagBook();
  for (const r of candidates(s, book, 'ad.create')) assert.equal(creativeSummary(s, r).kind, 'adgroup');
  for (const r of tagCandidates(s, book, 'campaign')) assert.equal(creativeSummary(s, r).kind, 'campaign');
  for (const r of tagCandidates(s, book, 'adgroup')) assert.equal(creativeSummary(s, r).kind, 'adgroup');
  for (const r of tagCandidates(s, book, 'shoppingAd')) assert.equal(creativeSummary(s, r).kind, 'creative');
});

test('샘플 보고서: 모든 파워링크·쇼핑 그룹 소재 합 = 소재 수 (docs/sample 있을 때만)', async () => {
  const dir = new URL('../docs/sample/', import.meta.url);
  if (!existsSync(dir)) return;
  const files = [];
  for (const n of (await readdir(dir)).filter((x) => x.endsWith('.tsv'))) files.push(readMasterFile(await readFile(new URL(n, dir)), { fileName: n }));
  const s = createSnapshot({ files });
  let sum = 0;
  for (const g of s.adgroups.values()) sum += creativesOfGroup(s, g.adgroupId).length;
  const live = [...s.ads.values(), ...s.shoppingAds.values()].filter((a) => !a.delTm).length;
  assert.equal(sum, live);
});
