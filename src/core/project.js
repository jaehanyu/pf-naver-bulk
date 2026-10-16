// 프로젝트 = 도구의 기억 전부: 현재 스냅샷, 직전 스냅샷, 태그 사전, 변경 집합.
// 저장 형식(JSON)으로 바꾸고 되돌리는 일만 한다. 어디에 저장할지는 ui 가 정한다.
import { createSnapshot, serializeSnapshot, deserializeSnapshot } from './model/snapshot.js';
import { createTagBook, serializeTagBook, deserializeTagBook } from './model/tags.js';
import { createChangeset, serializeChangeset, deserializeChangeset } from './model/changeset.js';

export const PROJECT_FORMAT = 1;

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
  if (!o || o.format !== PROJECT_FORMAT) throw new Error(`알 수 없는 프로젝트 형식: ${o?.format}`);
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
  return (now - Date.parse(p.snapshot.takenAt)) / 3600000;
}

export { createSnapshot };
