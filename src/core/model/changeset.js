// 변경 집합: 스냅샷을 고치지 않고 "할 일" 을 한 줄씩 쌓는다. 내보내기의 유일한 입력.
// 한 줄 = { seq, op, templateId, fields, tags, reason, at, status }
//   op: 'ad.create' | 'ad.onoff' | 'adgroupExt.create' | 'adExt.create' | 'ext.delete'
//   status: 'pending'(아직 안 올림) | 'exported'(파일로 나감) | 'applied'(새 스냅샷에서 확인됨) | 'failed'
import { BULK_TEMPLATES } from '../schema/bulk/index.js';

const OP_TEMPLATE = Object.freeze({
  'ad.create': 'pl.ad.create',
  'ad.onoff': 'pl.ad.onoff',
  'adgroupExt.create': 'ss.adgroupExt.create',
  'adExt.create': 'ss.adExt.create',
  'ext.delete': 'ss.ext.delete',
});
export const OPS = Object.freeze(Object.keys(OP_TEMPLATE));
export const OP_KO = Object.freeze({
  'ad.create': '소재 추가', 'ad.onoff': '소재 On/Off', 'adgroupExt.create': '그룹 홍보문구 추가',
  'adExt.create': '소재 홍보문구 추가', 'ext.delete': '홍보문구 삭제',
});

export function createChangeset() {
  return { items: [], nextSeq: 1 };
}

export function addChange(cs, op, fields, { tags = [], reason = '', at = new Date().toISOString() } = {}) {
  const templateId = OP_TEMPLATE[op];
  if (!templateId) throw new Error(`알 수 없는 작업: ${op}`);
  const t = BULK_TEMPLATES[templateId];
  const clean = {};
  for (const c of t.columns) clean[c.key] = fields[c.key] == null ? '' : String(fields[c.key]).trim();
  if (op === 'ad.onoff') clean.onOff = clean.onOff.toLowerCase();
  const item = { seq: cs.nextSeq++, op, templateId, fields: clean, tags: [...new Set(tags)], reason, at, status: 'pending' };
  cs.items.push(item);
  return item;
}

export function removeChange(cs, seq) {
  const i = cs.items.findIndex((x) => x.seq === seq);
  if (i >= 0) cs.items.splice(i, 1);
  return cs;
}

export function setStatus(cs, seqs, status, extra = {}) {
  const set = new Set([].concat(seqs));
  for (const it of cs.items) if (set.has(it.seq)) Object.assign(it, { status }, extra);
  return cs;
}

export function pending(cs) { return cs.items.filter((x) => x.status === 'pending'); }
export function byTemplate(items) {
  const m = new Map();
  for (const it of items) { if (!m.has(it.templateId)) m.set(it.templateId, []); m.get(it.templateId).push(it); }
  return m;
}

// 요약: "소재 추가 4건, 소재 On/Off 3건"
export function summarize(items) {
  const counts = new Map();
  for (const it of items) counts.set(it.op, (counts.get(it.op) ?? 0) + 1);
  return [...counts].map(([op, n]) => `${OP_KO[op]} ${n}건`).join(', ') || '없음';
}

// 같은 소재 ID에 On/Off 가 두 번이면 뒤의 것만 남긴다 (사용자가 마음을 바꾼 경우)
export function dedupeOnOff(cs) {
  const last = new Map();
  for (const it of cs.items) if (it.op === 'ad.onoff' && it.status === 'pending') last.set(it.fields.adId, it.seq);
  cs.items = cs.items.filter((it) => !(it.op === 'ad.onoff' && it.status === 'pending') || last.get(it.fields.adId) === it.seq);
  return cs;
}

export function serializeChangeset(cs) { return { items: cs.items, nextSeq: cs.nextSeq }; }
export function deserializeChangeset(o) { return { items: [...(o?.items ?? [])], nextSeq: o?.nextSeq ?? ((o?.items?.length ?? 0) + 1) }; }
