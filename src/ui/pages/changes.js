// 3 변경: 태그로 대상을 고르고(그룹 태그는 소재가 물려받음) 할 일을 변경 집합에 쌓는다. 검증 결과를 바로 보여준다.
import { listAdgroups, listAds, listShoppingAds, adgroupView } from '../../core/model/snapshot.js';
import { tagsOf, matchTags } from '../../core/model/tags.js';
import { addChange, removeChange, pending, OP_KO } from '../../core/model/changeset.js';
import { charLen } from '../../core/validate/validator.js';
import { LIMITS } from '../../core/config/limits.js';
import { h, clear } from '../dom.js';
import { tagPill } from './tags.js';

const ENTITIES = [
  { id: 'ad', label: '파워링크 소재' },
  { id: 'plGroup', label: '파워링크 광고그룹 (소재 추가)' },
  { id: 'ssGroup', label: '쇼핑 광고그룹 (홍보문구)' },
  { id: 'shoppingAd', label: '쇼핑 소재 (홍보문구)' },
];
const view = { entity: 'ad', all: '', any: '', none: '', text: '', selected: new Set() };
const split = (s) => s.split(',').map((x) => x.trim()).filter(Boolean);

// 물려받은 태그: 자기 것 + 광고그룹 것 + 캠페인 것
function effectiveTags(book, snapshot, { id, adgroupId, campaignId }) {
  return [...new Set([...tagsOf(book, id), ...(adgroupId ? tagsOf(book, adgroupId) : []), ...(campaignId ? tagsOf(book, campaignId) : [])])];
}

function candidates(p, entity) {
  const s = p.snapshot, book = p.tagBook;
  let rows;
  if (entity === 'ad') rows = listAds(s).filter((a) => !a.deleted).map((a) => ({ id: a.adId, adgroupId: a.adgroupId, campaignId: a.campaignId, campaign: a.campaignName, group: a.adgroupName, name: a.subject, extra: a.description, status: a.onOffName }));
  else if (entity === 'plGroup') rows = listAdgroups(s).filter((g) => !g.deleted && g.isPowerlink).map((g) => ({ id: g.adgroupId, campaignId: g.campaignId, campaign: g.campaignName, group: g.name, name: g.name, extra: g.typeName, status: g.onOffName }));
  else if (entity === 'ssGroup') rows = listAdgroups(s).filter((g) => !g.deleted && g.isShoppingMall).map((g) => ({ id: g.adgroupId, campaignId: g.campaignId, campaign: g.campaignName, group: g.name, name: g.name, extra: g.typeName, status: g.onOffName }));
  else rows = listShoppingAds(s).filter((a) => !a.deleted).map((a) => ({ id: a.adId, adgroupId: a.adgroupId, campaignId: a.campaignId, campaign: a.campaignName, group: a.adgroupName, name: a.adProductName || a.productName, extra: a.productName, status: a.onOffName }));
  return rows.map((r) => ({ ...r, tags: effectiveTags(book, s, r) }));
}

