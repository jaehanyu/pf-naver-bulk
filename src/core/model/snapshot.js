// ④ 연결: 마스터 레코드 여러 묶음 → 하나의 스냅샷 (ID로 이름을 이어 붙인 계정 표).
// FAQ 가 말하는 "데이터베이스의 JOIN" 을 여기서 한다. 원본 레코드는 바꾸지 않고 '보기'를 더한다.
import { ON_OFF, INSPECT_STATUS, CAMPAIGN_TYPE, ADGROUP_TYPE, ADGROUP_TYPE_POWERLINK, ADGROUP_TYPE_SHOPPING_MALL } from '../schema/master/codes.js';
import { MASTER_SPEC_META } from '../schema/master/index.js';

export function createSnapshot({ takenAt = new Date().toISOString(), files = [] } = {}) {
  return {
    takenAt, schemaRevision: MASTER_SPEC_META.latest_revision, files: [],
    customerIds: [], campaigns: new Map(), adgroups: new Map(), keywords: new Map(), ads: new Map(), shoppingAds: new Map(),
    labels: new Map(), labelRefs: [],
    ...mergeFiles(files),
  };
}

function mergeFiles(files) {
  const s = { files: [], customerIds: [], campaigns: new Map(), adgroups: new Map(), keywords: new Map(), ads: new Map(), shoppingAds: new Map(), labels: new Map(), labelRefs: [] };
  for (const f of files) addFile(s, f);
  return s;
}

export function addFile(s, file) {
  const { type, records } = file;
  s.files.push({ type, koName: file.koName, fileName: file.fileName, rowCount: file.rowCount, encoding: file.encoding });
  for (const r of records) {
    if (r.customerId && !s.customerIds.includes(r.customerId)) s.customerIds.push(r.customerId);
    switch (type) {
      case 'Campaign': s.campaigns.set(r.campaignId, r); break;
      case 'Adgroup': s.adgroups.set(r.adgroupId, r); break;
      case 'Keyword': s.keywords.set(r.keywordId, r); break;
      case 'Ad': s.ads.set(r.adId, r); break;
      case 'ShoppingProduct': s.shoppingAds.set(r.adId, r); break;
      case 'Label': s.labels.set(r.labelId, r); break;
      case 'LabelRef': s.labelRefs.push(r); break;
      default: break;
    }
  }
  return s;
}

// ---- 보기(view): 이름·코드를 사람이 읽는 값으로 바꾼 행. 원본은 건드리지 않는다. ----

export function campaignView(s, campaignId) {
  const c = s.campaigns.get(campaignId);
  if (!c) return null;
  return { ...c, typeName: CAMPAIGN_TYPE[c.campaignType] ?? c.campaignType, onOffName: ON_OFF[c.onOff] ?? c.onOff, deleted: !!c.delTm };
}

export function adgroupView(s, adgroupId) {
  const g = s.adgroups.get(adgroupId);
  if (!g) return null;
  const c = s.campaigns.get(g.campaignId);
  return {
    ...g, campaignName: c?.name ?? '', campaignTypeName: c ? (CAMPAIGN_TYPE[c.campaignType] ?? c.campaignType) : '',
    typeName: ADGROUP_TYPE[g.adgroupType] ?? g.adgroupType, onOffName: ON_OFF[g.onOff] ?? g.onOff, deleted: !!g.delTm,
    isPowerlink: g.adgroupType === ADGROUP_TYPE_POWERLINK, isShoppingMall: g.adgroupType === ADGROUP_TYPE_SHOPPING_MALL,
  };
}

export function adView(s, adId) {
  const a = s.ads.get(adId);
  if (!a) return null;
  const g = adgroupView(s, a.adgroupId);
  return {
    ...a, adgroupName: g?.name ?? '', campaignId: g?.campaignId ?? '', campaignName: g?.campaignName ?? '',
    onOffName: ON_OFF[a.onOff] ?? a.onOff, inspectName: INSPECT_STATUS[a.inspectStatus] ?? a.inspectStatus, deleted: !!a.delTm,
  };
}

