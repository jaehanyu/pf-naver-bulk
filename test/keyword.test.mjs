// 2차 키워드: 등록키워드 마스터 읽기, 할 일 4종(끄기·켜기·입찰가·추가), 검증, 내보내기, 되돌아오기
// docs/sample 에 등록키워드 마스터가 없어 합성 데이터로 본다.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readMasterFile } from '../src/core/io/master.js';
import { createSnapshot, keywordView, listKeywords, serializeSnapshot, deserializeSnapshot } from '../src/core/model/snapshot.js';
import { createTagBook, addTags, tagsOf } from '../src/core/model/tags.js';
import { createChangeset, addChange, pending, draftBatch, markExported, dedupeUpdates, setStatus, summarize } from '../src/core/model/changeset.js';
import { ACTIONS, TAG_TARGETS, candidates, countChanges, describe, applyAction, missingFields, inputProblems, parseBidChange, applyBidChange, parseKeywordLines, tagCandidates, targetLabel, itemContent } from '../src/core/model/actions.js';
import { validateAll } from '../src/core/validate/validator.js';
import { exportChanges } from '../src/core/io/exporter.js';
import { decodeCp949 } from '../src/core/io/encode-cp949.js';
import { reconcile } from '../src/core/model/reconcile.js';
import { createProject, adoptSnapshot, recommendedMasters } from '../src/core/project.js';
import { BULK_TEMPLATES } from '../src/core/schema/bulk/index.js';
import { LIMITS } from '../src/core/config/limits.js';

// 등록키워드 마스터 13열: customerId adgroupId keywordId keyword bid pcUrl mobileUrl onOff inspect usingAdgroupBid regTm delTm keywordType
const KW_TSV = [
  ['3129028', 'grp-a001-01-1', 'nkw-a001-01-1', '글라스', '500', '', '', '0', '20', '0', '2024-07-04T04:51:43Z', '', '0'],
  ['3129028', 'grp-a001-01-1', 'nkw-a001-01-2', '유리컵 세트', '1230', 'https://a.com', 'https://a.com', '0', '20', '0', '2024-07-04T04:51:43Z', '', '0'],
  ['3129028', 'grp-a001-01-1', 'nkw-a001-01-3', '와인잔', '700', '', '', '1', '20', '1', '2024-07-04T04:51:43Z', '', '0'],
  ['3129028', 'grp-a001-01-2', 'nkw-a001-01-4', '머그컵', '70', '', '', '0', '20', '0', '2024-07-04T04:51:43Z', '', 'null'],
  ['3129028', 'grp-a001-01-2', 'nkw-a001-01-5', '지운 키워드', '300', '', '', '0', '20', '0', '2024-07-04T04:51:43Z', '2024-08-01T00:00:00Z', '0'],
].map((r) => r.join('\t')).join('\r\n') + '\r\n';

function world() {
  const kw = readMasterFile(new TextEncoder().encode(KW_TSV), { fileName: '3129028-kw.tsv' });
  const s = createSnapshot({ takenAt: '2026-10-16T00:00:00Z', files: [kw] });
  s.campaigns.set('cmp-a001-01-1', { campaignId: 'cmp-a001-01-1', name: '오덴세', campaignType: '1' });
  s.adgroups.set('grp-a001-01-1', { adgroupId: 'grp-a001-01-1', campaignId: 'cmp-a001-01-1', name: '글라스_PC', adgroupType: '1', bidAmount: '900', onOff: '0', delTm: '' });
  s.adgroups.set('grp-a001-01-2', { adgroupId: 'grp-a001-01-2', campaignId: 'cmp-a001-01-1', name: '머그_MO', adgroupType: '1', bidAmount: '100', onOff: '0', delTm: '' });
  const book = createTagBook();
  addTags(book, 'grp-a001-01-1', '프로모션:추석');
  return { s, book, kw };
}

