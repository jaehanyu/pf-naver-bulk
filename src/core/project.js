// 프로젝트 = 도구의 기억 전부: 현재 스냅샷, 직전 스냅샷, 태그 사전, 변경 집합(작업 묶음 포함).
// 저장 형식(JSON)으로 바꾸고 되돌리는 일, 그리고 홈 화면이 보여 줄 상태 요약을 만든다. 어디에 저장할지는 ui 가 정한다.
import { createSnapshot, serializeSnapshot, deserializeSnapshot } from './model/snapshot.js';
import { createTagBook, serializeTagBook, deserializeTagBook } from './model/tags.js';
import { createChangeset, serializeChangeset, deserializeChangeset, draftBatch, awaitingBatches, itemsOf, summarize } from './model/changeset.js';
import { MASTERS } from './schema/master/index.js';
import { LIMITS } from './config/limits.js';

export const PROJECT_FORMAT = 2;
const READABLE_FORMATS = [1, 2]; // 1: 작업 묶음 이전 형식 (읽을 때 묶음으로 옮김)
const HOUR = 36e5;

export function createProject() {
  return { format: PROJECT_FORMAT, snapshot: null, previousSnapshot: null, tagBook: createTagBook(), changeset: createChangeset(), lastReconcile: null, savedAt: null };
}

export function serializeProject(p) {
  return {
    format: PROJECT_FORMAT, savedAt: new Date().toISOString(),
    snapshot: p.snapshot ? serializeSnapshot(p.snapshot) : null,
    previousSnapshot: p.previousSnapshot ? serializeSnapshot(p.previousSnapshot) : null,
    tagBook: serializeTagBook(p.tagBook), changeset: serializeChangeset(p.changeset), lastReconcile: p.lastReconcile,
  };
}

export function deserializeProject(o) {
  if (!o || !READABLE_FORMATS.includes(o.format)) throw new Error(`알 수 없는 프로젝트 형식: ${o?.format}`);
  return {
    format: PROJECT_FORMAT, savedAt: o.savedAt ?? null,
    snapshot: o.snapshot ? deserializeSnapshot(o.snapshot) : null,
    previousSnapshot: o.previousSnapshot ? deserializeSnapshot(o.previousSnapshot) : null,
    tagBook: deserializeTagBook(o.tagBook), changeset: deserializeChangeset(o.changeset), lastReconcile: o.lastReconcile ?? null,
  };
}

// 새 스냅샷 채택: 현재 → 직전으로 밀고 새 것을 현재로
export function adoptSnapshot(p, snapshot) {
  p.previousSnapshot = p.snapshot;
  p.snapshot = snapshot;
  return p;
}

export function snapshotAgeHours(p, now = Date.now()) {
  if (!p.snapshot?.takenAt) return null;
  return (now - Date.parse(p.snapshot.takenAt)) / HOUR;
}

// 다음에 받을 보고서: 기본(캠페인·광고그룹) + 지난번에 받은 종류 + 확인 대기 묶음에 필요한 종류
export function recommendedMasters(p) {
  const types = new Set(['Campaign', 'Adgroup']);
  for (const f of p.snapshot?.files ?? []) types.add(f.type);
  for (const b of awaitingBatches(p.changeset)) for (const it of itemsOf(p.changeset, b.id)) {
    if (it.op.startsWith('ad.')) types.add('Ad');
    else if (it.op.startsWith('keyword.')) types.add('Keyword');
    else types.add('ShoppingProduct');
  }
  const order = ['Campaign', 'Adgroup', 'Keyword', 'Ad', 'ShoppingProduct', 'Label', 'LabelRef'];
  return order.filter((t) => types.has(t)).map((t) => ({ type: t, koName: MASTERS[t].koName }));
}

// 홈 화면 상태 요약
export function projectStatus(p, now = Date.now()) {
  const age = snapshotAgeHours(p, now);
  const draft = draftBatch(p.changeset, { create: false });
  const draftItems = draft ? itemsOf(p.changeset, draft.id) : [];
  const awaiting = awaitingBatches(p.changeset).map((b) => {
    const items = itemsOf(p.changeset, b.id);
    const exportedAt = Date.parse(b.exportedAt ?? b.createdAt);
    return {
      id: b.id, name: b.name || '(이름 없음)', status: b.status, exportedAt: b.exportedAt,
      days: Math.floor((now - exportedAt) / (HOUR * 24)), total: items.length,
      done: items.filter((x) => x.status === 'applied').length, summary: summarize(items),
      // 내보낸 뒤에 받은 스냅샷이 아직 없으면 "보고서 다시 받기" 가 다음 할 일
      needsReport: !p.snapshot || Date.parse(p.snapshot.takenAt) < exportedAt,
    };
  });
  return {
    hasSnapshot: !!p.snapshot,
    snapshotAgeHours: age,
    snapshotStale: age != null && age > LIMITS.SNAPSHOT_STALE_HOURS,
    draft: draft && draftItems.length ? { id: draft.id, name: draft.name, count: draftItems.length, summary: summarize(draftItems) } : null,
    awaiting,
    nextDownload: { masters: recommendedMasters(p), since: p.snapshot?.takenAt ?? null },
  };
}

export { createSnapshot };
