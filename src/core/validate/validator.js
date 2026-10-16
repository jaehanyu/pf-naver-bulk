// 검증: 변경 집합 한 줄을 템플릿 스키마 규칙에 비춰 오류(업로드 실패할 것)와 경고(올라가지만 확인 권장)로 나눈다.
// 규칙의 숫자는 전부 스키마(columns)에서 온다. 여기엔 숫자가 없다.
import { BULK_TEMPLATES } from '../schema/bulk/index.js';
import { LIMITS } from '../config/limits.js';
import { adsOfAdgroup } from '../model/snapshot.js';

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
    const n = charLen(v);
    if (c.maxLen != null && n > c.maxLen) errors.push(`${label}: ${n}자, 최대 ${c.maxLen}자`);
    if (c.minLen != null && n < c.minLen) errors.push(`${label}: ${n}자, 최소 ${c.minLen}자`);
  }
  if (t.id === 'pl.ad.create') {
    const subs = (f.description.match(/<키워드>|<Keyword>/gi) || []).length;
    if (subs > LIMITS.AD_KEYWORD_SUBST_MAX) errors.push(`설명: 키워드 치환 ${subs}회, 최대 ${LIMITS.AD_KEYWORD_SUBST_MAX}회`);
    if (f.pcUrl && f.mobileUrl && f.pcUrl === f.mobileUrl) { /* 정상: URL 1개면 둘 다 같게 */ }
  }
  if (snapshot) {
    if (f.adgroupId && !snapshot.adgroups.has(f.adgroupId)) warnings.push(`광고그룹 ${f.adgroupId} 이 스냅샷에 없음 (새 그룹이거나 스냅샷이 낡음)`);
    if (f.adId && t.product === 'powerlink' && !snapshot.ads.has(f.adId)) warnings.push(`소재 ${f.adId} 가 스냅샷에 없음`);
    if (f.adId && t.product === 'shopping' && !snapshot.shoppingAds.has(f.adId)) warnings.push(`쇼핑 소재 ${f.adId} 가 스냅샷에 없음`);
    if (f.ownerId && !snapshot.adgroups.has(f.ownerId) && !snapshot.shoppingAds.has(f.ownerId)) warnings.push(`${f.ownerId} 가 스냅샷에 없음`);
    const g = f.adgroupId && snapshot.adgroups.get(f.adgroupId);
    if (g && t.product === 'powerlink' && !/^1$/.test(g.adgroupType)) warnings.push(`광고그룹 ${g.name} 은 파워링크 유형이 아님`);
    if (g && t.product === 'shopping' && !/^2$/.test(g.adgroupType)) warnings.push(`광고그룹 ${g.name} 은 쇼핑몰 상품형이 아님`);
  }
  return { seq: item.seq, errors, warnings };
}

// 묶음 검증: 개별 규칙 + 광고그룹당 소재 수 한도(스냅샷의 기존 소재 + 이번 추가)
export function validateAll(items, { snapshot = null } = {}) {
  const results = items.map((it) => validateItem(it, { snapshot }));
  const bySeq = new Map(results.map((r) => [r.seq, r]));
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