test('스키마: 키워드 3종 열과 규칙은 limits 에서', () => {
  const c = BULK_TEMPLATES['pl.keyword.create'];
  assert.deepEqual(c.columns.map((x) => x.key), ['adgroupId', 'keyword', 'pcUrl', 'mobileUrl', 'bidAmount']);
  assert.equal(c.perAdgroupMax, LIMITS.KEYWORDS_PER_ADGROUP);
  assert.deepEqual(BULK_TEMPLATES['pl.keyword.bid'].columns.map((x) => x.key), ['adgroupId', 'keywordId', 'keyword', 'bidAmount']);
  assert.deepEqual(BULK_TEMPLATES['pl.keyword.onoff'].columns.map((x) => x.key), ['adgroupId', 'keywordId', 'keyword', 'onOff']);
  const bid = BULK_TEMPLATES['pl.keyword.bid'].columns.find((x) => x.key === 'bidAmount');
  assert.deepEqual([bid.min, bid.max, bid.step], [LIMITS.BID_MIN, LIMITS.BID_MAX, LIMITS.BID_STEP]);
  assert.equal(c.columns.find((x) => x.key === 'keyword').maxLen, LIMITS.KEYWORD_MAX_LEN);
  assert.deepEqual({ ...BULK_TEMPLATES['pl.keyword.bid'].upload }, { campaignType: '파워링크', workType: '키워드 입찰가 수정' });
});

test('읽기: 등록키워드 마스터 → 스냅샷 키워드, 실제 입찰가, 저장 왕복', () => {
  const { s, kw } = world();
  assert.equal(kw.type, 'Keyword');
  assert.equal(kw.koName, '등록키워드 마스터');
  assert.equal(s.keywords.size, 5);
  const v = keywordView(s, 'nkw-a001-01-3');
  assert.equal(v.adgroupName, '글라스_PC');
  assert.equal(v.campaignName, '오덴세');
  assert.equal(v.onOffName, 'OFF');
  assert.equal(v.usingGroupBid, true);
  assert.equal(v.effectiveBid, 900, '그룹 기본 입찰가를 쓰는 키워드는 그룹 입찰가');
  assert.equal(keywordView(s, 'nkw-a001-01-1').effectiveBid, 500);
  assert.equal(keywordView(s, 'nkw-a001-01-4').keywordType, '', 'null 은 빈 값');
  assert.equal(listKeywords(s).filter((k) => k.deleted).length, 1);
  const round = deserializeSnapshot(JSON.parse(JSON.stringify(serializeSnapshot(s))));
  assert.equal(round.keywords.size, 5);
  assert.deepEqual(keywordView(round, 'nkw-a001-01-2'), keywordView(s, 'nkw-a001-01-2'));
  assert.equal(deserializeSnapshot({ takenAt: 'x' }).keywords.size, 0, '키워드 없던 예전 저장본도 읽힌다');
});

test('후보: 키워드 끄기는 켜진 것만, 켜기는 꺼진 것만, 지운 것은 빼고, 그룹 태그 물려받기', () => {
  const { s, book } = world();
  assert.deepEqual(candidates(s, book, 'keyword.off').map((r) => r.id), ['nkw-a001-01-1', 'nkw-a001-01-2', 'nkw-a001-01-4']);
  assert.deepEqual(candidates(s, book, 'keyword.on').map((r) => r.id), ['nkw-a001-01-3']);
  assert.deepEqual(candidates(s, book, 'keyword.off', { include: ['프로모션:추석'] }).map((r) => r.id), ['nkw-a001-01-1', 'nkw-a001-01-2']);
  assert.deepEqual(candidates(s, book, 'keyword.bid', { text: '유리컵' }).map((r) => r.name), ['유리컵 세트']);
  assert.deepEqual(candidates(s, book, 'keyword.create').map((r) => r.id), ['grp-a001-01-1', 'grp-a001-01-2'], '키워드 추가 대상은 파워링크 그룹');
  assert.ok(TAG_TARGETS.keyword);
  assert.equal(tagCandidates(s, book, 'keyword').length, 4);
  assert.equal(describe('keyword.off', candidates(s, book, 'keyword.off')), '광고그룹 2개의 키워드 3개를 끕니다');
});

