// 할 일 목록: 사용자가 "무엇을 할지" 먼저 고르면, 그 일에 맞는 대상만 보여 주고 변경 집합에 쌓는다.
// 할 일 하나 = 대상 종류(target) + 대상 자격(eligible) + 입력 칸(fields) + 변경 만들기(build) + 문장(sentence)
// 입력 칸의 글자 수 규칙은 대량관리 스키마에서 가져온다. 여기에 숫자를 쓰지 않는다.
// 새 작업 유형(2차 키워드 등)은 이 표에 한 줄 추가하면 화면에 그대로 나타난다.
import { listAds, listAdgroups, listShoppingAds, campaignView } from './snapshot.js';
import { tagsOf, matchTagFilter } from './tags.js';
import { addChange, templateOf } from './changeset.js';
import { BULK_TEMPLATES } from '../schema/bulk/index.js';

// ---- 대상 종류 ----

export const TARGETS = Object.freeze({
  ad: { label: '파워링크 소재', unit: '소재', list: (s) => listAds(s).filter((a) => !a.deleted).map((a) => ({
    id: a.adId, adgroupId: a.adgroupId, campaignId: a.campaignId, campaign: a.campaignName, group: a.adgroupName,
    name: a.subject, detail: a.description, onOff: a.onOff, status: a.onOffName })) },
  plAdgroup: { label: '파워링크 광고그룹', unit: '광고그룹', list: (s) => listAdgroups(s).filter((g) => !g.deleted && g.isPowerlink).map((g) => ({
    id: g.adgroupId, adgroupId: g.adgroupId, campaignId: g.campaignId, campaign: g.campaignName, group: g.name,
    name: g.name, detail: g.typeName, onOff: g.onOff, status: g.onOffName })) },
  ssAdgroup: { label: '쇼핑 광고그룹', unit: '광고그룹', list: (s) => listAdgroups(s).filter((g) => !g.deleted && g.isShoppingMall).map((g) => ({
    id: g.adgroupId, adgroupId: g.adgroupId, campaignId: g.campaignId, campaign: g.campaignName, group: g.name,
    name: g.name, detail: g.typeName, onOff: g.onOff, status: g.onOffName })) },
  shoppingAd: { label: '쇼핑 상품 소재', unit: '상품 소재', list: (s) => listShoppingAds(s).filter((a) => !a.deleted).map((a) => ({
    id: a.adId, adgroupId: a.adgroupId, campaignId: a.campaignId, campaign: a.campaignName, group: a.adgroupName,
    name: a.adProductName || a.productName, detail: a.productName, onOff: a.onOff, status: a.onOffName })) },
});

// ---- 입력 칸: 스키마의 열 규칙을 그대로 물려받는다 ----

function field(op, key, label, extra = {}) {
  const col = BULK_TEMPLATES[templateOf(op)].columns.find((c) => c.key === key);
  if (!col) throw new Error(`${op} 에 ${key} 열이 없음`);
  return Object.freeze({ key, label, required: col.required, maxLen: col.maxLen ?? null, minLen: col.minLen ?? null, kind: col.kind ?? 'text', ...extra });
}

const AD_FIELDS = Object.freeze([
  field('ad.create', 'subject', '제목'),
  field('ad.create', 'description', '설명', { multiline: true, hint: '<키워드> 를 넣으면 검색어로 바뀝니다' }),
  field('ad.create', 'pcUrl', 'PC URL', { placeholder: 'https://' }),
  field('ad.create', 'mobileUrl', '모바일 URL', { required: false, placeholder: '비우면 PC URL 과 같게' }),
  field('ad.create', 'medicalNo', '의료광고 심의필 번호', { placeholder: '의료광고일 때만' }),
]);
const PROMO_FIELDS = (op) => Object.freeze([field(op, 'promo1', '추가 홍보문구1'), field(op, 'promo2', '추가 홍보문구2')]);

// 문장 재료: rows → { n, groups, campaigns }
function counts(rows) {
  return { n: rows.length, groups: new Set(rows.map((r) => r.adgroupId)).size, campaigns: new Set(rows.map((r) => r.campaignId)).size };
}
const where = (c) => (c.campaigns > 1 ? `캠페인 ${c.campaigns}개 · ` : '') + `광고그룹 ${c.groups}개`;

// ---- 할 일 ----

