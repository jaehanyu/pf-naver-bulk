// 작업: 할 일부터 고르고 → 그 일에 맞는 대상만 보고 → 미리보기 문장 확인 → 작업 묶음에 쌓고 → 이름 붙여 내보낸다.
import { ACTIONS, TARGETS, actionsByProduct, candidates, describe, applyAction, missingFields, inputProblems, countChanges, parseBidChange, parseKeywordLines, targetLabel, itemContent } from '../../core/model/actions.js';
import { draftBatch, renameBatch, itemsOf, removeChange, pending, markExported, dedupeUpdates, summarize, OP_KO } from '../../core/model/changeset.js';
import { exportChanges } from '../../core/io/exporter.js';
import { charLen } from '../../core/validate/validator.js';
import { h, clear } from '../dom.js';
import { tagPill, tagCell, tagFilter } from '../components/tags.js';
import { fileCards } from '../components/fileCards.js';

const ROW_LIMIT = 2000; // 표에 그리는 최대 행 (화면 속도용)
const view = { actionId: null, include: new Set(), exclude: new Set(), text: '', selected: new Set(), input: {}, newTags: null, result: null };

// 할 일을 바꾸면 선택·입력·이름 검색어는 비운다. 태그 칩은 같은 맥락("추석")으로 이어 작업하도록 유지한다.
function resetAction(actionId) {
  view.actionId = actionId; view.selected.clear(); view.input = {}; view.newTags = null; view.text = '';
}

