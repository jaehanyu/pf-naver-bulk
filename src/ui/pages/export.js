// 4 내보내기: 오류 0 이면 템플릿별 CSV(CP949)를 만들어 내려받고, 변경을 '내보냄' 으로 표시한다.
// 올린 뒤 새 보고서를 1 가져오기 에서 채택하면 대조 결과가 여기 나타난다.
import { exportChanges } from '../../core/io/exporter.js';
import { pending, setStatus, dedupeOnOff, summarize, OP_KO } from '../../core/model/changeset.js';
import { markApplied } from '../../core/model/reconcile.js';
import { BULK_TEMPLATES } from '../../core/schema/bulk/index.js';
import { h, clear, downloadBytes, fmtDate } from '../dom.js';
import { tagPill } from './tags.js';

export function renderExport(main, ctx) {
  const p = ctx.project;
  const top = h('div', { class: 'card' });
  const hist = h('div', { class: 'card' });
  const recon = h('div', { class: 'card' });
  main.append(top, recon, hist);

  function drawTop() {
    clear(top);
    dedupeOnOff(p.changeset);
    const items = pending(p.changeset);
    const v = ctx.validation();
    top.append(h('h2', {}, '파일 만들기'), h('p', {}, `대기 중: ${summarize(items)}`));
    if (v.errorCount) top.append(h('p', { class: 'err' }, `오류 ${v.errorCount}건이 있어 만들 수 없습니다. 3 변경 탭에서 고치세요.`));
    const btn = h('button', { class: 'primary', disabled: !items.length || v.errorCount > 0, onclick: () => {
      let files;
      try { files = exportChanges(items); }
      catch (e) { ctx.toast(e.message, 'error', 8000); return; }
      for (const f of files) downloadBytes(f.name, f.bytes);
      const at = new Date().toISOString();
      for (const f of files) setStatus(p.changeset, f.seqs, 'exported', { exportedAt: at, fileName: f.name });
      ctx.save();
      ctx.toast(`${files.length}개 파일 내려받음. 광고시스템에 올리세요.`, 'ok', 6000);
      ctx.render();
    } }, '템플릿 CSV 내려받기');
    top.append(h('div', { class: 'row' }, btn, h('span', { class: 'muted' }, `파일은 작업유형별로 나뉘고, ${BULK_TEMPLATES['pl.ad.onoff'].maxRows.toLocaleString()}행을 넘으면 자동 분할됩니다. 인코딩 CP949, 안내문 6행 포함.`)));
    top.append(h('h2', { style: { marginTop: '14px' } }, '업로드 순서'),
      h('ol', { class: 'steps' },
        h('li', {}, '광고시스템 > 도구 > 대량 관리 > 대량 등록/수정 > 캠페인 유형(파워링크 / 쇼핑검색) 선택'),
        h('li', {}, '작업유형을 파일 이름과 맞게 고르고 (예: "단일형 소재 등록") 파일 업로드 → 등록하기'),
        h('li', {}, '검수 대기 → 검수 완료 → 등록 완료 순으로 진행. 하루 안팎'),
        h('li', {}, '완료 후 광고 정보 일괄 다운로드를 다시 받아 1 가져오기 에서 채택 → 새 ID 에 태그가 자동으로 붙습니다'),
      ));
  }

  function drawRecon() {
    clear(recon);
    const r = p.lastReconcile;
    recon.append(h('h2', {}, '마지막 대조 결과'));
    if (!r) { recon.append(h('p', { class: 'muted' }, '아직 없음. 올린 뒤 새 보고서를 채택하면 여기 나타납니다.')); return; }
    recon.append(h('p', {}, `${fmtDate(r.at)} · 반영 확인 ${r.applied.length} · 미확인 ${r.unmatched.length} · 확인 불가 ${r.unverifiable.length} · 사라진 ID ${r.vanished.length}`));
    if (r.unmatched.length) recon.append(h('ul', {}, r.unmatched.map((u) => h('li', { class: 'warn' }, `변경 ${u.seq}: ${u.why}`))));
    if (r.vanished.length) recon.append(h('details', {}, h('summary', {}, `사라진 ID ${r.vanished.length}건 (다른 사람이 지웠거나 삭제됨)`), h('ul', {}, r.vanished.map((x) => h('li', { class: 'mono' }, `${x.kind} ${x.id} ${x.name ?? ''}`)))));
  }

  function drawHist() {
    clear(hist);
    const items = p.changeset.items.filter((x) => x.status !== 'pending').slice().reverse();
    hist.append(h('h2', {}, `내보낸 기록 (${items.length}건)`));
    if (!items.length) { hist.append(h('p', { class: 'muted' }, '비어 있음')); return; }
    const exported = items.filter((x) => x.status === 'exported');
    if (exported.length) hist.append(h('div', { class: 'row', style: { marginBottom: '8px' } },
      h('button', { class: 'ghost', onclick: () => { markApplied(p.changeset, exported.map((x) => x.seq)); ctx.save(); drawHist(); } }, `내보낸 ${exported.length}건 모두 확인 완료로 표시`),
      h('span', { class: 'muted' }, '광고시스템에서 등록 완료를 확인했을 때만')));
    hist.append(h('div', { class: 'scroll' }, h('table', {},
      h('thead', {}, h('tr', {}, ['#', '작업', '대상 ID', '결과 ID', '상태', '파일', '태그', ''].map((x) => h('th', {}, x)))),
      h('tbody', {}, items.map((it) => h('tr', {},
        h('td', {}, it.seq), h('td', {}, OP_KO[it.op]), h('td', { class: 'mono' }, it.fields.adId || it.fields.adgroupId || it.fields.ownerId || ''),
        h('td', { class: 'mono' }, it.resultId ?? ''),
        h('td', { class: it.status === 'applied' ? 'ok' : it.status === 'failed' ? 'err' : 'warn' }, { exported: '내보냄', applied: '반영 확인', failed: '실패' }[it.status] ?? it.status),
        h('td', { class: 'mono muted' }, it.fileName ?? ''), h('td', {}, it.tags.map((x) => tagPill(x))),
        h('td', {}, it.status === 'exported' ? h('button', { class: 'ghost', onclick: () => { markApplied(p.changeset, it.seq); ctx.save(); drawHist(); } }, '확인 완료') : null),
      ))),
    )));
  }

  drawTop(); drawRecon(); drawHist();
}
