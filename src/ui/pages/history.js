// 기록: 내보낸 작업 묶음들. 묶음마다 진행 상황, 할 일 목록, 파일 다시 받기, 확인 완료.
import { itemsOf, summarize, BATCH_STATUS_KO, OP_KO } from '../../core/model/changeset.js';
import { markApplied, markBatchApplied } from '../../core/model/reconcile.js';
import { targetLabel, itemContent } from '../../core/model/actions.js';
import { exportChanges } from '../../core/io/exporter.js';
import { h, clear, fmtDate } from '../dom.js';
import { tagPill } from '../components/tags.js';
import { fileCards } from '../components/fileCards.js';

const ITEM_STATUS_KO = { pending: '작성 중', exported: '확인 대기', applied: '반영 확인', failed: '실패' };
const open = new Set();

export function renderHistory(main, ctx) {
  const p = ctx.project;
  const cs = p.changeset;
  if (ctx.params.batchId) open.add(ctx.params.batchId);
  const batches = cs.batches.filter((b) => b.status !== 'draft').slice().reverse();
  const card = h('div', { class: 'card' }, h('h2', {}, `작업 기록 (${batches.length}개 묶음)`));
  main.append(card);
  if (p.lastReconcile) {
    const r = p.lastReconcile;
    card.append(h('p', { class: 'muted' }, `마지막 대조 ${fmtDate(r.at)}: 반영 확인 ${r.applied.length} · 아직 안 보임 ${r.unmatched.length} · 보고서로 확인 불가 ${r.unverifiable.length}`));
  }
  if (!batches.length) { card.append(h('p', { class: 'muted' }, '아직 내보낸 작업이 없습니다.')); return; }

  for (const b of batches) {
    const box = h('div', { class: `batch${ctx.params.batchId === b.id ? ' focus' : ''}` });
    card.append(box);
    const draw = () => {
      clear(box);
      const items = itemsOf(cs, b.id);
      const done = items.filter((x) => x.status === 'applied').length;
      const isOpen = open.has(b.id);
      box.append(h('div', { class: 'row' },
        h('span', { class: `badge ${b.status}` }, BATCH_STATUS_KO[b.status]),
        h('b', {}, b.name || '(이름 없음)'),
        h('span', { class: 'muted' }, `${summarize(items)} · 내보낸 날 ${fmtDate(b.exportedAt)}`),
        h('span', {}, `확인 ${done}/${items.length}`),
        h('div', { style: { flex: 1 } }),
        h('button', { class: 'ghost', onclick: () => { isOpen ? open.delete(b.id) : open.add(b.id); draw(); } }, isOpen ? '접기' : '펼치기')));
      if (!isOpen) return;

      const filesBox = h('div');
      box.append(h('div', { class: 'row', style: { margin: '8px 0' } },
        h('button', { class: 'ghost', onclick: () => {
          clear(filesBox);
          try {
            const now = new Date(b.exportedAt);
            filesBox.append(fileCards(exportChanges(items, { now }), b.name, { now }));
          } catch (e) { ctx.toast(e.message, 'error'); }
        } }, '파일 다시 받기'),
        b.status !== 'applied' ? h('button', { class: 'ghost', onclick: () => {
          if (!window.confirm(`"${b.name}" 의 확인 안 된 ${items.length - done}건을 모두 완료로 표시합니다. 광고시스템에서 등록 완료를 확인했나요?`)) return;
          markBatchApplied(cs, b.id); ctx.save(); draw();
        } }, '묶음 전체 확인 완료') : null,
        h('span', { class: 'muted' }, b.status === 'applied' ? `완료 ${fmtDate(b.closedAt)}` : '보고서를 다시 가져오면 소재 추가·On/Off 는 자동으로 확인됩니다')), filesBox);
      box.append(h('div', { class: 'scroll', style: { maxHeight: '45vh' } }, h('table', {},
        h('thead', {}, h('tr', {}, ['#', '할 일', '대상', '내용', '상태', '새 ID', '태그', ''].map((x) => h('th', {}, x)))),
        h('tbody', {}, items.map((it) => h('tr', {},
          h('td', {}, it.seq), h('td', {}, OP_KO[it.op]), h('td', {}, targetLabel(p.snapshot, it)), h('td', { class: 'mono' }, itemContent(it)),
          h('td', { class: it.status === 'applied' ? 'ok' : 'warn' }, ITEM_STATUS_KO[it.status] ?? it.status),
          h('td', { class: 'mono' }, it.resultId ?? ''), h('td', {}, it.tags.map((t) => tagPill(t))),
          h('td', {}, it.status === 'exported' ? h('button', { class: 'ghost', onclick: () => { markApplied(cs, it.seq); ctx.save(); draw(); } }, '확인 완료') : null)))))));
    };
    draw();
  }
}
