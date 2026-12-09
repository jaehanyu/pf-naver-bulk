// 변경 집합: 스냅샷을 고치지 않고 "할 일" 을 한 줄씩 쌓는다. 내보내기의 유일한 입력.
// 할 일은 이름 붙은 "작업 묶음(batch)" 에 속한다. 작성 중인 묶음은 언제나 하나뿐이다.
//
// 할 일 = { seq, batchId, op, templateId, fields, tags, reason, at, status, exportedAt?, fileName?, appliedAt?, resultId? }
//   op: 'ad.create' | 'ad.onoff' | 'keyword.create' | 'keyword.bid' | 'keyword.onoff' | 'adgroupExt.create' | 'adExt.create' | 'ext.delete'
//   status: 'pending'(작성 중) → 'exported'(파일로 나감) → 'applied'(반영 확인)
// 묶음 = { id, name, status, createdAt, exportedAt?, closedAt?, files? }
//   status: 'draft'(작성 중) → 'exported'(확인 대기) → 'partial'(일부 확인) → 'applied'(완료)
import { BULK_TEMPLATES } from '../schema/bulk/index.js';

const OP_TEMPLATE = Object.freeze({
  'ad.create': 'pl.ad.create',
  'ad.onoff': 'pl.ad.onoff',
  'keyword.create': 'pl.keyword.create',
  'keyword.bid': 'pl.keyword.bid',
  'keyword.onoff': 'pl.keyword.onoff',
  'adgroupExt.create': 'ss.adgroupExt.create',
  'adExt.create': 'ss.adExt.create',
  'ext.delete': 'ss.ext.delete',
});
export const OPS = Object.freeze(Object.keys(OP_TEMPLATE));
export const OP_KO = Object.freeze({
  'ad.create': '소재 추가', 'ad.onoff': '소재 On/Off',
  'keyword.create': '키워드 추가', 'keyword.bid': '키워드 입찰가', 'keyword.onoff': '키워드 On/Off',
  'adgroupExt.create': '그룹 홍보문구 추가',
  'adExt.create': '소재 홍보문구 추가', 'ext.delete': '홍보문구 삭제',
});
export const BATCH_STATUS_KO = Object.freeze({ draft: '작성 중', exported: '확인 대기', partial: '일부 확인', applied: '완료' });

export function templateOf(op) { return OP_TEMPLATE[op] ?? null; }

export function createChangeset() {
  return { items: [], batches: [], nextSeq: 1, nextBatch: 1 };
}

// ---- 묶음 ----

export function draftBatch(cs, { create = true, at = new Date().toISOString() } = {}) {
  let b = cs.batches.find((x) => x.status === 'draft');
  if (!b && create) {
    b = { id: cs.nextBatch++, name: '', status: 'draft', createdAt: at };
    cs.batches.push(b);
  }
  return b ?? null;
}

export function renameBatch(cs, id, name) {
  const b = cs.batches.find((x) => x.id === id);
  if (b) b.name = String(name ?? '').trim();
  return b;
}

export function itemsOf(cs, batchId) { return cs.items.filter((x) => x.batchId === batchId); }
export function batchOf(cs, id) { return cs.batches.find((x) => x.id === id) ?? null; }

// 확인을 기다리는 묶음 (내보냈지만 아직 다 확인되지 않음)
export function awaitingBatches(cs) { return cs.batches.filter((b) => b.status === 'exported' || b.status === 'partial'); }

// 묶음을 '내보냄' 으로 닫는다. files = [{ name, templateId, seqs }]
export function markExported(cs, batchId, files, { at = new Date().toISOString() } = {}) {
  const b = batchOf(cs, batchId);
  if (!b) throw new Error(`묶음 없음: ${batchId}`);
  const fileOf = new Map();
  for (const f of files) for (const s of f.seqs) fileOf.set(s, f.name);
  for (const it of itemsOf(cs, batchId)) {
    if (it.status !== 'pending') continue;
    it.status = 'exported'; it.exportedAt = at; it.fileName = fileOf.get(it.seq) ?? '';
  }
  b.status = 'exported'; b.exportedAt = at;
  b.files = files.map((f) => ({ name: f.name, templateId: f.templateId, rows: f.seqs.length }));
  return b;
}

