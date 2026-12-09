// 검증: 변경 집합 한 줄을 템플릿 스키마 규칙에 비춰 오류(업로드 실패할 것)와 경고(올라가지만 확인 권장)로 나눈다.
// 규칙의 숫자는 전부 스키마(columns)에서 온다. 여기엔 숫자가 없다.
import { BULK_TEMPLATES } from '../schema/bulk/index.js';
import { LIMITS } from '../config/limits.js';
import { adsOfAdgroup, keywordsByAdgroup } from '../model/snapshot.js';

// 네이버는 글자 종류와 무관하게 글자 수로 센다 (사양서: "regardless of character types")
export function charLen(s) { return [...String(s ?? '')].length; }

const URL_RE = /^https?:\/\/\S+$/i;

export function validateItem(item, { snapshot = null } = {}) {
  const t = BULK_TEMPLATES[item.templateId];
  const errors = [], warnings = [];
  const f = item.fields;
  for (const c of t.columns) {
    const v = f[c.key] ?? '';
    const label = c.key;
    if (c.required && v === '') { errors.push(`${label}: 필수`); continue; }
    if (v === '') continue;
    if (c.kind === 'id') {
      const ok = c.prefix instanceof RegExp ? c.prefix.test(v) : v.startsWith(c.prefix);
      if (!ok) errors.push(`${label}: ID 형식이 아님 (${v})`);
    }
    if (c.kind === 'url' && !URL_RE.test(v)) errors.push(`${label}: http:// 또는 https:// 로 시작해야 함`);
    if (c.kind === 'enum' && !c.values.includes(v.toLowerCase())) errors.push(`${label}: ${c.values.join('/')} 중 하나`);
    if (c.kind === 'bid') {
      if (!/^\d+$/.test(v)) errors.push(`${label}: 숫자만 (${v})`);
      else if (+v < c.min || +v > c.max) errors.push(`${label}: ${v}원, ${c.min}~${c.max}원 사이`);
      else if (+v % c.step) errors.push(`${label}: ${v}원, ${c.step}원 단위`);
    }
    if (c.kind === 'keyword') {
      if (!c.pattern.test(v)) errors.push(`${label}: ${c.patternNote} (${v})`);
      // 허용 문자 목록에 공백은 없다. 등록은 될 수 있어도 결과를 확인하도록 경고만
      if (t.opType === 'create' && /\s/.test(v)) warnings.push(`${label}: 띄어쓰기 포함 "${v}" (네이버 허용 문자 목록에 공백은 없음, 등록 결과 확인 권장)`);
    }
    const n = charLen(v);
    if (c.maxLen != null && n > c.maxLen) errors.push(`${label}: ${n}자, 최대 ${c.maxLen}자`);
    if (c.minLen != null && n < c.minLen) errors.push(`${label}: ${n}자, 최소 ${c.minLen}자`);
  }
  if (t.id === 'pl.ad.create') {
    const subs = (f.description.match(/<키워드>|<Keyword>/gi) || []).length;
    if (subs > LIMITS.AD_KEYWORD_SUBST_MAX) errors.push(`설명: 키워드 치환 ${subs}회, 최대 ${LIMITS.AD_KEYWORD_SUBST_MAX}회`);
    if (f.pcUrl && f.mobileUrl && f.pcUrl === f.mobileUrl) { /* 정상: URL 1개면 둘 다 같게 */ }
  }
  if (t.urlPair && !f.pcUrl !== !f.mobileUrl) errors.push('pcUrl·mobileUrl: URL 을 하나만 쓰더라도 PC·모바일 둘 다 넣어야 함');
  if (snapshot) {
    if (f.adgroupId && !snapshot.adgroups.has(f.adgroupId)) warnings.push(`광고그룹 ${f.adgroupId} 이 스냅샷에 없음 (새 그룹이거나 스냅샷이 낡음)`);
    if (f.adId && t.product === 'powerlink' && !snapshot.ads.has(f.adId)) warnings.push(`소재 ${f.adId} 가 스냅샷에 없음`);
    if (f.adId && t.product === 'shopping' && !snapshot.shoppingAds.has(f.adId)) warnings.push(`쇼핑 소재 ${f.adId} 가 스냅샷에 없음`);
    if (f.keywordId && !snapshot.keywords?.has(f.keywordId)) warnings.push(`키워드 ${f.keywordId} 가 스냅샷에 없음 (등록키워드 마스터를 받았는지 확인)`);
    if (f.ownerId && !snapshot.adgroups.has(f.ownerId) && !snapshot.shoppingAds.has(f.ownerId)) warnings.push(`${f.ownerId} 가 스냅샷에 없음`);
    const g = f.adgroupId && snapshot.adgroups.get(f.adgroupId);
    if (g && t.product === 'powerlink' && !/^1$/.test(g.adgroupType)) warnings.push(`광고그룹 ${g.name} 은 파워링크 유형이 아님`);
    if (g && t.product === 'shopping' && !/^2$/.test(g.adgroupType)) warnings.push(`광고그룹 ${g.name} 은 쇼핑몰 상품형이 아님`);
  }
  return { seq: item.seq, errors, warnings };
}