test('입찰가: ±% 와 금액 읽기, 단위 반올림, 범위 자르기', () => {
  assert.deepEqual(parseBidChange('+10%'), { mode: 'pct', value: 10 });
  assert.deepEqual(parseBidChange(' -5.5 % '), { mode: 'pct', value: -5.5 });
  assert.deepEqual(parseBidChange('10%'), { mode: 'pct', value: 10 });
  assert.deepEqual(parseBidChange('1,200원'), { mode: 'set', value: 1200 });
  assert.equal(parseBidChange('abc'), null);
  assert.equal(parseBidChange('-300'), null, '금액은 음수 불가');
  const step = LIMITS.BID_STEP;
  assert.equal(applyBidChange(1230, { mode: 'pct', value: 10 }), 1350, '1353 → 1350');
  assert.equal(applyBidChange(500, { mode: 'pct', value: 10 }) % step, 0);
  assert.equal(applyBidChange(LIMITS.BID_MIN, { mode: 'pct', value: -50 }), LIMITS.BID_MIN, '최소로 자른다');
  assert.equal(applyBidChange(LIMITS.BID_MAX, { mode: 'pct', value: 50 }), LIMITS.BID_MAX, '최대로 자른다');
  assert.deepEqual(inputProblems('keyword.bid', { bidAmount: '+10%' }), []);
  assert.equal(inputProblems('keyword.bid', { bidAmount: String(LIMITS.BID_MIN + 1) }).length, 1, '금액은 단위가 맞아야');
  assert.equal(inputProblems('keyword.bid', { bidAmount: String(LIMITS.BID_MAX + step) }).length, 1, '금액은 범위 안');
  assert.equal(inputProblems('keyword.bid', { bidAmount: '많이' }).length, 1);
  assert.equal(inputProblems('keyword.create', { bidAmount: '+10%' }).length, 1, '키워드 추가 입찰가는 금액만');
  assert.deepEqual(inputProblems('keyword.create', { bidAmount: '' }), [], '비우면 그룹 기본 입찰가');
  assert.deepEqual(missingFields('keyword.bid', {}), ['새 입찰가']);
});

test('입찰가 바꾸기: 미리보기 문장 "평균 x원 → y원", 안 바뀌는 키워드는 넣지 않음', () => {
  const { s, book } = world();
  const rows = candidates(s, book, 'keyword.bid'); // 500, 1230, 900(그룹), 70
  assert.equal(describe('keyword.bid', rows, { bidAmount: '+10%' }),
    '광고그룹 2개의 키워드 4개 입찰가를 10% 올립니다 · 평균 675원 → 743원');
  const down = describe('keyword.bid', rows, { bidAmount: '-10%' });
  assert.match(down, /10% 내립니다 · 평균 675원 → 610원 · 1개는 10원 단위 반올림·한도\(70원~100,000원\) 때문에 그대로라 묶음에 넣지 않습니다$/);
  assert.match(describe('keyword.bid', rows, { bidAmount: '1000' }), /1,000원으로 바꿉니다 · 평균 675원 → 1,000원$/);
  assert.match(describe('keyword.bid', rows, { bidAmount: '?' }), /입찰가를 바꿉니다$/);

  const cs = createChangeset();
  const added = applyAction(cs, 'keyword.bid', rows, { bidAmount: '-10%' });
  assert.equal(added.length, 3, '70원 키워드는 이미 최소라 빠진다');
  const byId = Object.fromEntries(added.map((x) => [x.fields.keywordId, x.fields]));
  assert.deepEqual(byId['nkw-a001-01-2'], { adgroupId: 'grp-a001-01-1', keywordId: 'nkw-a001-01-2', keyword: '유리컵 세트', bidAmount: '1110' });
  assert.equal(byId['nkw-a001-01-3'].bidAmount, '810', '그룹 입찰가 900 기준');
  assert.deepEqual(added[0].tags, [], '수정에는 태그를 싣지 않는다');
  assert.throws(() => applyAction(cs, 'keyword.bid', rows, { bidAmount: '1234' }), /입찰가/);
  assert.equal(targetLabel(s, added[0]), '글라스');
  assert.equal(itemContent(added[0]), '키워드: 글라스 · 입찰가: 450');
  // 같은 키워드에 입찰가를 두 번 넣으면 뒤의 것만
  applyAction(cs, 'keyword.bid', rows.slice(0, 1), { bidAmount: '800' });
  dedupeUpdates(cs);
  assert.deepEqual(pending(cs).filter((x) => x.fields.keywordId === 'nkw-a001-01-1').map((x) => x.fields.bidAmount), ['800']);
  assert.equal(summarize(pending(cs)), '키워드 입찰가 3건');
});