// 할 일 상태를 보고 묶음 상태를 다시 계산한다 (대조·수동 확인 뒤 호출)
export function refreshBatches(cs, { at = new Date().toISOString() } = {}) {
  for (const b of cs.batches) {
    if (b.status === 'draft') continue;
    const items = itemsOf(cs, b.id);
    const done = items.filter((x) => x.status === 'applied').length;
    if (items.length && done === items.length) { if (b.status !== 'applied') { b.status = 'applied'; b.closedAt = at; } }
    else b.status = done ? 'partial' : 'exported';
  }
  return cs;
}

// ---- 할 일 ----

export function addChange(cs, op, fields, { tags = [], reason = '', at = new Date().toISOString() } = {}) {
  const templateId = OP_TEMPLATE[op];
  if (!templateId) throw new Error(`알 수 없는 작업: ${op}`);
  const t = BULK_TEMPLATES[templateId];
  const clean = {};
  for (const c of t.columns) clean[c.key] = fields[c.key] == null ? '' : String(fields[c.key]).trim();
  if ('onOff' in clean) clean.onOff = clean.onOff.toLowerCase();
  const batch = draftBatch(cs, { at });
  const item = { seq: cs.nextSeq++, batchId: batch.id, op, templateId, fields: clean, tags: [...new Set(tags)], reason, at, status: 'pending' };
  cs.items.push(item);
  return item;
}

export function removeChange(cs, seq) {
  const i = cs.items.findIndex((x) => x.seq === seq && x.status === 'pending');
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

// 같은 대상에 같은 수정(On/Off, 입찰가)이 두 번이면 뒤의 것만 남긴다 (사용자가 마음을 바꾼 경우)
const UPDATE_TARGET = Object.freeze({ 'ad.onoff': 'adId', 'keyword.onoff': 'keywordId', 'keyword.bid': 'keywordId' });
export function dedupeUpdates(cs) {
  const k = (it) => `${it.op}|${it.fields[UPDATE_TARGET[it.op]]}`;
  const isUpd = (it) => it.status === 'pending' && it.op in UPDATE_TARGET;
  const last = new Map();
  for (const it of cs.items) if (isUpd(it)) last.set(k(it), it.seq);
  cs.items = cs.items.filter((it) => !isUpd(it) || last.get(k(it)) === it.seq);
  return cs;
}

export function serializeChangeset(cs) { return { items: cs.items, batches: cs.batches, nextSeq: cs.nextSeq, nextBatch: cs.nextBatch }; }

// 형식 1(묶음 없음)도 읽는다: 내보낸 기록은 '이전 기록' 묶음, 대기 중이던 것은 작성 중 묶음으로 옮긴다.
export function deserializeChangeset(o) {
  const items = [...(o?.items ?? [])].map((x) => ({ ...x }));
  const cs = { items, batches: [...(o?.batches ?? [])].map((b) => ({ ...b })), nextSeq: o?.nextSeq ?? (items.length + 1), nextBatch: o?.nextBatch ?? 1 };
  if (!o?.batches) {
    const old = items.filter((x) => x.status !== 'pending');
    if (old.length) {
      const b = { id: cs.nextBatch++, name: '이전 기록', status: 'exported', createdAt: old[0].at, exportedAt: old[0].exportedAt ?? old[0].at };
      cs.batches.push(b);
      for (const it of old) it.batchId = b.id;
    }
    const cur = items.filter((x) => x.status === 'pending');
    if (cur.length) { const d = draftBatch(cs, { at: cur[0].at }); for (const it of cur) it.batchId = d.id; }
    refreshBatches(cs);
  }
  return cs;
}