// 키워드: 실제로 쓰이는 입찰가(effectiveBid) = 그룹 기본 입찰가 사용이면 그룹 입찰가, 아니면 키워드 입찰가
export function keywordView(s, keywordId) {
  const k = s.keywords?.get(keywordId);
  if (!k) return null;
  const g = adgroupView(s, k.adgroupId);
  const usingGroupBid = k.usingAdgroupBid === '1';
  const effectiveBid = Number((usingGroupBid ? g?.bidAmount : k.bidAmount) || k.bidAmount) || 0;
  return {
    ...k, adgroupName: g?.name ?? '', campaignId: g?.campaignId ?? '', campaignName: g?.campaignName ?? '',
    onOffName: ON_OFF[k.onOff] ?? k.onOff, inspectName: INSPECT_STATUS[k.inspectStatus] ?? k.inspectStatus, deleted: !!k.delTm,
    usingGroupBid, effectiveBid,
  };
}

export function shoppingAdView(s, adId) {
  const a = s.shoppingAds.get(adId);
  if (!a) return null;
  const g = adgroupView(s, a.adgroupId);
  return {
    ...a, adgroupName: g?.name ?? '', campaignId: g?.campaignId ?? '', campaignName: g?.campaignName ?? '',
    onOffName: ON_OFF[a.onOff] ?? a.onOff, inspectName: INSPECT_STATUS[a.inspectStatus] ?? a.inspectStatus, deleted: !!a.delTm,
  };
}

export function listAdgroups(s) { return [...s.adgroups.keys()].map((id) => adgroupView(s, id)); }
export function listAds(s) { return [...s.ads.keys()].map((id) => adView(s, id)); }
export function listShoppingAds(s) { return [...s.shoppingAds.keys()].map((id) => shoppingAdView(s, id)); }
export function adsOfAdgroup(s, adgroupId) { return listAds(s).filter((a) => a.adgroupId === adgroupId); }
export function listKeywords(s) { return [...(s.keywords?.keys() ?? [])].map((id) => keywordView(s, id)); }
// 그룹별 키워드 원본 레코드 (검증의 그룹당 한도·중복 검사용. 보기 변환 없이 빠르게)
export function keywordsByAdgroup(s) {
  const m = new Map();
  for (const k of s.keywords?.values() ?? []) { if (!m.has(k.adgroupId)) m.set(k.adgroupId, []); m.get(k.adgroupId).push(k); }
  return m;
}

// 네이버 즐겨찾기(라벨)를 "라벨:이름" 태그 제안으로 바꾼다. 태그 사전이 흡수할 재료.
export function labelTagSuggestions(s) {
  const out = [];
  for (const ref of s.labelRefs) {
    const name = s.labels.get(ref.labelId)?.name;
    if (name) out.push({ id: ref.refId, tag: `라벨:${name}` });
  }
  return out;
}

// 저장용 직렬화 (Map → 배열)
export function serializeSnapshot(s) {
  return {
    takenAt: s.takenAt, schemaRevision: s.schemaRevision, files: s.files, customerIds: s.customerIds,
    campaigns: [...s.campaigns.values()], adgroups: [...s.adgroups.values()], keywords: [...(s.keywords?.values() ?? [])], ads: [...s.ads.values()],
    shoppingAds: [...s.shoppingAds.values()], labels: [...s.labels.values()], labelRefs: s.labelRefs,
  };
}

export function deserializeSnapshot(o) {
  const by = (arr, k) => new Map((arr ?? []).map((r) => [r[k], r]));
  return {
    takenAt: o.takenAt, schemaRevision: o.schemaRevision, files: o.files ?? [], customerIds: o.customerIds ?? [],
    campaigns: by(o.campaigns, 'campaignId'), adgroups: by(o.adgroups, 'adgroupId'), keywords: by(o.keywords, 'keywordId'), ads: by(o.ads, 'adId'),
    shoppingAds: by(o.shoppingAds, 'adId'), labels: by(o.labels, 'labelId'), labelRefs: o.labelRefs ?? [],
  };
}