test('키워드 추가: 붙여넣기 줄마다 그룹마다, URL 하나면 둘 다, 태그 싣기', () => {
  const { s, book } = world();
  assert.deepEqual(parseKeywordLines('  유리잔 \r\n\r\n크리스탈  잔\n유리잔\n머그\t3개\n'), ['유리잔', '크리스탈 잔', '머그']);
  const groups = candidates(s, book, 'keyword.create');
  const input = { keyword: '추석 선물\n유리잔\n머그', bidAmount: '1,000', pcUrl: 'https://a.com/x' };
  assert.equal(describe('keyword.create', groups, input), '광고그룹 2개에 키워드를 3개씩, 모두 6개 추가합니다');
  assert.equal(describe('keyword.create', groups, {}), '광고그룹 2개에 키워드를 추가합니다');
  assert.deepEqual(missingFields('keyword.create', {}), ['키워드']);
  const cs = createChangeset();
  const added = applyAction(cs, 'keyword.create', groups, input, { tags: ['프로모션:추석'] });
  assert.equal(added.length, 6);
  assert.deepEqual(added[0].fields, { adgroupId: 'grp-a001-01-1', keyword: '추석 선물', pcUrl: 'https://a.com/x', mobileUrl: 'https://a.com/x', bidAmount: '1000' });
  assert.deepEqual(added[0].tags, ['프로모션:추석']);
  const noBid = applyAction(createChangeset(), 'keyword.create', groups.slice(0, 1), { keyword: '잔', mobileUrl: 'https://m.a.com' });
  assert.deepEqual(noBid[0].fields, { adgroupId: 'grp-a001-01-1', keyword: '잔', pcUrl: 'https://m.a.com', mobileUrl: 'https://m.a.com', bidAmount: '' });
  assert.equal(ACTIONS['keyword.create'].fields.find((f) => f.key === 'keyword').maxLen, LIMITS.KEYWORD_MAX_LEN);
});

