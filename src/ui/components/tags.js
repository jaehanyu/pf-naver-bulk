// 태그 관련 화면 부품: 태그 알약, 칩 필터, 키·값 입력(자동완성)
import { parseTag, tagIndex, tagKeys, tagValues, makeTag } from '../../core/model/tags.js';
import { h, clear } from '../dom.js';

// 태그 알약. inherited 면 흐리게(물려받은 태그), onRemove 가 있으면 × 버튼
export function tagPill(t, { onRemove = null, inherited = false } = {}) {
  const { key } = parseTag(t);
  const cls = ['tag', key === '라벨' ? 'label' : '', inherited ? 'inh' : ''].filter(Boolean).join(' ');
  return h('span', { class: cls, title: inherited ? '광고그룹·캠페인에서 물려받은 태그' : '' }, t,
    onRemove ? h('button', { title: '떼기', onclick: onRemove }, '×') : null);
}

export function tagCell(tags, { onRemove = null } = {}) {
  return [
    ...tags.own.map((t) => tagPill(t, { onRemove: onRemove ? () => onRemove(t) : null })),
    ...tags.inherited.map((t) => tagPill(t, { inherited: true })),
  ];
}

// 칩 필터: 칩을 누를 때마다 없음 → 포함(파랑) → 제외(빨강 줄) → 없음.
// state = { include: Set, exclude: Set }. 같은 키끼리는 "하나라도", 다른 키끼리는 "모두".
export function tagFilter(book, state, onChange) {
  const box = h('div', { class: 'chips' });
  const idx = tagIndex(book);
  if (!idx.size) {
    box.append(h('span', { class: 'muted' }, '아직 태그가 없습니다. "태그" 화면에서 먼저 붙이면 여기서 골라 쓸 수 있습니다.'));
    return box;
  }
  for (const [key, values] of [...idx].sort()) {
    const row = h('div', {}, h('span', { class: 'key' }, key));
    for (const [v, n] of [...values].sort()) {
      const tag = key === '(키 없음)' ? v : `${key}:${v}`;
      const cls = state.include.has(tag) ? 'chip in' : state.exclude.has(tag) ? 'chip out' : 'chip';
      row.append(h('span', { class: cls, title: '누를 때마다: 포함 → 제외 → 해제', onclick: () => {
        if (state.include.has(tag)) { state.include.delete(tag); state.exclude.add(tag); }
        else if (state.exclude.has(tag)) state.exclude.delete(tag);
        else state.include.add(tag);
        onChange();
      } }, `${v} ${n}`));
    }
    box.append(row);
  }
  if (state.include.size || state.exclude.size) {
    box.append(h('div', {}, h('button', { class: 'ghost', onclick: () => { state.include.clear(); state.exclude.clear(); onChange(); } }, '필터 모두 해제')));
  }
  return box;
}

let uid = 0;
// 키·값 입력. 기존 키와 그 키의 값을 자동완성으로 보여 줘서 오타로 태그가 갈라지지 않게 한다.
export function tagInput(book, { onSubmit, buttonLabel = '붙이기', keyValue = '', valueValue = '' } = {}) {
  const id = ++uid;
  const keyList = h('datalist', { id: `tag-keys-${id}` }, tagKeys(book).map((k) => h('option', { value: k })));
  const valList = h('datalist', { id: `tag-vals-${id}` });
  const keyInp = h('input', { type: 'text', list: `tag-keys-${id}`, placeholder: '키 (예: 프로모션)', value: keyValue, style: { minWidth: '140px' } });
  const valInp = h('input', { type: 'text', list: `tag-vals-${id}`, placeholder: '값 (예: 추석)', value: valueValue, style: { minWidth: '160px' } });
  const preview = h('span', { class: 'count' });
  const fillVals = () => {
    clear(valList);
    for (const v of tagValues(book, keyInp.value.trim())) valList.append(h('option', { value: v }));
    const t = makeTag(keyInp.value, valInp.value);
    preview.textContent = t ? `→ ${t}` : '';
  };
  keyInp.addEventListener('input', fillVals);
  valInp.addEventListener('input', fillVals);
  const submit = () => {
    const t = makeTag(keyInp.value, valInp.value);
    if (!t) return;
    onSubmit(t);
    valInp.value = ''; fillVals(); valInp.focus();
  };
  valInp.addEventListener('keydown', (e) => { if (e.key === 'Enter') submit(); });
  fillVals();
  return h('div', { class: 'row' }, keyList, valList, keyInp, h('span', {}, ':'), valInp, h('button', { class: 'primary', onclick: submit }, buttonLabel), preview);
}
