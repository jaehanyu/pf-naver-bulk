// 화면 뼈대: 상단 탭, 하단 상태줄, 자동 저장, 스키마 갱신 띠. 페이지는 pages/ 가 그린다.
import { createProject, serializeProject, deserializeProject, snapshotAgeHours } from '../core/project.js';
import { pending } from '../core/model/changeset.js';
import { validateAll } from '../core/validate/validator.js';
import { LIMITS } from '../core/config/limits.js';
import { MASTER_SPEC_META } from '../core/schema/master/index.js';
import { saveProjectJson, loadProjectJson } from './db.js';
import { h, clear, toast, fmtAge } from './dom.js';
import { checkSchemaRevision } from './schemaCheck.js';
import { renderImport } from './pages/import.js';
import { renderTags } from './pages/tags.js';
import { renderChanges } from './pages/changes.js';
import { renderExport } from './pages/export.js';

const PAGES = [
  { id: 'import', label: '1 가져오기', render: renderImport, needs: null },
  { id: 'tags', label: '2 태그', render: renderTags, needs: 'snapshot' },
  { id: 'changes', label: '3 변경', render: renderChanges, needs: 'snapshot' },
  { id: 'export', label: '4 내보내기', render: renderExport, needs: 'snapshot' },
];

const state = { project: createProject(), page: 'import', saving: null };
const root = document.getElementById('app');

const ctx = {
  get project() { return state.project; },
  set project(p) { state.project = p; },
  toast,
  go(page) { state.page = page; render(); },
  render,
  save() {
    clearTimeout(state.saving);
    state.saving = setTimeout(async () => {
      try { await saveProjectJson(serializeProject(state.project)); renderFooter(); }
      catch (e) { toast(`자동 저장 실패: ${e.message}`, 'error'); }
    }, 400);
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
    const disabled = pg.needs === 'snapshot' && !p.snapshot;
    nav.append(h('button', { class: state.page === pg.id ? 'active' : '', disabled, onclick: () => ctx.go(pg.id) }, pg.label));
  }
  header.append(nav, h('div', { class: 'spacer' }), h('span', { class: 'status' }, `스키마 ${MASTER_SPEC_META.latest_revision} · ${MASTER_SPEC_META.latest_revision_at.slice(0, 10)}`));
}

function renderFooter() {
  clear(footer);
  const p = state.project;
  const age = snapshotAgeHours(p);
  const stale = age != null && age > LIMITS.SNAPSHOT_STALE_HOURS;
  const v = p.snapshot ? ctx.validation() : { errorCount: 0, warningCount: 0 };
  const n = pending(p.changeset).length;
  footer.append(
    h('span', {}, p.snapshot ? `스냅샷 ${fmtAge(age)}` : '스냅샷 없음', stale ? h('span', { class: 'warn' }, ' (오래됨, 다시 가져오기 권장)') : null),
    h('span', {}, `대기 중 변경 ${n}건`),
    h('span', { class: v.errorCount ? 'err' : 'ok' }, `오류 ${v.errorCount}`),
    h('span', { class: v.warningCount ? 'warn' : '' }, `경고 ${v.warningCount}`),
    h('span', { class: 'muted' }, p.savedAt ? '' : ''),
  );
}

function render() {
  renderHeader();
  clear(main);
  const pg = PAGES.find((x) => x.id === state.page) ?? PAGES[0];
  if (pg.needs === 'snapshot' && !state.project.snapshot) { state.page = 'import'; return render(); }
  pg.render(main, ctx);
  renderFooter();
}

async function boot() {
  try {
    const json = await loadProjectJson();
    if (json) state.project = deserializeProject(json);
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