test('검증: 입찰가 범위·단위, 키워드 글자·문자, URL 짝, 그룹당 한도, 같은 그룹 중복', () => {
  const { s } = world();
  const cs = createChangeset();
  const g = 'grp-a001-01-1';
  const add = (f) => addChange(cs, 'keyword.create', { adgroupId: g, ...f });
  const tooLong = '가'.repeat(LIMITS.KEYWORD_MAX_LEN + 1);
  const i1 = add({ keyword: '정상 키워드', bidAmount: String(LIMITS.BID_MIN + 5) });      // 단위 오류 + 띄어쓰기 경고
  const i2 = add({ keyword: tooLong, bidAmount: String(LIMITS.BID_MAX + LIMITS.BID_STEP) }); // 글자 수 + 범위
  const i3 = add({ keyword: '할인!!', pcUrl: 'https://a.com' });                           // 문자 + URL 짝
  const i4 = add({ keyword: 'GLASS#1.&-+' });                                              // 정상
  const i5 = add({ keyword: '글라스' });                                                   // 이미 있음
  const i6 = add({ keyword: 'glass#1.&-+' });                                              // 묶음 안 중복(대소문자)
  const i7 = add({ keyword: '유리컵세트' });                                                // 띄어쓰기만 다름 → 경고
  const i8 = addChange(cs, 'keyword.bid', { keywordId: 'nkw-a001-01-1', bidAmount: '12a' });
  const i9 = addChange(cs, 'keyword.onoff', { keywordId: 'kw-x', onOff: 'OFF' });
  const v = validateAll(pending(cs), { snapshot: s });
  const r = (it) => v.results.find((x) => x.seq === it.seq);
  assert.ok(r(i1).errors.some((e) => /bidAmount: .*10원 단위/.test(e)));
  assert.ok(r(i1).warnings.some((e) => /띄어쓰기/.test(e)));
  assert.ok(r(i2).errors.some((e) => e.startsWith('keyword:') && /최대/.test(e)));
  assert.ok(r(i2).errors.some((e) => /bidAmount: .*사이/.test(e)));
  assert.ok(r(i3).errors.some((e) => /# \. & - \+/.test(e)));
  assert.ok(r(i3).errors.some((e) => /PC·모바일 둘 다/.test(e)));
  assert.deepEqual(r(i4).errors, []);
  assert.ok(r(i5).errors.some((e) => /이미 등록됨 \(nkw-a001-01-1\)/.test(e)));
  assert.ok(r(i6).errors.some((e) => new RegExp(`묶음 #${i4.seq} 와 중복`).test(e)));
  assert.deepEqual(r(i7).errors, []);
  assert.ok(r(i7).warnings.some((e) => /띄어쓰기만 다름/.test(e)));
  assert.ok(r(i8).errors.some((e) => /숫자만/.test(e)));
  assert.equal(i9.fields.onOff, 'off', 'On/Off 는 소문자로');
  assert.ok(r(i9).errors.some((e) => /ID 형식/.test(e)));
  assert.ok(r(i9).warnings.some((e) => /등록키워드 마스터/.test(e)));

  // 그룹당 한도: 기존(지운 것 제외) + 추가
  const big = createSnapshot();
  big.adgroups.set(g, { adgroupId: g, adgroupType: '1', name: '큰 그룹' });
  for (let i = 0; i < LIMITS.KEYWORDS_PER_ADGROUP - 1; i++) big.keywords.set(`nkw-${i}`, { keywordId: `nkw-${i}`, adgroupId: g, keyword: `기존${i}`, delTm: '' });
  big.keywords.set('nkw-del', { keywordId: 'nkw-del', adgroupId: g, keyword: '지움', delTm: '2026-01-01T00:00:00Z' });
  const cs2 = createChangeset();
  addChange(cs2, 'keyword.create', { adgroupId: g, keyword: '새키워드' });
  assert.equal(validateAll(pending(cs2), { snapshot: big }).errorCount, 0, '한도까지는 된다');
  addChange(cs2, 'keyword.create', { adgroupId: g, keyword: '하나더' });
  const v2 = validateAll(pending(cs2), { snapshot: big });
  assert.equal(v2.errorCount, 2);
  assert.ok(v2.results[0].errors[0].includes(`키워드 한도 ${LIMITS.KEYWORDS_PER_ADGROUP}`));
});

test('내보내기: 키워드 3종 파일, 안내문 원문 + 열 순서, CP949', () => {
  const { s, book } = world();
  const cs = createChangeset();
  applyAction(cs, 'keyword.bid', candidates(s, book, 'keyword.bid', { text: '유리컵' }), { bidAmount: '+10%' });
  applyAction(cs, 'keyword.off', candidates(s, book, 'keyword.off', { text: '머그' }));
  applyAction(cs, 'keyword.create', candidates(s, book, 'keyword.create', { text: '머그' }), { keyword: '머그컵 세트', pcUrl: 'https://a.com' });
  assert.equal(validateAll(pending(cs), { snapshot: s }).errorCount, 0);
  const files = exportChanges(pending(cs), { now: new Date(2026, 9, 16, 9, 5) });
  assert.deepEqual(files.map((f) => f.name), [
    '파워링크_키워드 입찰가 수정_2026-10-16_0905.csv', '파워링크_키워드 On-Off 수정_2026-10-16_0905.csv', '파워링크_키워드 등록_2026-10-16_0905.csv']);
  const bid = decodeCp949(files[0].bytes).split('\r\n');
  assert.deepEqual(bid.slice(0, 6), [...BULK_TEMPLATES['pl.keyword.bid'].guideLines]);
  assert.equal(bid[6], 'grp-a001-01-1,nkw-a001-01-2,유리컵 세트,1350');
  assert.equal(decodeCp949(files[1].bytes).split('\r\n')[6], 'grp-a001-01-2,nkw-a001-01-4,머그컵,off');
  assert.equal(decodeCp949(files[2].bytes).split('\r\n')[6], 'grp-a001-01-2,머그컵 세트,https://a.com,https://a.com,');
});

test('되돌아오기: 새 키워드 ID 대조 → 태그, 입찰가·On/Off 값 비교, 키워드 마스터 없음, 사라진 키워드', () => {
  const { s: before } = world();
  const cs = createChangeset();
  addChange(cs, 'keyword.create', { adgroupId: 'grp-a001-01-1', keyword: '추석 선물', pcUrl: '', mobileUrl: '' }, { tags: ['프로모션:추석'] });
  addChange(cs, 'keyword.create', { adgroupId: 'grp-a001-01-1', keyword: '실패할 키워드' });
  addChange(cs, 'keyword.bid', { keywordId: 'nkw-a001-01-1', bidAmount: '550' });
  addChange(cs, 'keyword.bid', { keywordId: 'nkw-a001-01-2', bidAmount: '1350' });
  addChange(cs, 'keyword.onoff', { keywordId: 'nkw-a001-01-3', onOff: 'on' });
  const d = draftBatch(cs);
  markExported(cs, d.id, [{ name: 'x.csv', templateId: 'pl.keyword.bid', seqs: pending(cs).map((x) => x.seq) }], { at: '2026-10-16T01:00:00Z' });

  const after = createSnapshot({ takenAt: '2026-10-17T00:00:00Z' });
  for (const [k, v] of before.adgroups) after.adgroups.set(k, v);
  for (const [k, v] of before.keywords) if (k !== 'nkw-a001-01-4') after.keywords.set(k, v);
  after.keywords.set('nkw-a001-01-1', { ...before.keywords.get('nkw-a001-01-1'), bidAmount: '550' });
  after.keywords.set('nkw-a001-01-3', { ...before.keywords.get('nkw-a001-01-3'), onOff: '0' });
  after.keywords.set('nkw-a001-01-99', { keywordId: 'nkw-a001-01-99', adgroupId: 'grp-a001-01-1', keyword: '추석선물', bidAmount: '900', onOff: '0', delTm: '' });
  const book = createTagBook();
  const r = reconcile({ changeset: cs, snapshot: after, previous: before, tagBook: book, at: '2026-10-17T00:00:00Z' });
  assert.deepEqual(r.applied.map((x) => x.seq), [1, 3, 5]);
  assert.equal(cs.items[0].resultId, 'nkw-a001-01-99', '띄어쓰기가 달라도 같은 키워드로 본다');
  assert.deepEqual(tagsOf(book, 'nkw-a001-01-99'), ['프로모션:추석']);
  assert.deepEqual(r.unmatched.map((x) => x.seq), [2, 4]);
  assert.match(r.unmatched[1].why, /아직 1230원 \(바라던 값 1350원\)/);
  assert.deepEqual(r.vanished.filter((x) => x.kind === 'keyword').map((x) => x.id), ['nkw-a001-01-4']);
  assert.equal(r.unverifiable.length, 0);
  assert.equal(d.status, 'partial');

  // 키워드 마스터 없이 받은 보고서: 확인 못 함을 알려 주고, 사라짐으로 오해하지 않는다
  const cs2 = createChangeset();
  addChange(cs2, 'keyword.onoff', { keywordId: 'nkw-a001-01-1', onOff: 'off' });
  setStatus(cs2, [1], 'exported');
  const bare = createSnapshot();
  const r2 = reconcile({ changeset: cs2, snapshot: bare, previous: before });
  assert.match(r2.unmatched[0].why, /등록키워드 마스터/);
  assert.equal(r2.vanished.filter((x) => x.kind === 'keyword').length, 0);
});

test('다음에 받을 보고서: 확인 대기 묶음에 키워드 작업이 있으면 등록키워드 마스터', () => {
  const { s } = world();
  const p = createProject();
  adoptSnapshot(p, s);
  p.snapshot.files = [];
  addChange(p.changeset, 'keyword.onoff', { keywordId: 'nkw-a001-01-1', onOff: 'off' });
  assert.deepEqual(recommendedMasters(p).map((m) => m.type), ['Campaign', 'Adgroup'], '작성 중 묶음은 아직');
  markExported(p.changeset, draftBatch(p.changeset).id, [], { at: '2026-10-16T01:00:00Z' });
  const ms = recommendedMasters(p);
  assert.deepEqual(ms.map((m) => m.type), ['Campaign', 'Adgroup', 'Keyword']);
  assert.equal(ms[2].koName, '등록키워드 마스터');
});

test('묶음에 넣기 건수: 그룹 × 줄, 안 바뀌는 입찰가 제외, 틀린 입력이면 대상 수', () => {
  const { s, book } = world();
  const groups = candidates(s, book, 'keyword.create');
  assert.equal(countChanges('keyword.create', groups, { keyword: 'a\nb\nc' }), 6);
  const kws = candidates(s, book, 'keyword.bid');
  assert.equal(countChanges('keyword.bid', kws, { bidAmount: '-10%' }), 3);
  assert.equal(countChanges('keyword.bid', kws, { bidAmount: '?' }), 4);
  assert.equal(countChanges('keyword.off', candidates(s, book, 'keyword.off')), 3);
});
