// 태그 사전: ID 하나에 태그 여러 개. 태그는 "키:값" 꼴 (예: 프로모션:추석, 담당자:김, 라벨:VIP).
// 스냅샷과 분리된 도구만의 기억이며, 되돌아오기(reconcile)가 새 ID에 태그를 써 넣는다.

export function createTagBook() {
  return { byId: new Map(), updatedAt: null };
}

export function parseTag(tag) {
  const s = String(tag).trim();
  const i = s.indexOf(':');
  return i > 0 ? { key: s.slice(0, i).trim(), value: s.slice(i + 1).trim(), tag: s } : { key: '', value: s, tag: s };
}

export function addTags(book, id, tags, { at = new Date().toISOString() } = {}) {
  if (!id) return book;
  const cur = book.byId.get(id) ?? { tags: [], note: '', at };
  for (const t of [].concat(tags)) {
    const tag = String(t).trim();
    if (tag && !cur.tags.includes(tag)) cur.tags.push(tag);
  }
  cur.at = at;
  book.byId.set(id, cur);
  book.updatedAt = at;
  return book;
}

export function removeTag(book, id, tag) {
  const cur = book.byId.get(id);
  if (!cur) return book;
  cur.tags = cur.tags.filter((t) => t !== tag);
  if (!cur.tags.length && !cur.note) book.byId.delete(id);
  return book;
}

export function setNote(book, id, note) {
  const cur = book.byId.get(id) ?? { tags: [], note: '', at: new Date().toISOString() };
  cur.note = String(note ?? '');
  book.byId.set(id, cur);
  return book;
}

export function tagsOf(book, id) { return book.byId.get(id)?.tags ?? []; }
export function noteOf(book, id) { return book.byId.get(id)?.note ?? ''; }

// 전체 태그 목록 (키별 값 묶음, 개수)
export function tagIndex(book) {
  const idx = new Map();
  for (const { tags } of book.byId.values()) {
    for (const t of tags) {
      const { key, value } = parseTag(t);
      const k = key || '(키 없음)';
      if (!idx.has(k)) idx.set(k, new Map());
      idx.get(k).set(value, (idx.get(k).get(value) ?? 0) + 1);
    }
  }
  return idx;
}

// 선택: 태그 조합으로 ID 고르기. query = { all: ['프로모션:추석'], any: ['채널:PC','채널:MO'], none: ['상태:보류'] }
export function matchTags(tags, query = {}) {
  const set = new Set(tags);
  const all = query.all ?? [], any = query.any ?? [], none = query.none ?? [];
  if (all.some((t) => !set.has(t))) return false;
  if (any.length && !any.some((t) => set.has(t))) return false;
  if (none.some((t) => set.has(t))) return false;
  return true;
}

export function selectIds(book, query) {
  const out = [];
  for (const [id, { tags }] of book.byId) if (matchTags(tags, query)) out.push(id);
  return out;
}

// 네이버 즐겨찾기(라벨) 제안 흡수: 이미 있으면 건너뜀
export function absorbSuggestions(book, suggestions) {
  let added = 0;
  for (const { id, tag } of suggestions) {
    if (!tagsOf(book, id).includes(tag)) { addTags(book, id, tag); added++; }
  }
  return added;
}

export function serializeTagBook(book) {
  return { updatedAt: book.updatedAt, entries: [...book.byId].map(([id, v]) => ({ id, ...v })) };
}

export function deserializeTagBook(o) {
  const book = createTagBook();
  book.updatedAt = o?.updatedAt ?? null;
  for (const e of o?.entries ?? []) book.byId.set(e.id, { tags: [...(e.tags ?? [])], note: e.note ?? '', at: e.at ?? null });
  return book;
}