// 키워드 같음 비교: 대소문자 무시. 띄어쓰기만 다른 것은 따로 본다(경고)
const kwSame = (s) => String(s ?? '').trim().toLowerCase().replace(/\s+/g, ' ');
const kwLoose = (s) => kwSame(s).replace(/ /g, '');

// 키워드 추가: 그룹당 키워드 한도(스냅샷 기존 + 이번 추가), 같은 그룹 안 중복(이미 있는 것 + 묶음 안)
function checkKeywordAdds(items, snapshot, bySeq) {
  const t = BULK_TEMPLATES['pl.keyword.create'];
  const byGroup = new Map();
  for (const it of items) if (it.op === 'keyword.create') byGroup.set(it.fields.adgroupId, [...(byGroup.get(it.fields.adgroupId) ?? []), it]);
  if (!byGroup.size) return;
  const existingByGroup = snapshot ? keywordsByAdgroup(snapshot) : new Map();
  for (const [adgroupId, adds] of byGroup) {
    const existing = (existingByGroup.get(adgroupId) ?? []).filter((k) => !k.delTm);
    if (existing.length + adds.length > t.perAdgroupMax) {
      for (const it of adds) bySeq.get(it.seq).errors.push(`광고그룹 ${adgroupId}: 기존 ${existing.length} + 추가 ${adds.length} > 키워드 한도 ${t.perAdgroupMax}`);
    }
    const same = new Map(existing.map((k) => [kwSame(k.keyword), `이미 등록됨 (${k.keywordId})`]));
    const loose = new Map(existing.map((k) => [kwLoose(k.keyword), `이미 등록된 "${k.keyword}"`]));
    for (const it of adds) {
      const r = bySeq.get(it.seq);
      const kw = it.fields.keyword;
      if (same.has(kwSame(kw))) r.errors.push(`키워드 "${kw}": 같은 그룹에 ${same.get(kwSame(kw))}`);
      else if (loose.has(kwLoose(kw))) r.warnings.push(`키워드 "${kw}": 같은 그룹의 ${loose.get(kwLoose(kw))} 와 띄어쓰기만 다름`);
      if (!same.has(kwSame(kw))) same.set(kwSame(kw), `묶음 #${it.seq} 와 중복`);
      if (!loose.has(kwLoose(kw))) loose.set(kwLoose(kw), `묶음 #${it.seq} "${kw}"`);
    }
  }
}

// 묶음 검증: 개별 규칙 + 광고그룹당 소재·키워드 수 한도(스냅샷의 기존 + 이번 추가) + 키워드 중복
export function validateAll(items, { snapshot = null } = {}) {
  const results = items.map((it) => validateItem(it, { snapshot }));
  const bySeq = new Map(results.map((r) => [r.seq, r]));
  checkKeywordAdds(items, snapshot, bySeq);
  const adds = new Map();
  for (const it of items) if (it.op === 'ad.create') adds.set(it.fields.adgroupId, [...(adds.get(it.fields.adgroupId) ?? []), it.seq]);
  for (const [adgroupId, seqs] of adds) {
    const existing = snapshot ? adsOfAdgroup(snapshot, adgroupId).filter((a) => !a.deleted).length : 0;
    const max = BULK_TEMPLATES['pl.ad.create'].perAdgroupMax;
    if (existing + seqs.length > max) {
      for (const seq of seqs) bySeq.get(seq).errors.push(`광고그룹 ${adgroupId}: 기존 ${existing} + 추가 ${seqs.length} > 단일형 소재 한도 ${max}`);
    }
  }
  const errorCount = results.reduce((n, r) => n + r.errors.length, 0);
  const warningCount = results.reduce((n, r) => n + r.warnings.length, 0);
  return { results, errorCount, warningCount, ok: errorCount === 0 };
}
