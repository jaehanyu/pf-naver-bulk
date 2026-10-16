// 보고서 가져오기: 마스터 보고서 TSV 를 넣어 스냅샷을 만들고, 채택하는 순간 대조 결과를 이 화면에서 바로 보여 준다.
import { readMasterFile } from '../../core/io/master.js';
import { createSnapshot, labelTagSuggestions } from '../../core/model/snapshot.js';
import { absorbSuggestions, tagsOf } from '../../core/model/tags.js';
import { reconcile } from '../../core/model/reconcile.js';
import { adoptSnapshot, snapshotAgeHours, projectStatus } from '../../core/project.js';
import { MASTERS } from '../../core/schema/master/index.js';
import { BATCH_STATUS_KO } from '../../core/model/changeset.js';
import { h, clear, fmtDate, fmtAge, pickFiles } from '../dom.js';
import { tagPill } from '../components/tags.js';

let staged = []; // { name, result?, error? }
let justAdopted = null; // 방금 채택한 결과 (이 화면에서 보여 줌)

export function renderImport(main, ctx) {
  const p = ctx.project;
  if (justAdopted) main.append(resultCard(p, ctx));
  main.append(guideCard(p), stageCard(ctx), currentCard(p));
}

function guideCard(p) {
  const st = projectStatus(p);
  return h('div', { class: 'card' },
    h('h2', {}, '광고주센터에서 받는 법'),
    h('ol', { class: 'steps' },
      h('li', {}, '보고서 › 대용량 다운로드 보고서 › ', h('b', {}, '광고 정보 일괄 다운로드'), ' 탭'),
      h('li', {}, '항목 선택: ', h('b', {}, st.nextDownload.masters.map((m) => m.koName).join(', ')),
        h('span', { class: 'muted' }, ' (즐겨찾기를 쓰면 즐겨찾기 마스터·즐겨찾기 설정 마스터도)')),
      h('li', {}, st.nextDownload.since
        ? `조회 기간을 ${fmtDate(st.nextDownload.since).slice(0, 10)} 이전부터로 잡으면 그 뒤 삭제된 것까지 내려와 변동을 잡을 수 있습니다`
        : '처음이면 현재 기준으로 생성 요청'),
      h('li', {}, '[생성 요청] 후 생성 완료되면 내려받아 아래에 넣기. ', h('b', {}, '엑셀로 열지 마세요'), ' (네이버 안내: 누락 가능)'),
    ));
}

function stageCard(ctx) {
  const card = h('div', { class: 'card' });
  const drop = h('div', { class: 'drop' }, '여기에 TSV 파일을 끌어다 놓거나 눌러서 고르기 (여러 개 가능)');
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
        h('td', { class: 'mono' }, s.name), h('td', {}, s.result?.koName ?? '-'), h('td', {}, s.result?.rowCount ?? '-'),
        h('td', {}, s.result?.encoding ?? '-'), h('td', { class: s.error ? 'err' : 'ok' }, s.error ?? '읽기 완료'))))));
    const ok = staged.filter((s) => s.result);
    const types = new Set(ok.map((s) => s.result.type));
    const missing = ['Campaign', 'Adgroup'].filter((t) => !types.has(t));
    actions.append(
      h('button', { class: 'primary', disabled: !ok.length, onclick: () => adopt(ok.map((s) => s.result)) }, `이 보고서로 갱신 (${ok.length}개 파일)`),
      h('button', { class: 'ghost', onclick: () => { staged = []; draw(); } }, '비우기'),
      missing.length ? h('span', { class: 'warn' }, `${missing.map((t) => MASTERS[t].koName).join(', ')} 가 없으면 이름이 붙지 않습니다`) : null);
  }

  function adopt(files) {
    const p = ctx.project;
    const snap = createSnapshot({ files });
    adoptSnapshot(p, snap);
    const absorbed = absorbSuggestions(p.tagBook, labelTagSuggestions(snap));
    const r = reconcile({ changeset: p.changeset, snapshot: snap, previous: p.previousSnapshot, tagBook: p.tagBook });
    p.lastReconcile = { at: new Date().toISOString(), ...r };
    justAdopted = { ...r, absorbed, counts: { campaigns: snap.campaigns.size, adgroups: snap.adgroups.size, keywords: snap.keywords.size, ads: snap.ads.size, shoppingAds: snap.shoppingAds.size } };
    staged = [];
    ctx.save();
    window.scrollTo(0, 0);
    ctx.render();
  }

  card.append(h('h2', {}, '보고서 파일 넣기'), drop, list, actions);
  return card;
}