export function renderWork(main, ctx) {
  const p = ctx.project;
  const cs = p.changeset;

  // ---- 방금 내보낸 결과 ----
  if (view.result) {
    const r = view.result;
    main.append(h('div', { class: 'card' },
      h('h2', {}, `"${r.name}" 묶음을 내보냈습니다`),
      h('p', {}, r.summary),
      fileCards(r.files, r.name, { now: r.now }),
      h('div', { class: 'next' },
        h('b', {}, '다음 할 일'),
        h('ol', { class: 'steps', style: { margin: '6px 0 0' } },
          h('li', {}, '위 파일을 광고시스템의 안내된 위치에 올리고 [등록하기]'),
          h('li', {}, '검수가 끝나 등록 완료가 되면, 보고서를 다시 받아 "보고서 가져오기" 에 넣기'),
          h('li', {}, '그러면 이 묶음이 자동으로 확인되고, 새로 생긴 소재·키워드에 태그가 붙습니다'))),
      h('div', { class: 'row', style: { marginTop: '10px' } },
        h('button', { class: 'ghost', onclick: () => { view.result = null; ctx.go('home'); } }, '홈으로'),
        h('button', { class: 'ghost', onclick: () => { view.result = null; ctx.render(); } }, '닫고 새 작업'))));
  }

  const batchCard = h('div', { class: 'card' });
  const addCard = h('div', { class: 'card' });
  const exportCard = h('div', { class: 'card' });
  main.append(batchCard, addCard, exportCard);

  // ---- 작업 묶음 (작성 중) ----
  const nameInp = h('input', { type: 'text', class: 'name', placeholder: '묶음 이름 (예: 추석 종료 10/16)', value: draftBatch(cs, { create: false })?.name ?? '' });
  nameInp.addEventListener('input', () => { renameBatch(cs, draftBatch(cs).id, nameInp.value); ctx.save(); drawExport(); });
  const batchList = h('div');

  function drawBatch() {
    clear(batchList);
    const d = draftBatch(cs, { create: false });
    const items = d ? itemsOf(cs, d.id) : [];
    if (!items.length) { batchList.append(h('p', { class: 'muted' }, '아직 할 일이 없습니다. 아래에서 할 일을 고르세요.')); return; }
    const v = ctx.validation();
    const bySeq = new Map(v.results.map((r) => [r.seq, r]));
    batchList.append(h('p', {}, `${summarize(items)} · 오류 ${v.errorCount} · 경고 ${v.warningCount}`));
    batchList.append(h('div', { class: 'scroll', style: { maxHeight: '40vh' } }, h('table', {},
      h('thead', {}, h('tr', {}, ['#', '할 일', '대상', '내용', '태그', '검증', ''].map((x) => h('th', {}, x)))),
      h('tbody', {}, items.map((it) => {
        const r = bySeq.get(it.seq);
        return h('tr', { class: r?.errors.length ? 'err' : '' },
          h('td', {}, it.seq), h('td', {}, OP_KO[it.op], it.fields.onOff ? ` (${it.fields.onOff})` : ''), h('td', {}, targetLabel(p.snapshot, it)),
          h('td', { class: 'mono' }, itemContent(it)), h('td', {}, it.tags.map((t) => tagPill(t))),
          h('td', {}, r?.errors.map((e) => h('div', { class: 'err' }, e)), r?.warnings.map((w) => h('div', { class: 'warn' }, w)), !r?.errors.length && !r?.warnings.length ? h('span', { class: 'ok' }, '통과') : null),
          h('td', {}, h('button', { class: 'ghost', onclick: () => { removeChange(cs, it.seq); ctx.save(); drawBatch(); drawExport(); } }, '빼기')));
      })))));
  }
  batchCard.append(h('h2', {}, '작업 묶음'), h('div', { class: 'row' }, nameInp, h('span', { class: 'muted' }, '이름은 기록과 내보낸 파일(ZIP) 이름에 쓰입니다')), batchList);

  // ---- 할 일 추가 ----
  function drawAdd() {
    clear(addCard);
    addCard.append(h('h2', {}, '할 일 추가'));
    const s1 = h('div', { class: 'acts' });
    for (const [product, acts] of actionsByProduct()) {
      s1.append(h('div', { class: 'row' }, h('span', { class: 'prod' }, product),
        acts.map((a) => h('button', { class: `act${a.danger ? ' danger' : ''}${view.actionId === a.id ? ' on' : ''}`, onclick: () => { resetAction(a.id); drawAdd(); } }, a.label))));
    }
    addCard.append(h('div', {}, h('h3', {}, h('span', { class: 'n' }, '1'), '무엇을 할까요'), s1));
    if (!view.actionId) return;
    const a = ACTIONS[view.actionId];

    // 2 대상
    const chipsBox = h('div');
    const info = h('span', { class: 'count' });
    const tableBox = h('div', { class: 'scroll' });
    const search = h('input', { type: 'text', placeholder: '이름·캠페인·ID 검색', value: view.text });
    search.addEventListener('input', () => { view.text = search.value; drawTargets(); });
    addCard.append(h('div', { class: 'step' },
      h('h3', {}, h('span', { class: 'n' }, '2'), `대상 고르기 · ${a.label}`),
      h('p', { class: 'muted' }, a.eligibleNote, '. 태그를 누르면 포함, 한 번 더 누르면 제외입니다.'),
      chipsBox, h('div', { class: 'row', style: { marginBottom: '8px' } }, search, info), tableBox));

    // 3 내용
    const s3 = a.fields.length || a.tagsForNew ? h('div', { class: 'step' }, h('h3', {}, h('span', { class: 'n' }, '3'), '내용 넣기')) : null;
    if (s3) {
      const grid = h('div', { class: 'grid2' });
      for (const f of a.fields) {
        const cnt = h('span', { class: 'count' });
        const title = h('span', {}, f.label, f.required ? ' *' : ' (선택)', ' ', cnt);
        // 입찰가 바꾸기: 방식(비율·금액) + 숫자 → '+10%' / '1200' 한 칸 값으로 합친다
        if (f.kind === 'bidChange') {
          const cur = parseBidChange(view.input[f.key]);
          const mode = h('select', {}, h('option', { value: 'pct' }, '비율로 올리기·내리기 (%)'), h('option', { value: 'set' }, '금액으로 정하기 (원)'));
          mode.value = cur?.mode ?? 'pct';
          const num = h('input', { type: 'number', value: cur ? String(cur.value) : '' });
          const upd = () => {
            const pct = mode.value === 'pct';
            num.placeholder = pct ? '예: 10 (올리기), -5 (내리기)' : `예: 1200 (${f.step}원 단위)`;
            num.step = pct ? '1' : String(f.step);
            const v = num.value.trim();
            view.input[f.key] = !v ? '' : pct ? `${v.startsWith('-') ? '' : '+'}${v}%` : v;
            const range = `${f.min.toLocaleString('ko-KR')}~${f.max.toLocaleString('ko-KR')}원`;
            cnt.textContent = pct ? `결과는 ${f.step}원 단위로 반올림, ${range} 안으로 맞춤` : range;
            drawPreview();
          };
          mode.addEventListener('change', upd); num.addEventListener('input', upd);
          grid.append(h('label', { class: 'field' }, title, h('div', { class: 'row' }, mode, num)));
          setTimeout(upd);
          continue;
        }
        const inp = f.multiline || f.kind === 'lines' ? h('textarea', { placeholder: f.hint ?? '', rows: f.kind === 'lines' ? 8 : null }) : h('input', { type: f.kind === 'url' ? 'url' : 'text', placeholder: f.placeholder ?? '' });
        inp.value = view.input[f.key] ?? '';
        const upd = () => {
          view.input[f.key] = inp.value;
          if (f.kind === 'lines') {
            // 여러 줄: 줄 수와, 글자 수를 넘는 줄 수
            const lines = parseKeywordLines(inp.value);
            const long = f.maxLen ? lines.filter((x) => charLen(x) > f.maxLen).length : 0;
            cnt.textContent = `${lines.length}개${long ? ` · ${f.maxLen}자 넘는 줄 ${long}개` : ''}`;
            cnt.className = 'count' + (long ? ' bad' : '');
          } else {
            const n = charLen(inp.value);
            cnt.textContent = f.maxLen ? `${n}/${f.maxLen}자${f.minLen ? ` (최소 ${f.minLen})` : ''}` : '';
            cnt.className = 'count' + ((f.maxLen && n > f.maxLen) || (f.minLen && n && n < f.minLen) ? ' bad' : '');
          }
          drawPreview();
        };
        inp.addEventListener('input', upd);
        grid.append(h('label', { class: 'field' }, title, inp));
        setTimeout(upd);
      }
      if (a.tagsForNew) {
        const tagsInp = h('input', { type: 'text', placeholder: '쉼표로 여러 개 (예: 프로모션:추석)' });
        tagsInp.value = view.newTags ?? [...view.include].join(', ');
        tagsInp.addEventListener('input', () => { view.newTags = tagsInp.value; });
        const unit = typeof a.tagsForNew === 'string' ? a.tagsForNew : '소재';
        grid.append(h('label', { class: 'field' }, h('span', {}, `새로 생길 ${unit}에 붙일 태그 (등록 확인 뒤 자동으로 붙음)`), tagsInp));
      }
      s3.append(grid);
      addCard.append(s3);
    }

    // 4 미리보기
    const pv = h('div');
    addCard.append(h('div', { class: 'step' }, h('h3', {}, h('span', { class: 'n' }, s3 ? '4' : '3'), '확인하고 묶음에 넣기'), pv));

    let rows = [];
    function drawTargets() {
      clear(chipsBox);
      chipsBox.append(tagFilter(p.tagBook, view, drawTargets));
      rows = candidates(p.snapshot, p.tagBook, view.actionId, { include: [...view.include], exclude: [...view.exclude], text: view.text });
      const ids = new Set(rows.map((r) => r.id));
      for (const id of [...view.selected]) if (!ids.has(id)) view.selected.delete(id);
      const allSel = rows.length > 0 && rows.every((r) => view.selected.has(r.id));
      const tgt = TARGETS[a.target];
      clear(tableBox);
      tableBox.append(h('table', {},
        h('thead', {}, h('tr', {},
          h('th', {}, h('input', { type: 'checkbox', checked: allSel, title: '보이는 것 모두', onchange: (e) => { for (const r of rows) e.target.checked ? view.selected.add(r.id) : view.selected.delete(r.id); drawTargets(); } })),
          ['캠페인', '광고그룹', a.target.endsWith('dgroup') ? '유형' : (tgt.nameLabel ?? '이름'), tgt.extra?.label, '상태', '태그'].filter(Boolean).map((x) => h('th', {}, x)))),
        h('tbody', {}, rows.slice(0, ROW_LIMIT).map((r) => h('tr', { class: view.selected.has(r.id) ? 'sel' : '' },
          h('td', {}, h('input', { type: 'checkbox', checked: view.selected.has(r.id), onchange: (e) => { e.target.checked ? view.selected.add(r.id) : view.selected.delete(r.id); drawTargets(); } })),
          h('td', {}, r.campaign), h('td', {}, r.group), h('td', { title: r.detail }, a.target.endsWith('dgroup') ? r.detail : r.name),
          tgt.extra ? h('td', {}, tgt.extra.get(r)) : null, h('td', {}, r.status), h('td', {}, tagCell(r.tags)))))));
      info.textContent = `${rows.length}개 해당${rows.length > ROW_LIMIT ? ` (앞 ${ROW_LIMIT}개만 표시)` : ''} · 선택 ${view.selected.size}개`;
      drawPreview();
    }

    function drawPreview() {
      clear(pv);
      const sel = rows.filter((r) => view.selected.has(r.id));
      if (!sel.length) { pv.append(h('p', { class: 'muted' }, '위 표에서 대상을 고르세요.')); return; }
      pv.append(h('div', { class: 'preview' }, describe(view.actionId, sel, view.input)));
      const miss = missingFields(view.actionId, view.input);
      const bad = inputProblems(view.actionId, view.input);
      if (miss.length) pv.append(h('p', { class: 'inline-err' }, `${miss.join(', ')} 을(를) 넣어 주세요`));
      for (const m of bad) pv.append(h('p', { class: 'inline-err' }, m));
      if (a.danger) pv.append(h('p', { class: 'warn' }, '되돌릴 수 없는 삭제입니다. 업로드 전에 한 번 더 확인하세요.'));
      pv.append(h('button', { class: 'primary', disabled: miss.length > 0 || bad.length > 0, onclick: () => {
        const tags = a.tagsForNew ? (view.newTags ?? [...view.include].join(',')).split(',').map((x) => x.trim()).filter(Boolean) : [];
        const added = applyAction(cs, view.actionId, sel, view.input, { tags });
        ctx.save();
        ctx.toast(`${added.length}건을 묶음에 넣었습니다`, 'ok');
        view.selected.clear();
        if (a.fields.length) { view.input = {}; view.newTags = null; drawAdd(); } else drawTargets();
        drawBatch(); drawExport();
      } }, `묶음에 넣기 (${countChanges(view.actionId, sel, view.input)}건)`));
    }

    drawTargets();
  }

  // ---- 내보내기 ----
  function drawExport() {
    clear(exportCard);
    exportCard.append(h('h2', {}, '내보내기'));
    const d = draftBatch(cs, { create: false });
    const items = d ? itemsOf(cs, d.id) : [];
    if (!items.length) { exportCard.append(h('p', { class: 'muted' }, '묶음에 할 일을 넣으면 여기서 파일로 만들 수 있습니다.')); return; }
    const v = ctx.validation();
    const problems = [];
    if (!d.name) problems.push('묶음 이름을 넣어 주세요 (맨 위)');
    if (v.errorCount) problems.push(`오류 ${v.errorCount}건을 고쳐 주세요 (묶음 표에서 빨간 줄)`);
    for (const m of problems) exportCard.append(h('p', { class: 'inline-err' }, m));
    exportCard.append(h('div', { class: 'row' },
      h('button', { class: 'primary', disabled: problems.length > 0, onclick: () => {
        dedupeUpdates(cs);
        const list = pending(cs).filter((x) => x.batchId === d.id);
        let files;
        try { files = exportChanges(list); } catch (e) { ctx.toast(e.message, 'error', 8000); return; }
        const now = new Date();
        markExported(cs, d.id, files, { at: now.toISOString() });
        ctx.save();
        view.result = { name: d.name, summary: summarize(list), files, now };
        resetAction(null);
        ctx.render();
      } }, '파일 만들기'),
      h('span', { class: 'muted' }, '작업 유형별로 파일이 나뉩니다. 만들고 나면 이 묶음은 "확인 대기" 로 넘어가고 더 고칠 수 없습니다.')));
  }

  drawBatch(); drawAdd(); drawExport();
}
