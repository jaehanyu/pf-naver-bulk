// 2 태그: 광고그룹·소재에 "키:값" 태그를 붙인다. 그룹에 붙인 태그는 그 아래 소재가 물려받는다(3 변경 에서 선택할 때).
import { listAdgroups, listAds, listShoppingAds } from '../../core/model/snapshot.js';
import { addTags, removeTag, tagsOf, tagIndex, parseTag } from '../../core/model/tags.js';
import { h, clear } from '../dom.js';

const ENTITIES = [
  { id: 'adgroup', label: '광고그룹', idKey: 'adgroupId' },
  { id: 'ad', label: '파워링크 소재', idKey: 'adId' },
  { id: 'shoppingAd', label: '쇼핑 소재', idKey: 'adId' },
];

const view = { entity: 'adgroup', text: '', tag: '', selected: new Set() };

function rowsFor(snapshot, entity) {
  if (entity === 'adgroup') return listAdgroups(snapshot).filter((g) => !g.deleted).map((g) => ({ id: g.adgroupId, campaign: g.campaignName, name: g.name, type: g.typeName, status: g.onOffName, extra: `${g.campaignTypeName}` }));
  if (entity === 'ad') return listAds(snapshot).filter((a) => !a.deleted).map((a) => ({ id: a.adId, campaign: a.campaignName, name: a.subject, type: a.adgroupName, status: a.onOffName, extra: a.description }));
  return listShoppingAds(snapshot).filter((a) => !a.deleted).map((a) => ({ id: a.adId, campaign: a.campaignName, name: a.adProductName || a.productName, type: a.adgroupName, status: a.onOffName, extra: a.productName }));
}

export function renderTags(main, ctx) {
  const p = ctx.project;
  const book = p.tagBook;
  const card = h('div', { class: 'card' });
  const tableBox = h('div', { class: 'scroll' });
  const indexBox = h('div', { class: 'card' });

  const entitySel = h('select', { onchange: (e) => { view.entity = e.target.value; view.selected.clear(); draw(); } }, ENTITIES.map((en) => h('option', { value: en.id, selected: en.id === view.entity }, en.label)));
  const textInp = h('input', { type: 'text', placeholder: '이름·캠페인·ID 검색', value: view.text, oninput: (e) => { view.text = e.target.value; draw(); } });
  const tagInp = h('input', { type: 'text', placeholder: '붙일 태그 (예: 프로모션:추석, 담당자:김)', style: { minWidth: '320px' } });
  const applyBtn = h('button', { class: 'primary', onclick: () => {
    const tags = tagInp.value.split(',').map((s) => s.trim()).filter(Boolean);
    if (!tags.length || !view.selected.size) return ctx.toast('태그와 대상을 먼저 고르세요', 'warn');
    for (const id of view.selected) addTags(book, id, tags);
    ctx.save(); ctx.toast(`${view.selected.size}건에 태그 ${tags.length}개 붙임`, 'ok'); tagInp.value = ''; draw();
  } }, '선택한 항목에 태그 붙이기');
  const selInfo = h('span', { class: 'count' });

  function draw() {
    clear(tableBox);
    const all = rowsFor(p.snapshot, view.entity);
    const q = view.text.trim().toLowerCase();
    const rows = all.filter((r) => {
      if (view.tag && !tagsOf(book, r.id).includes(view.tag)) return false;
      if (!q) return true;
      return [r.name, r.campaign, r.id, r.type, r.extra].some((v) => String(v ?? '').toLowerCase().includes(q));
    });
    const allSel = rows.length && rows.every((r) => view.selected.has(r.id));
    tableBox.append(h('table', {},
      h('thead', {}, h('tr', {},
        h('th', {}, h('input', { type: 'checkbox', checked: !!allSel, onchange: (e) => { for (const r of rows) e.target.checked ? view.selected.add(r.id) : view.selected.delete(r.id); draw(); } })),
        ['캠페인', view.entity === 'adgroup' ? '광고그룹' : '이름', view.entity === 'adgroup' ? '유형' : '광고그룹', '상태', '태그', 'ID'].map((t) => h('th', {}, t)))),
      h('tbody', {}, rows.slice(0, 2000).map((r) => h('tr', { class: view.selected.has(r.id) ? 'sel' : '' },
        h('td', {}, h('input', { type: 'checkbox', checked: view.selected.has(r.id), onchange: (e) => { e.target.checked ? view.selected.add(r.id) : view.selected.delete(r.id); draw(); } })),
        h('td', {}, r.campaign), h('td', { title: r.extra }, r.name), h('td', {}, r.type), h('td', {}, r.status),
        h('td', {}, tagsOf(book, r.id).map((t) => tagPill(t, () => { removeTag(book, r.id, t); ctx.save(); draw(); }))),
        h('td', { class: 'mono muted' }, r.id),
      ))),
    ));
    selInfo.textContent = `${rows.length}건 표시${rows.length > 2000 ? ' (앞 2000건만)' : ''} · 선택 ${view.selected.size}건` + (view.tag ? ` · 태그 필터 ${view.tag}` : '');
    drawIndex();
  }

  function drawIndex() {
    clear(indexBox);
    indexBox.append(h('h2', {}, '태그 사전'));
    const idx = tagIndex(book);
    if (!idx.size) { indexBox.append(h('p', { class: 'muted' }, '아직 태그가 없습니다. 위 표에서 항목을 고르고 태그를 붙이세요. 즐겨찾기(라벨)는 가져오기 때 "라벨:이름" 으로 자동 흡수됩니다.')); return; }
    if (view.tag) indexBox.append(h('p', {}, h('button', { class: 'ghost', onclick: () => { view.tag = ''; draw(); } }, `필터 해제: ${view.tag}`)));
    for (const [key, values] of [...idx].sort()) {
      indexBox.append(h('div', { style: { marginBottom: '6px' } }, h('b', {}, key, ' '),
        [...values].sort().map(([v, n]) => h('span', { class: `tag ${key === '라벨' ? 'label' : ''}`, style: { cursor: 'pointer' }, onclick: () => { view.tag = key === '(키 없음)' ? v : `${key}:${v}`; draw(); } }, `${v} (${n})`))));
    }
  }

  card.append(h('h2', {}, '태그 붙이기'), h('div', { class: 'row' }, entitySel, textInp, selInfo), h('div', { class: 'row', style: { margin: '10px 0' } }, tagInp, applyBtn), tableBox);
  main.append(card, indexBox);
  draw();
}

export function tagPill(t, onRemove) {
  const { key } = parseTag(t);
  return h('span', { class: `tag ${key === '라벨' ? 'label' : ''}` }, t, onRemove ? h('button', { title: '떼기', onclick: onRemove }, '×') : null);
}
