// 홈: 지금 상태를 한눈에. 작업을 이어 할지, 새로 시작할지, 보고서를 다시 받을 때인지, 확인을 기다리는 묶음이 있는지.
import { projectStatus, serializeProject, deserializeProject, createProject } from '../../core/project.js';
import { BATCH_STATUS_KO } from '../../core/model/changeset.js';
import { clearProject } from '../db.js';
import { h, fmtDate, fmtAge, downloadText, pickFiles, confirmDialog } from '../dom.js';

export function renderHome(main, ctx) {
  const p = ctx.project;
  const st = projectStatus(p);

  if (!st.hasSnapshot) {
    main.append(h('div', { class: 'card' },
      h('h2', {}, '처음 시작하기'),
      h('ol', { class: 'steps' },
        h('li', {}, '광고주센터에서 광고 정보 일괄 다운로드로 보고서를 받습니다'),
        h('li', {}, '도구에 넣으면 캠페인·광고그룹·소재가 이름과 함께 표로 정리됩니다'),
        h('li', {}, '광고그룹이나 캠페인에 "프로모션:추석" 같은 태그를 붙여 둡니다'),
        h('li', {}, '그다음부터는 "추석 소재 끄기" 처럼 할 일과 태그로 작업합니다'),
      ),
      h('button', { class: 'primary', onclick: () => ctx.go('import') }, '보고서 가져오기')));
    main.append(backupCard(ctx));
    return;
  }

  const work = h('div', { class: 'card' }, h('h2', {}, '작업'));
  if (st.draft) {
    work.append(
      h('p', {}, '작성 중인 묶음 ', h('b', {}, st.draft.name || '(이름 없음)'), ` · ${st.draft.summary}`),
      h('button', { class: 'primary', onclick: () => ctx.go('work') }, '이어서 하기'));
  } else {
    work.append(h('p', { class: 'muted' }, '작성 중인 작업이 없습니다.'), h('button', { class: 'primary', onclick: () => ctx.go('work') }, '새 작업 시작'));
  }

  const report = h('div', { class: 'card' }, h('h2', {}, '보고서'),
    h('p', {}, `마지막으로 가져온 때: ${fmtDate(p.snapshot.takenAt)} (${fmtAge(st.snapshotAgeHours)})`),
    st.snapshotStale ? h('p', { class: 'warn' }, '하루가 지났습니다. 다른 사람이 광고시스템에서 바꾼 것이 있을 수 있으니 다시 받는 것을 권합니다.') : null,
    h('p', { class: 'muted' }, '다음에 받을 것: ', st.nextDownload.masters.map((m) => m.koName).join(', ')),
    st.nextDownload.since ? h('p', { class: 'muted' }, `조회 기간을 ${fmtDate(st.nextDownload.since).slice(0, 10)} 이전부터로 잡으면 그 뒤 삭제된 것까지 잡힙니다`) : null,
    h('button', { class: 'ghost', onclick: () => ctx.go('import') }, '보고서 가져오기'));

  main.append(h('div', { class: 'grid2' }, work, report));

  const wait = h('div', { class: 'card' }, h('h2', {}, `확인 대기 묶음 ${st.awaiting.length}개`));
  if (!st.awaiting.length) wait.append(h('p', { class: 'muted' }, '없음. 내보낸 작업은 모두 확인됐습니다.'));
  for (const b of st.awaiting) {
    wait.append(h('div', { class: 'batch' },
      h('div', { class: 'row' },
        h('span', { class: `badge ${b.status}` }, BATCH_STATUS_KO[b.status]),
        h('b', {}, b.name),
        h('span', { class: 'muted' }, `${b.summary} · 내보낸 날 ${fmtDate(b.exportedAt).slice(0, 10)} (${b.days ? `${b.days}일째` : '오늘'})`),
        h('span', {}, `확인 ${b.done}/${b.total}`),
        h('div', { class: 'spacer', style: { flex: 1 } }),
        h('button', { class: 'ghost', onclick: () => ctx.go('history', { batchId: b.id }) }, '기록에서 보기')),
      h('div', { class: 'muted', style: { marginTop: '4px', fontSize: '13px' } },
        b.needsReport
          ? '다음 할 일: 광고시스템에 올렸다면, 등록 완료 뒤 보고서를 다시 받아 가져오세요. 자동으로 확인됩니다.'
          : '다음 할 일: 보고서로 확인할 수 없는 항목(홍보문구 등)은 광고시스템에서 보고 기록에서 "확인 완료" 를 누르세요.'),
    ));
  }
  main.append(wait, backupCard(ctx));
}

function backupCard(ctx) {
  return h('div', { class: 'card' },
    h('h2', {}, '백업'),
    h('p', { class: 'muted' }, '작업은 이 브라우저 안에 자동 저장됩니다. 다른 PC 로 옮기거나 백업하려면 파일로 내보내세요.'),
    h('div', { class: 'row' },
      h('button', { class: 'ghost', onclick: () => downloadText(`pf-naver-bulk_${new Date().toISOString().slice(0, 10)}.프로젝트.json`, JSON.stringify(serializeProject(ctx.project))) }, '프로젝트 파일로 내보내기'),
      h('button', { class: 'ghost', onclick: async () => {
        const [f] = await pickFiles({ multiple: false, accept: '.json' });
        if (!f) return;
        try { ctx.project = deserializeProject(JSON.parse(await f.text())); ctx.save(); ctx.toast('프로젝트 불러옴', 'ok'); ctx.render(); }
        catch (e) { ctx.toast(`불러오기 실패: ${e.message}`, 'error'); }
      } }, '프로젝트 파일 불러오기'),
      h('button', { class: 'ghost danger', onclick: async () => {
        if (!await confirmDialog('보고서·태그·작업 기록을 모두 지웁니다. 계속할까요?')) return;
        await clearProject(); ctx.project = createProject(); ctx.toast('초기화됨'); ctx.go('home');
      } }, '모두 지우기'),
    ));
}
