// 1 가져오기: 마스터 보고서 TSV 를 넣어 스냅샷을 만든다. 채택하면 직전 스냅샷과 대조(되돌아오기)까지 한다.
import { readMasterFile } from '../../core/io/master.js';
import { createSnapshot, labelTagSuggestions } from '../../core/model/snapshot.js';
import { absorbSuggestions } from '../../core/model/tags.js';
import { reconcile } from '../../core/model/reconcile.js';
import { adoptSnapshot, serializeProject, deserializeProject, createProject, snapshotAgeHours } from '../../core/project.js';
import { SUPPORTED_MASTERS, MASTERS } from '../../core/schema/master/index.js';
import { clearProject } from '../db.js';
import { h, clear, fmtDate, fmtAge, downloadText, pickFiles, confirmDialog } from '../dom.js';

let staged = []; // { name, result?, error? }

export function renderImport(main, ctx) {
  const p = ctx.project;
  main.append(guideCard(p), stageCard(main, ctx), currentCard(p, ctx), projectCard(ctx));
}

function guideCard(p) {
  const prevDate = p.snapshot?.takenAt ? fmtDate(p.snapshot.takenAt).slice(0, 10) : null;
  return h('div', { class: 'card' },
    h('h2', {}, '광고주센터에서 받는 법'),
    h('ol', { class: 'steps' },
      h('li', {}, '보고서 > 대용량 다운로드 보고서 > ', h('b', {}, '광고 정보 일괄 다운로드'), ' 탭'),
      h('li', {}, '항목 선택: ', SUPPORTED_MASTERS.filter((k) => !['Keyword'].includes(k)).map((k) => MASTERS[k].koName).join(', ')),
      h('li', {}, prevDate ? `조회 기간을 ${prevDate} 이전으로 잡으면 그 뒤 삭제된 항목까지 내려와 변동을 잡을 수 있습니다` : '처음이면 현재 기준으로 생성 요청'),
      h('li', {}, '[생성 요청] 후 생성 완료되면 내려받아 아래에 넣기. ', h('b', {}, '엑셀로 열지 말 것'), ' (네이버 안내: 누락 가능)'),
    ));
}

function stageCard(main, ctx) {
  const card = h('div', { class: 'card' });
  const drop = h('div', { class: 'drop' }, '여기에 TSV 파일을 끌어다 놓거나 클릭해서 선택 (여러 개 가능)');
  drop.addEventListener('click', async () => addFiles(await pickFiles({ accept: '.tsv,.txt' })));
  drop.addEventListener('dragover', (e) => { e.preventDefault(); drop.classList.add('over'); });
  drop.addEventListener('dragleave', () => drop.classList.remove('over'));
  drop.addEventListener('drop', (e) => { e.preventDefault(); drop.classList.remove('over'); addFiles([...e.dataTransfer.files]); });
  const list = h('div');
  const actions = h('div', { class: 'row', style: { marginTop: '10px' } });

  async function addFiles(files) {
    for (const f of files) {
      try {
        const result = readMasterFile(new Uint8Array(await f.arrayBuffer()), { fileName: f.name });
        staged = staged.filter((s) => s.result?.type !== result.type);
        staged.push({ name: f.name, result });
      } catch (e) { staged.push({ name: f.name, error: e.message }); }
    }
    draw();
  }

  function draw() {
    clear(list); clear(actions);
    if (!staged.length) return;
    list.append(h('table', {},
      h('thead', {}, h('tr', {}, ['파일', '종류', '행', '인코딩', '상태'].map((t) => h('th', {}, t)))),
      h('tbody', {}, staged.map((s) => h('tr', { class: s.error ? 'err' : '' },
        h('td', { class: 'mono' }, s.name),
        h('td', {}, s.result?.koName ?? '-'),
        h('td', {}, s.result?.rowCount ?? '-'),
        h('td', {}, s.result?.encoding ?? '-'),
        h('td', { class: s.error ? 'err' : 'ok' }, s.error ?? '읽기 완료'),
      ))),
    ));
    const ok = staged.filter((s) => s.result);
    const types = new Set(ok.map((s) => s.result.type));
    const missing = ['Campaign', 'Adgroup'].filter((t) => !types.has(t));
    actions.append(
      h('button', { class: 'primary', disabled: !ok.length, onclick: () => adopt(ok.map((s) => s.result)) }, `스냅샷으로 채택 (${ok.length}개 파일)`),
      h('button', { class: 'ghost', onclick: () => { staged = []; draw(); } }, '비우기'),
      missing.length ? h('span', { class: 'warn' }, `${missing.map((t) => MASTERS[t].koName).join(', ')} 가 없으면 이름이 붙지 않습니다`) : null,
    );
  }

  function adopt(files) {
    const p = ctx.project;
    const snap = createSnapshot({ files });
    adoptSnapshot(p, snap);
    const added = absorbSuggestions(p.tagBook, labelTagSuggestions(snap));
    const r = reconcile({ changeset: p.changeset, snapshot: snap, previous: p.previousSnapshot, tagBook: p.tagBook });
    p.lastReconcile = { at: new Date().toISOString(), ...r };
    staged = [];
    ctx.save();
    ctx.toast(`스냅샷 채택: 캠페인 ${snap.campaigns.size}, 그룹 ${snap.adgroups.size}, 소재 ${snap.ads.size}, 쇼핑소재 ${snap.shoppingAds.size}` + (added ? `, 즐겨찾기 태그 ${added}건 흡수` : ''), 'ok', 6000);
    if (r.applied.length || r.unmatched.length || r.vanished.length) ctx.toast(`대조: 반영 확인 ${r.applied.length}, 미확인 ${r.unmatched.length}, 사라진 ID ${r.vanished.length} — 4 내보내기 탭에서 확인`, 'info', 8000);
    ctx.render();
  }

  card.append(h('h2', {}, '보고서 파일 넣기'), drop, list, actions);
  return card;
}