const DEFS = [
  { id: 'ad.off', product: '파워링크', label: '소재 끄기', op: 'ad.onoff', target: 'ad', fields: [],
    eligible: (r) => r.onOff !== '1', eligibleNote: '지금 켜져 있는 소재만 보입니다',
    build: (r) => ({ adgroupId: r.adgroupId, adId: r.id, onOff: 'off' }),
    sentence: (c) => `${where(c)}의 소재 ${c.n}개를 끕니다` },
  { id: 'ad.on', product: '파워링크', label: '소재 켜기', op: 'ad.onoff', target: 'ad', fields: [],
    eligible: (r) => r.onOff === '1', eligibleNote: '지금 꺼져 있는 소재만 보입니다',
    build: (r) => ({ adgroupId: r.adgroupId, adId: r.id, onOff: 'on' }),
    sentence: (c) => `${where(c)}의 소재 ${c.n}개를 켭니다` },
  { id: 'ad.create', product: '파워링크', label: '소재 추가', op: 'ad.create', target: 'plAdgroup', fields: AD_FIELDS, tagsForNew: true,
    eligible: () => true, eligibleNote: '고른 광고그룹마다 같은 소재가 1개씩 들어갑니다',
    build: (r, input) => ({ adgroupId: r.id, ...input, mobileUrl: (input.mobileUrl || '').trim() || input.pcUrl }),
    sentence: (c) => `${where(c)}에 소재를 1개씩, 모두 ${c.n}개 추가합니다` },
  { id: 'ss.groupPromo', product: '쇼핑검색', label: '그룹 홍보문구 추가', op: 'adgroupExt.create', target: 'ssAdgroup', fields: PROMO_FIELDS('adgroupExt.create'),
    eligible: () => true, eligibleNote: '쇼핑몰 상품형 광고그룹만 보입니다',
    build: (r, input) => ({ adgroupId: r.id, promo1: input.promo1, promo2: input.promo2 }),
    sentence: (c) => `광고그룹 ${c.n}개에 홍보문구를 추가합니다` },
  { id: 'ss.adPromo', product: '쇼핑검색', label: '상품 소재 홍보문구 추가', op: 'adExt.create', target: 'shoppingAd', fields: PROMO_FIELDS('adExt.create'),
    eligible: () => true, eligibleNote: '쇼핑몰 상품형 소재만 보입니다',
    build: (r, input) => ({ adId: r.id, promo1: input.promo1, promo2: input.promo2 }),
    sentence: (c) => `${where(c)}의 상품 소재 ${c.n}개에 홍보문구를 추가합니다` },
  { id: 'ss.groupPromoDelete', product: '쇼핑검색', label: '그룹 홍보문구 삭제', op: 'ext.delete', target: 'ssAdgroup', fields: [], danger: true,
    eligible: () => true, eligibleNote: '고른 광고그룹 아래 홍보문구가 모두 지워집니다',
    build: (r) => ({ ownerId: r.id }),
    sentence: (c) => `광고그룹 ${c.n}개의 홍보문구를 모두 삭제합니다` },
  { id: 'ss.adPromoDelete', product: '쇼핑검색', label: '상품 소재 홍보문구 삭제', op: 'ext.delete', target: 'shoppingAd', fields: [], danger: true,
    eligible: () => true, eligibleNote: '고른 상품 소재의 홍보문구가 모두 지워집니다',
    build: (r) => ({ ownerId: r.id }),
    sentence: (c) => `${where(c)}의 상품 소재 ${c.n}개 홍보문구를 모두 삭제합니다` },
];

export const ACTIONS = Object.freeze(Object.fromEntries(DEFS.map((d) => {
  if (!TARGETS[d.target]) throw new Error(`${d.id}: 대상 종류 ${d.target} 없음`);
  if (!templateOf(d.op)) throw new Error(`${d.id}: 작업 ${d.op} 의 템플릿 없음`);
  return [d.id, Object.freeze({ ...d, fields: Object.freeze([...d.fields]) })];
})));
export const ACTION_IDS = Object.freeze(DEFS.map((d) => d.id));
export function actionsByProduct() {
  const m = new Map();
  for (const d of DEFS) { if (!m.has(d.product)) m.set(d.product, []); m.get(d.product).push(ACTIONS[d.id]); }
  return m;
}

// ---- 태그 물려받기: 자기 태그 + 광고그룹 태그 + 캠페인 태그 ----

export function effectiveTags(book, row) {
  const own = tagsOf(book, row.id);
  const inherited = [];
  for (const pid of [row.adgroupId, row.campaignId]) {
    if (!pid || pid === row.id) continue;
    for (const t of tagsOf(book, pid)) if (!own.includes(t) && !inherited.includes(t)) inherited.push(t);
  }
  return { own, inherited, all: [...own, ...inherited] };
}

// ---- 후보: 할 일 자격 + 태그 칩 필터 + 글자 검색 ----

