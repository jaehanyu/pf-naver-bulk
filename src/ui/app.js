// 화면 뼈대: 상단 탭, 하단 상태줄, 자동 저장, 스키마 갱신 띠. 페이지는 pages/ 가 그린다.
// 탭 구성 = 개선 유저플로우: 홈 | 운영 고리(작업·기록) | 준비 고리(보고서 가져오기·태그)
import { createProject, serializeProject, deserializeProject, projectStatus } from '../core/project.js';
import { pending } from '../core/model/changeset.js';
import { validateAll } from '../core/validate/validator.js';
import { MASTER_SPEC_META } from '../core/schema/master/index.js';
import { saveProjectJson, loadProjectJson } from './db.js';
import { h, clear, toast, fmtAge } from './dom.js';
import { checkSchemaRevision } from './schemaCheck.js';
import { renderHome } from './pages/home.js';
import { renderWork } from './pages/work.js';
import { renderHistory } from './pages/history.js';
import { renderImport } from './pages/import.js';
import { renderTags } from './pages/tags.js';

const PAGES = [
  { id: 'home', label: '홈', render: renderHome, needs: null },
  { sep: true, label: '운영' },
  { id: 'work', label: '작업', render: renderWork, needs: 'snapshot' },
  { id: 'history', label: '기록', render: renderHistory, needs: null },
  { sep: true, label: '준비' },
  { id: 'import', label: '보고서 가져오기', render: renderImport, needs: null },
  { id: 'tags', label: '태그', render: renderTags, needs: 'snapshot' },
];

const state = { project: createProject(), page: 'home', params: {}, saving: null };
const root = document.getElementById('app');

const ctx = {
  get project() { return state.project; },
  set project(p) { state.project = p; },
  get params() { return state.params; },
  toast,
  go(page, params = {}) { state.page = page; state.params = params; window.scrollTo(0, 0); render(); },
  render,
  save() {
    clearTimeout(state.saving);
    state.saving = setTimeout(async () => {
      try { await saveProjectJson(serializeProject(state.project)); }
      catch (e) { toast(`자동 저장 실패: ${e.message}`, 'error'); }
    }, 400);
    renderFooter();
  },
  validation() {
    const p = state.project;
    return validateAll(pending(p.changeset), { snapshot: p.snapshot });
  },
};

const header = h('header');
const banner = h('div', { class: 'banner', style: { display: 'none' } });
const main = h('main');
const footer = h('footer');
root.append(header, banner, main, footer);

function renderHeader() {
  clear(header);
  const p = state.project;
  header.append(h('h1', {}, 'PF NAVER BULK'));
  const nav = h('nav');
  for (const pg of PAGES) {
    if (pg.sep) { nav.append(h('span', { class: 'sep' }, '|'), h('span', { class: 'grp' }, pg.label)); continue; }
    const disabled = pg.needs === 'snapshot' && !p.snapshot;
    nav.append(h('button', { class: state.page === pg.id ? 'active' : '', disabled, title: disabled ? '보고서를 먼저 가져오세요' : '', onclick: () => ctx.go(pg.id) }, pg.label));
  }
  header.append(nav, h('div', { class: 'spacer' }), h('span', { class: 'status' }, `스키마 ${MASTER_SPEC_META.latest_revision} · ${MASTER_SPEC_META.latest_revision_at.slice(0, 10)}`));
}

function renderFooter() {
  clear(footer);
  const p = state.project;
  const st = projectStatus(p);
  const v = p.snapshot ? ctx.validation() : { errorCount: 0, warningCount: 0 };
  footer.append(
    h('span', {}, st.hasSnapshot ? `보고서 ${fmtAge(st.snapshotAgeHours)}` : '보고서 없음', st.snapshotStale ? h('span', { class: 'warn' }, ' (다시 받을 때)') : null),
    h('span', {}, st.draft ? `작성 중 ${st.draft.count}건` : '작성 중 없음'),
    h('span', { class: st.awaiting.length ? 'warn' : '' }, `확인 대기 묶음 ${st.awaiting.length}`),
    h('span', { class: v.errorCount ? 'err' : 'ok' }, `오류 ${v.errorCount}`),
    h('span', { class: v.warningCount ? 'warn' : '' }, `경고 ${v.warningCount}`),
  );
}

function render() {
  renderHeader();
  clear(main);
  const pg = PAGES.find((x) => x.id === state.page) ?? PAGES[0];
  if (pg.needs === 'snapshot' && !state.project.snapshot) { state.page = 'home'; return render(); }
  pg.render(main, ctx);
  renderFooter();
}

async function boot() {
  try {
    const json = await loadProjectJson();
    if (json) {
      state.project = deserializeProject(json);
      if (json.format !== state.project.format) { await saveProjectJson(serializeProject(state.project)); toast('저장된 작업을 새 형식(작업 묶음)으로 옮겼습니다', 'ok', 5000); }
    }
  } catch (e) { toast(`저장된 프로젝트를 읽지 못함: ${e.message}`, 'error', 6000); }
  render();
  checkSchemaRevision().then((r) => {
    if (r?.changed) {
      banner.style.display = '';
      banner.textContent = `마스터 보고서 사양서가 바뀌었습니다 (gist ${r.remoteRevision}, ${r.remoteAt.slice(0, 10)}). 현재 스키마 ${r.localRevision}. 터미널에서 node tools/update-schema.mjs diff 로 차이를 확인하세요.`;
    }
  });
}

boot();
