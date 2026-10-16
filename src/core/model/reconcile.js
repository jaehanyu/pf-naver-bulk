// 되돌아오기: 업로드 뒤 받은 새 스냅샷과 변경 집합을 대조한다.
//  - 'ad.create' 는 광고그룹ID + 제목 + 설명 이 같은 새 소재를 찾아 그 ID에 태그를 붙이고 'applied' 로 표시
//  - 'ad.onoff' 는 해당 소재의 상태가 바뀌었으면 'applied'
//  - 'keyword.create' 는 광고그룹ID + 키워드 문구(대소문자·띄어쓰기 무시)가 같은 새 키워드를 찾아 태그를 붙이고 'applied'
//  - 'keyword.bid' / 'keyword.onoff' 는 새 스냅샷의 입찰가·상태가 바라던 값이면 'applied'
//  - 쇼핑 홍보문구는 마스터 보고서에 표가 없어 확인 불가 → 'exported' 그대로 두고 '확인 불가' 로 알린다
//  - 지난 스냅샷에 있던 ID가 새 스냅샷에서 사라졌거나 delTm 이 생겼으면 '사라짐' 목록에 올린다 (다른 사람이 화면에서 지운 경우)
import { addTags } from './tags.js';
import { refreshBatches, itemsOf } from './changeset.js';

const norm = (s) => String(s ?? '').replace(/\s+/g, ' ').trim();
const kwKey = (adgroupId, kw) => `${adgroupId}|${String(kw ?? '').toLowerCase().replace(/\s+/g, '')}`;
const NO_KEYWORDS = '키워드가 스냅샷에 없음 (등록키워드 마스터를 같이 받았는지 확인)';