function currentCard(p, ctx) {
  const s = p.snapshot;
  if (!s) return h('div', { class: 'card' }, h('h2', {}, '현재 스냅샷'), h('p', { class: 'muted' }, '아직 없음. 위에서 파일을 넣고 채택하세요.'));
  const age = snapshotAgeHours(p);
  return h('div', { class: 'card' },
    h('h2', {}, '현재 스냅샷'),
    h('p', {}, `가져온 시각 ${fmtDate(s.takenAt)} (${fmtAge(age)}) · 계정 ${s.customerIds.join(', ')} · 스키마 ${s.schemaRevision}`),
    h('p', {}, `캠페인 ${s.campaigns.size} · 광고그룹 ${s.adgroups.size} · 파워링크 소재 ${s.ads.size} · 쇼핑 소재 ${s.shoppingAds.size} · 즐겨찾기 ${s.labels.size}`),
    h('details', {}, h('summary', {}, `파일 ${s.files.length}개`), h('ul', {}, s.files.map((f) => h('li', { class: 'mono' }, `${f.koName} · ${f.fileName} · ${f.rowCount}행 · ${f.encoding}`)))),
    p.previousSnapshot ? h('p', { class: 'muted' }, `직전 스냅샷: ${fmtDate(p.previousSnapshot.takenAt)}`) : null,
  );
}

function projectCard(ctx) {
  return h('div', { class: 'card' },
    h('h2', {}, '프로젝트 (스냅샷 + 태그 사전 + 변경 집합)'),
    h('p', { class: 'muted' }, '브라우저 안에 자동 저장됩니다. 다른 PC 로 옮기거나 백업하려면 파일로 내보내세요.'),
    h('div', { class: 'row' },
      h('button', { class: 'ghost', onclick: () => downloadText(`pf-naver-bulk_${new Date().toISOString().slice(0, 10)}.프로젝트.json`, JSON.stringify(serializeProject(ctx.project))) }, '프로젝트 파일로 내보내기'),
      h('button', { class: 'ghost', onclick: async () => {
        const [f] = await pickFiles({ multiple: false, accept: '.json' });
        if (!f) return;
        try { ctx.project = deserializeProject(JSON.parse(await f.text())); ctx.save(); ctx.toast('프로젝트 불러옴', 'ok'); ctx.render(); }
        catch (e) { ctx.toast(`불러오기 실패: ${e.message}`, 'error'); }
      } }, '프로젝트 파일 불러오기'),
      h('button', { class: 'ghost danger', onclick: async () => {
        if (!await confirmDialog('스냅샷·태그·변경 집합을 모두 지웁니다. 계속할까요?')) return;
        await clearProject(); ctx.project = createProject(); ctx.toast('초기화됨'); ctx.go('import');
      } }, '모두 지우기'),
    ));
}