export function renderChanges(main, ctx) {
  const p = ctx.project;
  const pick = h('div', { class: 'card' });
  const act = h('div', { class: 'card' });
  const list = h('div', { class: 'card' });
  main.append(pick, act, list);

  const entitySel = h('select', { onchange: (e) => { view.entity = e.target.value; view.selected.clear(); drawPick(); drawAct(); } }, ENTITIES.map((en) => h('option', { value: en.id, selected: en.id === view.entity }, en.label)));
  const allInp = h('input', { type: 'text', placeholder: '모두 포함 (예: 프로모션:추석)', value: view.all, oninput: (e) => { view.all = e.target.value; drawPick(); } });
  const anyInp = h('input', { type: 'text', placeholder: '하나라도 (쉼표로 여러 개)', value: view.any, oninput: (e) => { view.any = e.target.value; drawPick(); } });
  const noneInp = h('input', { type: 'text', placeholder: '제외', value: view.none, oninput: (e) => { view.none = e.target.value; drawPick(); } });
  const textInp = h('input', { type: 'text', placeholder: '이름 검색', value: view.text, oninput: (e) => { view.text = e.target.value; drawPick(); } });
  const tableBox = h('div', { class: 'scroll' });
  const info = h('span', { class: 'count' });
  pick.append(h('h2', {}, '대상 고르기'), h('div', { class: 'row' }, entitySel, allInp, anyInp, noneInp, textInp, info), tableBox);

  let rows = [];
  function drawPick() {
    clear(tableBox);
    const q = { all: split(view.all), any: split(view.any), none: split(view.none) };
    const t = view.text.trim().toLowerCase();
    rows = candidates(p, view.entity).filter((r) => matchTags(r.tags, q) && (!t || [r.name, r.group, r.campaign, r.extra].some((v) => String(v ?? '').toLowerCase().includes(t))));
    const allSel = rows.length && rows.every((r) => view.selected.has(r.id));
    tableBox.append(h('table', {},
      h('thead', {}, h('tr', {}, h('th', {}, h('input', { type: 'checkbox', checked: !!allSel, onchange: (e) => { for (const r of rows) e.target.checked ? view.selected.add(r.id) : view.selected.delete(r.id); drawPick(); drawAct(); } })),
        ['캠페인', '광고그룹', '이름', '상태', '태그(물려받음 포함)'].map((x) => h('th', {}, x)))),
      h('tbody', {}, rows.slice(0, 2000).map((r) => h('tr', { class: view.selected.has(r.id) ? 'sel' : '' },
        h('td', {}, h('input', { type: 'checkbox', checked: view.selected.has(r.id), onchange: (e) => { e.target.checked ? view.selected.add(r.id) : view.selected.delete(r.id); drawPick(); drawAct(); } })),
        h('td', {}, r.campaign), h('td', {}, r.group), h('td', { title: r.extra }, r.name), h('td', {}, r.status), h('td', {}, r.tags.map((x) => tagPill(x))),
      ))),
    ));
    const selectedVisible = rows.filter((r) => view.selected.has(r.id)).length;
    info.textContent = `${rows.length}건 일치 · 선택 ${selectedVisible}건`;
  }

  function selectedRows() { return rows.filter((r) => view.selected.has(r.id)); }
  function defaultTags() { return split(view.all); }
  function commit(n, label) { ctx.save(); ctx.toast(`${label} ${n}건을 변경 집합에 추가`, 'ok'); view.selected.clear(); drawPick(); drawAct(); drawList(); }

  function counter(inp, max, min = 0) {
    const c = h('span', { class: 'count' });
    const upd = () => { const n = charLen(inp.value); c.textContent = `${n}/${max}자`; c.className = 'count' + ((n > max || (min && n && n < min)) ? ' bad' : ''); };
    inp.addEventListener('input', upd); upd();
    return c;
  }

  function drawAct() {
    clear(act);
    const sel = selectedRows();
    act.append(h('h2', {}, `할 일 추가 (선택 ${sel.length}건)`));
    if (!sel.length) { act.append(h('p', { class: 'muted' }, '위에서 대상을 고르면 할 수 있는 일이 여기 나타납니다.')); return; }
    if (view.entity === 'ad') {
      act.append(h('div', { class: 'row' },
        h('button', { class: 'primary', onclick: () => { for (const r of sel) addChange(p.changeset, 'ad.onoff', { adgroupId: r.adgroupId, adId: r.id, onOff: 'off' }, { tags: defaultTags() }); commit(sel.length, '소재 Off'); } }, '선택 소재 Off'),
        h('button', { class: 'ghost', onclick: () => { for (const r of sel) addChange(p.changeset, 'ad.onoff', { adgroupId: r.adgroupId, adId: r.id, onOff: 'on' }, { tags: defaultTags() }); commit(sel.length, '소재 On'); } }, '선택 소재 On'),
      ));
    } else if (view.entity === 'plGroup') {
      const subject = h('input', { type: 'text', placeholder: '제목' });
      const desc = h('textarea', { placeholder: `설명 (${LIMITS.AD_DESCRIPTION_MIN}~${LIMITS.AD_DESCRIPTION_MAX}자). <키워드> 치환은 최대 ${LIMITS.AD_KEYWORD_SUBST_MAX}회` });
      const pcUrl = h('input', { type: 'url', placeholder: 'https://' });
      const moUrl = h('input', { type: 'url', placeholder: 'https:// (PC와 같으면 같은 값)' });
      const medical = h('input', { type: 'text', placeholder: '의료광고 심의필 번호 (해당 시)' });
      const tagsInp = h('input', { type: 'text', placeholder: '새 소재에 붙일 태그', value: defaultTags().join(', ') });
      const existing = sel.map((r) => ({ r, n: listAds(p.snapshot).filter((a) => a.adgroupId === r.id && !a.deleted).length }));
      act.append(
        h('p', { class: 'muted' }, `선택한 그룹 ${sel.length}개 각각에 같은 소재를 1개씩 추가합니다. 그룹당 단일형 소재는 최대 ${LIMITS.ADS_PER_ADGROUP_SINGLE}개. 현재: ${existing.map((x) => `${x.r.name} ${x.n}개`).join(', ')}`),
        h('div', { class: 'grid2' },
          h('label', { class: 'field' }, '제목 ', counter(subject, LIMITS.AD_SUBJECT_MAX), subject),
          h('label', { class: 'field' }, '설명 ', counter(desc, LIMITS.AD_DESCRIPTION_MAX, LIMITS.AD_DESCRIPTION_MIN), desc),
          h('label', { class: 'field' }, 'PC URL', pcUrl), h('label', { class: 'field' }, '모바일 URL', moUrl),
          h('label', { class: 'field' }, '심의필 번호', medical), h('label', { class: 'field' }, '태그', tagsInp)),
        h('div', { class: 'row', style: { marginTop: '10px' } }, h('button', { class: 'primary', onclick: () => {
          const mo = moUrl.value.trim() || pcUrl.value.trim();
          for (const r of sel) addChange(p.changeset, 'ad.create', { adgroupId: r.id, subject: subject.value, description: desc.value, pcUrl: pcUrl.value, mobileUrl: mo, medicalNo: medical.value }, { tags: split(tagsInp.value) });
          commit(sel.length, '소재 추가');
        } }, '선택 그룹에 소재 추가')),
      );
    } else {
      const isGroup = view.entity === 'ssGroup';
      const promo1 = h('input', { type: 'text', placeholder: '추가 홍보문구1 (필수)' });
      const promo2 = h('input', { type: 'text', placeholder: '추가 홍보문구2 (선택)' });
      const tagsInp = h('input', { type: 'text', placeholder: '붙일 태그', value: defaultTags().join(', ') });
      act.append(
        h('div', { class: 'grid2' },
          h('label', { class: 'field' }, '홍보문구1 ', counter(promo1, LIMITS.SHOPPING_PROMO1_MAX), promo1),
          h('label', { class: 'field' }, '홍보문구2 ', counter(promo2, LIMITS.SHOPPING_PROMO2_MAX), promo2),
          h('label', { class: 'field' }, '태그', tagsInp)),
        h('div', { class: 'row', style: { marginTop: '10px' } },
          h('button', { class: 'primary', onclick: () => {
            for (const r of sel) addChange(p.changeset, isGroup ? 'adgroupExt.create' : 'adExt.create', isGroup ? { adgroupId: r.id, promo1: promo1.value, promo2: promo2.value } : { adId: r.id, promo1: promo1.value, promo2: promo2.value }, { tags: split(tagsInp.value) });
            commit(sel.length, '홍보문구 추가');
          } }, isGroup ? '선택 그룹에 홍보문구 추가' : '선택 소재에 홍보문구 추가'),
          h('button', { class: 'ghost danger', onclick: () => {
            if (!window.confirm(`${sel.length}건의 홍보문구를 모두 삭제하는 변경을 추가합니다. 계속?`)) return;
            for (const r of sel) addChange(p.changeset, 'ext.delete', { ownerId: r.id }, { tags: split(tagsInp.value) });
            commit(sel.length, '홍보문구 삭제');
          } }, '홍보문구 삭제'),
        ),
        h('p', { class: 'muted' }, '홍보문구는 마스터 보고서에 없어서 등록 결과를 보고서로 확인할 수 없습니다. 올린 뒤 광고시스템에서 확인하고 4 내보내기 탭에서 "확인 완료" 를 누르세요.'),
      );
    }
  }

  function targetName(it) {
    const s = p.snapshot, f = it.fields;
    if (f.adId) return (s.ads.get(f.adId)?.subject) ?? (s.shoppingAds.get(f.adId)?.adProductName) ?? f.adId;
    if (f.adgroupId) return adgroupView(s, f.adgroupId)?.name ?? f.adgroupId;
    if (f.ownerId) return adgroupView(s, f.ownerId)?.name ?? s.shoppingAds.get(f.ownerId)?.adProductName ?? f.ownerId;
    return '';
  }

  function drawList() {
    clear(list);
    const items = pending(p.changeset);
    const v = ctx.validation();
    const bySeq = new Map(v.results.map((r) => [r.seq, r]));
    list.append(h('h2', {}, `변경 집합 (대기 ${items.length}건 · 오류 ${v.errorCount} · 경고 ${v.warningCount})`));
    if (!items.length) { list.append(h('p', { class: 'muted' }, '비어 있음')); return; }
    list.append(h('div', { class: 'scroll' }, h('table', {},
      h('thead', {}, h('tr', {}, ['#', '작업', '대상', '내용', '태그', '검증', ''].map((x) => h('th', {}, x)))),
      h('tbody', {}, items.map((it) => {
        const r = bySeq.get(it.seq);
        const content = Object.entries(it.fields).filter(([k, val]) => val && !['adgroupId', 'adId', 'ownerId'].includes(k)).map(([k, val]) => `${k}=${val}`).join(' · ');
        return h('tr', { class: r?.errors.length ? 'err' : '' },
          h('td', {}, it.seq), h('td', {}, OP_KO[it.op]), h('td', {}, targetName(it)), h('td', { class: 'mono' }, content),
          h('td', {}, it.tags.map((x) => tagPill(x))),
          h('td', {}, r?.errors.map((e) => h('div', { class: 'err' }, e)), r?.warnings.map((w) => h('div', { class: 'warn' }, w)), !r?.errors.length && !r?.warnings.length ? h('span', { class: 'ok' }, '통과') : null),
          h('td', {}, h('button', { class: 'ghost', onclick: () => { removeChange(p.changeset, it.seq); ctx.save(); drawList(); ctx.render(); } }, '지우기')),
        );
      })),
    )));
  }

  drawPick(); drawAct(); drawList();
}