export function reconcile({ changeset, snapshot, previous = null, tagBook = null, at = new Date().toISOString() }) {
  const applied = [], unmatched = [], unverifiable = [];
  // 새로 나타난 소재 색인: adgroupId|subject|description → [adId]
  const key = (a) => `${a.adgroupId}|${norm(a.subject)}|${norm(a.description)}`;
  const fresh = new Map();
  for (const a of snapshot.ads.values()) {
    if (a.delTm) continue;
    if (previous && previous.ads.has(a.adId)) continue; // 전부터 있던 것
    const k = key(a);
    if (!fresh.has(k)) fresh.set(k, []);
    fresh.get(k).push(a.adId);
  }
  // 새로 나타난 키워드 색인: adgroupId|키워드 → [keywordId]
  const keywords = snapshot.keywords ?? new Map();
  const freshKw = new Map();
  for (const k of keywords.values()) {
    if (k.delTm || previous?.keywords?.has(k.keywordId)) continue;
    const key2 = kwKey(k.adgroupId, k.keyword);
    if (!freshKw.has(key2)) freshKw.set(key2, []);
    freshKw.get(key2).push(k.keywordId);
  }
  const ok = (it, id) => { it.status = 'applied'; it.appliedAt = at; applied.push({ seq: it.seq, id }); };
  for (const it of changeset.items) {
    if (it.status !== 'exported') continue;
    if (it.op === 'ad.create') {
      const k = `${it.fields.adgroupId}|${norm(it.fields.subject)}|${norm(it.fields.description)}`;
      const ids = fresh.get(k);
      if (ids && ids.length) {
        const adId = ids.shift();
        it.status = 'applied'; it.appliedAt = at; it.resultId = adId;
        if (tagBook && it.tags.length) addTags(tagBook, adId, it.tags, { at });
        applied.push({ seq: it.seq, id: adId });
      } else unmatched.push({ seq: it.seq, why: '같은 그룹·제목·설명의 새 소재가 스냅샷에 없음 (검수 대기이거나 등록 실패)' });
    } else if (it.op === 'ad.onoff') {
      const a = snapshot.ads.get(it.fields.adId);
      const want = it.fields.onOff === 'off' ? '1' : '0';
      if (a && a.onOff === want) { it.status = 'applied'; it.appliedAt = at; applied.push({ seq: it.seq, id: a.adId }); }
      else unmatched.push({ seq: it.seq, why: a ? `상태가 아직 ${a.onOff === '1' ? 'OFF' : 'ON'}` : '소재가 스냅샷에 없음' });
    } else if (it.op === 'keyword.create') {
      const ids = freshKw.get(kwKey(it.fields.adgroupId, it.fields.keyword));
      if (ids && ids.length) {
        const id = ids.shift();
        it.resultId = id;
        if (tagBook && it.tags.length) addTags(tagBook, id, it.tags, { at });
        ok(it, id);
      } else unmatched.push({ seq: it.seq, why: keywords.size ? '같은 그룹·같은 문구의 새 키워드가 스냅샷에 없음 (검수 대기이거나 등록 실패)' : NO_KEYWORDS });
    } else if (it.op === 'keyword.onoff') {
      const k = keywords.get(it.fields.keywordId);
      const want = it.fields.onOff === 'off' ? '1' : '0';
      if (k && k.onOff === want) ok(it, k.keywordId);
      else unmatched.push({ seq: it.seq, why: k ? `상태가 아직 ${k.onOff === '1' ? 'OFF' : 'ON'}` : NO_KEYWORDS });
    } else if (it.op === 'keyword.bid') {
      const k = keywords.get(it.fields.keywordId);
      if (k && Number(k.bidAmount) === Number(it.fields.bidAmount)) ok(it, k.keywordId);
      else unmatched.push({ seq: it.seq, why: k ? `입찰가가 아직 ${k.bidAmount}원 (바라던 값 ${it.fields.bidAmount}원)` : NO_KEYWORDS });
    } else {
      unverifiable.push({ seq: it.seq, why: '홍보문구는 마스터 보고서에 없어 확인 불가. 광고시스템에서 확인 후 수동 완료' });
    }
  }
  // 사라진 ID (이전 스냅샷 대비)
  const vanished = [];
  if (previous) {
    for (const [id, a] of previous.ads) { const now = snapshot.ads.get(id); if (!now || (now.delTm && !a.delTm)) vanished.push({ id, kind: 'ad', name: a.subject }); }
    for (const [id, g] of previous.adgroups) { const now = snapshot.adgroups.get(id); if (!now || (now.delTm && !g.delTm)) vanished.push({ id, kind: 'adgroup', name: g.name }); }
    // 지난번에 키워드 마스터를 받았는데 이번에 안 받았으면 키워드는 비교하지 않는다 (전부 사라진 것처럼 보이므로)
    if (keywords.size) for (const [id, k] of previous.keywords ?? []) { const now = keywords.get(id); if (!now || (now.delTm && !k.delTm)) vanished.push({ id, kind: 'keyword', name: k.keyword }); }
    for (const [id, a] of previous.shoppingAds) { const now = snapshot.shoppingAds.get(id); if (!now || (now.delTm && !a.delTm)) vanished.push({ id, kind: 'shoppingAd', name: a.adProductName || a.productName }); }
  }
  refreshBatches(changeset, { at });
  // 묶음별 진행: [{ id, name, status, done, total }]
  const batches = changeset.batches.filter((b) => b.status !== 'draft' && (b.status !== 'applied' || b.closedAt === at)).map((b) => {
    const items = itemsOf(changeset, b.id);
    return { id: b.id, name: b.name, status: b.status, done: items.filter((x) => x.status === 'applied').length, total: items.length };
  });
  return { applied, unmatched, unverifiable, vanished, batches };
}

// 사용자가 광고시스템에서 확인한 뒤 수동으로 완료 처리
export function markApplied(changeset, seqs, at = new Date().toISOString()) {
  const set = new Set([].concat(seqs));
  for (const it of changeset.items) if (set.has(it.seq) && it.status === 'exported') { it.status = 'applied'; it.appliedAt = at; }
  return refreshBatches(changeset, { at });
}

// 묶음 전체를 수동 확인 완료
export function markBatchApplied(changeset, batchId, at = new Date().toISOString()) {
  return markApplied(changeset, itemsOf(changeset, batchId).map((x) => x.seq), at);
}
