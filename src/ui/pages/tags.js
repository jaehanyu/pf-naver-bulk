// 태그: 캠페인·광고그룹·소재에 "키:값" 태그를 붙인다. 키와 값은 기존 것에서 자동완성된다.
// 캠페인·광고그룹에 붙인 태그는 그 아래가 물려받는다(흐린 점선 태그로 표시).
import { TAG_TARGETS, tagCandidates } from '../../core/model/actions.js';
import { addTags, removeTag } from '../../core/model/tags.js';
import { h, clear } from '../dom.js';
import { tagCell, tagFilter, tagInput } from '../components/tags.js';
import { creativeCell, CREATIVE_HEADER } from '../components/creatives.js';

const ROW_LIMIT = 2000;
const view = { kind: 'adgroup', text: '', include: new Set(), exclude: new Set(), selected: new Set() };

export function renderTags(main, ctx) {
  const p = ctx.project;
  const book = p.tagBook;
  const card = h('div', { class: 'card' });
  const chipsBox = h('div');
  const tableBox = h('div', { class: 'scroll' });
  const info = h('span', { class: 'count' });
  const inputBox = h('div');

  const kindSel = h('select', { onchange: (e) => { view.kind = e.target.value; view.selected.clear(); draw(); } },
    Object.entries(TAG_TARGETS).map(([k, t]) => h('option', { value: k, selected: k === view.kind }, t.label)));
  const search = h('input', { type: 'text', placeholder: '이름·캠페인·ID 검색', value: view.text });
  search.addEventListener('input', () => { view.text = search.value; draw(); });

  function drawInput() {
    clear(inputBox);
    inputBox.append(tagInput(book, { buttonLabel: '고른 항목에 붙이기', onSubmit: (tag) => {
      if (!view.selected.size) return ctx.toast('표에서 항목을 먼저 고르세요', 'warn');
      for (const id of view.selected) addTags(book, id, tag);
      ctx.save(); ctx.toast(`${view.selected.size}개에 "${tag}" 를 붙였습니다`, 'ok'); draw(); drawInput();
    } }));
  }

  function draw() {
    clear(chipsBox); chipsBox.append(tagFilter(book, view, draw));
    const rows = tagCandidates(p.snapshot, book, view.kind, { include: [...view.include], exclude: [...view.exclude], text: view.text });
    const allSel = rows.length > 0 && rows.every((r) => view.selected.has(r.id));
    clear(tableBox);
    tableBox.append(h('table', {},
      h('thead', {}, h('tr', {},
        h('th', {}, h('input', { type: 'checkbox', checked: allSel, onchange: (e) => { for (const r of rows) e.target.checked ? view.selected.add(r.id) : view.selected.delete(r.id); draw(); } })),
        ['캠페인', view.kind === 'campaign' ? '유형' : '광고그룹', CREATIVE_HEADER, '상태', '태그 (점선 = 물려받음)'].map((t) => h('th', {}, t)))),
      h('tbody', {}, rows.slice(0, ROW_LIMIT).map((r) => h('tr', { class: view.selected.has(r.id) ? 'sel' : '' },
        h('td', {}, h('input', { type: 'checkbox', checked: view.selected.has(r.id), onchange: (e) => { e.target.checked ? view.selected.add(r.id) : view.selected.delete(r.id); draw(); } })),
        h('td', {}, r.campaign), h('td', {}, view.kind === 'campaign' ? r.detail : r.group), h('td', {}, creativeCell(p.snapshot, r)), h('td', {}, r.status),
        h('td', {}, tagCell(r.tags, { onRemove: (t) => { removeTag(book, r.id, t); ctx.save(); draw(); } })))))));
    info.textContent = `${rows.length}개${rows.length > ROW_LIMIT ? ` (앞 ${ROW_LIMIT}개만 표시)` : ''} · 선택 ${view.selected.size}개`;
  }

  card.append(
    h('h2', {}, '태그 붙이기'),
    h('p', { class: 'muted' }, '캠페인이나 광고그룹에 붙이면 그 아래 소재가 물려받습니다. 보통은 광고그룹에 붙이는 것으로 충분합니다.'),
    h('div', { class: 'row' }, kindSel, search, info),
    chipsBox,
    h('div', { style: { margin: '10px 0' } }, inputBox),
    tableBox);
  main.append(card);
  draw(); drawInput();
}