export function candidates(snapshot, book, actionId, { include = [], exclude = [], text = '' } = {}) {
  const a = ACTIONS[actionId];
  if (!a || !snapshot) return [];
  const q = String(text ?? '').trim().toLowerCase();
  return TARGETS[a.target].list(snapshot)
    .filter(a.eligible)
    .map((r) => ({ ...r, tags: effectiveTags(book, r) }))
    .filter((r) => matchTagFilter(r.tags.all, { include, exclude }))
    .filter((r) => !q || [r.name, r.group, r.campaign, r.detail, r.id].some((v) => String(v ?? '').toLowerCase().includes(q)));
}

// 미리보기 문장: "광고그룹 4개의 소재 8개를 끕니다"
export function describe(actionId, rows) {
  const a = ACTIONS[actionId];
  if (!a || !rows.length) return '';
  return a.sentence(counts(rows));
}

// 입력 칸 기본 검사 (비었는지만). 글자 수·형식은 validator 가 변경 집합 단계에서 본다.
export function missingFields(actionId, input = {}) {
  const a = ACTIONS[actionId];
  return a.fields.filter((f) => f.required && !String(input[f.key] ?? '').trim()).map((f) => f.label);
}

// 변경 집합에 쌓는다. 새로 생길 대상(소재 추가)에는 tags 가 붙어 되돌아오기 때 새 ID로 옮겨진다.
export function applyAction(cs, actionId, rows, input = {}, { tags = [], reason = '', at } = {}) {
  const a = ACTIONS[actionId];
  if (!a) throw new Error(`알 수 없는 할 일: ${actionId}`);
  const opts = { tags: a.tagsForNew ? tags : [], reason, ...(at ? { at } : {}) };
  return rows.map((r) => addChange(cs, a.op, a.build(r, input), opts));
}

// ---- 태그 화면용 대상: 캠페인·광고그룹(전 유형)·소재 ----

export const TAG_TARGETS = Object.freeze({
  campaign: { label: '캠페인', list: (s) => [...s.campaigns.keys()].map((id) => campaignView(s, id)).filter((c) => !c.deleted).map((c) => ({
    id: c.campaignId, campaignId: c.campaignId, campaign: c.name, group: '', name: c.name, detail: c.typeName, status: c.onOffName })) },
  adgroup: { label: '광고그룹', list: (s) => listAdgroups(s).filter((g) => !g.deleted).map((g) => ({
    id: g.adgroupId, adgroupId: g.adgroupId, campaignId: g.campaignId, campaign: g.campaignName, group: g.name, name: g.name, detail: g.typeName, status: g.onOffName })) },
  ad: TARGETS.ad,
  shoppingAd: TARGETS.shoppingAd,
});

export function tagCandidates(snapshot, book, kind, { include = [], exclude = [], text = '' } = {}) {
  const t = TAG_TARGETS[kind];
  if (!t || !snapshot) return [];
  const q = String(text ?? '').trim().toLowerCase();
  return t.list(snapshot)
    .map((r) => ({ ...r, tags: effectiveTags(book, r) }))
    .filter((r) => matchTagFilter(r.tags.all, { include, exclude }))
    .filter((r) => !q || [r.name, r.group, r.campaign, r.detail, r.id].some((v) => String(v ?? '').toLowerCase().includes(q)));
}

// ---- 변경 한 줄을 사람이 읽게: 대상 이름, 내용 ----

export function targetLabel(snapshot, item) {
  const f = item.fields;
  const s = snapshot;
  if (f.adId) return s?.ads.get(f.adId)?.subject ?? (s?.shoppingAds.get(f.adId)?.adProductName || s?.shoppingAds.get(f.adId)?.productName) ?? f.adId;
  if (f.ownerId) return s?.adgroups.get(f.ownerId)?.name ?? (s?.shoppingAds.get(f.ownerId)?.adProductName || s?.shoppingAds.get(f.ownerId)?.productName) ?? f.ownerId;
  if (f.adgroupId) return s?.adgroups.get(f.adgroupId)?.name ?? f.adgroupId;
  return '';
}

const ID_KEYS = new Set(['adgroupId', 'adId', 'ownerId']);
const FIELD_KO = { subject: '제목', description: '설명', pcUrl: 'PC', mobileUrl: '모바일', medicalNo: '심의필', onOff: '상태', promo1: '문구1', promo2: '문구2' };
export function itemContent(item) {
  return Object.entries(item.fields).filter(([k, v]) => v && !ID_KEYS.has(k)).map(([k, v]) => `${FIELD_KO[k] ?? k}: ${v}`).join(' · ');
}