// 채택 직후 결과: 무엇이 갱신됐고, 어떤 묶음이 확인됐고, 새 소재에 어떤 태그가 붙었고, 무엇이 사라졌는지
function resultCard(p, ctx) {
  const r = justAdopted;
  const c = r.counts;
  const card = h('div', { class: 'card', style: { borderColor: '#c7d2fe' } },
    h('h2', {}, '보고서를 갱신했습니다'),
    h('p', {}, `캠페인 ${c.campaigns} · 광고그룹 ${c.adgroups} · 키워드 ${c.keywords ?? 0} · 파워링크 소재 ${c.ads} · 쇼핑 소재 ${c.shoppingAds}`, r.absorbed ? ` · 즐겨찾기 태그 ${r.absorbed}건 흡수` : ''));
  if (r.batches.length) {
    card.append(h('h3', {}, '작업 묶음 확인'));
    for (const b of r.batches) card.append(h('div', { class: 'row' }, h('span', { class: `badge ${b.status}` }, BATCH_STATUS_KO[b.status]), h('b', {}, b.name || '(이름 없음)'), h('span', {}, `확인 ${b.done}/${b.total}`),
      h('button', { class: 'ghost', onclick: () => { justAdopted = null; ctx.go('history', { batchId: b.id }); } }, '기록에서 보기')));
  }
  const fresh = r.applied.filter((x) => x.id && tagsOf(p.tagBook, x.id).length && (p.snapshot.ads.get(x.id) || p.snapshot.keywords?.get(x.id)));
  const created = p.changeset.items.filter((it) => it.resultId && r.applied.some((x) => x.seq === it.seq));
  if (created.length) {
    card.append(h('h3', {}, `새로 생긴 소재·키워드 ${created.length}개에 태그가 붙었습니다`));
    card.append(h('ul', {}, created.slice(0, 20).map((it) => h('li', {}, `${p.snapshot.ads.get(it.resultId)?.subject ?? p.snapshot.keywords?.get(it.resultId)?.keyword ?? it.resultId} `, h('span', { class: 'mono muted' }, it.resultId), ' ', tagsOf(p.tagBook, it.resultId).map((t) => tagPill(t))))));
  } else if (fresh.length) card.append(h('p', {}, `반영 확인 ${r.applied.length}건`));
  if (r.unmatched.length) card.append(h('p', { class: 'warn' }, `아직 보고서에 안 보이는 할 일 ${r.unmatched.length}건 (검수 대기이거나 등록 실패). 광고시스템 대량 관리 결과에서 실패 사유를 확인하세요.`));
  if (r.unverifiable.length) card.append(h('p', { class: 'muted' }, `보고서로 확인할 수 없는 할 일 ${r.unverifiable.length}건 (홍보문구). 광고시스템에서 보고 기록에서 "확인 완료" 를 누르세요.`));
  if (r.vanished.length) card.append(h('details', {}, h('summary', {}, `지난 보고서에 있었는데 사라진 것 ${r.vanished.length}개 (다른 사람이 지웠거나 삭제됨)`),
    h('ul', {}, r.vanished.slice(0, 200).map((x) => h('li', { class: 'mono' }, `${{ ad: '소재', keyword: '키워드', adgroup: '광고그룹', shoppingAd: '쇼핑 소재' }[x.kind]} ${x.name ?? ''} ${x.id}`)))));
  card.append(h('div', { class: 'row', style: { marginTop: '10px' } },
    h('button', { class: 'primary', onclick: () => { justAdopted = null; ctx.go('home'); } }, '홈으로'),
    h('button', { class: 'ghost', onclick: () => { justAdopted = null; ctx.go('work'); } }, '작업하러 가기'),
    h('button', { class: 'ghost', onclick: () => { justAdopted = null; ctx.render(); } }, '닫기')));
  return card;
}

function currentCard(p) {
  const s = p.snapshot;
  if (!s) return h('div', { class: 'card' }, h('h2', {}, '현재 보고서'), h('p', { class: 'muted' }, '아직 없음. 위에서 파일을 넣고 갱신하세요.'));
  return h('div', { class: 'card' },
    h('h2', {}, '현재 보고서'),
    h('p', {}, `가져온 때 ${fmtDate(s.takenAt)} (${fmtAge(snapshotAgeHours(p))}) · 계정 ${s.customerIds.join(', ')} · 스키마 ${s.schemaRevision}`),
    h('p', {}, `캠페인 ${s.campaigns.size} · 광고그룹 ${s.adgroups.size} · 키워드 ${s.keywords?.size ?? 0} · 파워링크 소재 ${s.ads.size} · 쇼핑 소재 ${s.shoppingAds.size} · 즐겨찾기 ${s.labels.size}`),
    h('details', {}, h('summary', {}, `파일 ${s.files.length}개`), h('ul', {}, s.files.map((f) => h('li', { class: 'mono' }, `${f.koName} · ${f.fileName} · ${f.rowCount}행 · ${f.encoding}`)))),
    p.previousSnapshot ? h('p', { class: 'muted' }, `직전 보고서: ${fmtDate(p.previousSnapshot.takenAt)}`) : null);
}
