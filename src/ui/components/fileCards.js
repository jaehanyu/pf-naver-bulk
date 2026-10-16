// 내보낸 파일 카드: 파일마다 "광고시스템 어디에 올리는지" 와 개별 받기 버튼, 그리고 ZIP 한 번에 받기.
import { BULK_TEMPLATES } from '../../core/schema/bulk/index.js';
import { bundleFiles } from '../../core/io/exporter.js';
import { h, downloadBytes } from '../dom.js';

export function fileCards(files, batchName, { now = new Date() } = {}) {
  const box = h('div');
  const zip = () => { const b = bundleFiles(files, batchName, { now }); downloadBytes(b.name, b.bytes, 'application/zip'); };
  box.append(h('div', { class: 'row' },
    files.length > 1 ? h('button', { class: 'primary', onclick: zip }, `모두 한 번에 받기 (ZIP, ${files.length}개)`) : null,
    h('span', { class: 'muted' }, files.length > 1 ? '또는 아래에서 파일마다 받기' : '')));
  const grid = h('div', { class: 'files' });
  files.forEach((f, i) => {
    const t = BULK_TEMPLATES[f.templateId];
    grid.append(h('div', { class: 'filecard' },
      h('div', { class: 'big' }, `${i + 1}. ${t.koName}`),
      h('div', { class: 'muted' }, `${f.rows}행`),
      h('div', { class: 'where' }, '광고시스템 › 도구 › 대량 관리 › 캠페인 유형 ', h('b', {}, t.upload.campaignType), ' › 대량 등록/수정 › 작업 유형 ', h('b', {}, t.upload.workType)),
      h('div', { class: 'mono muted', style: { margin: '6px 0' } }, f.name),
      h('button', { class: 'ghost', onclick: () => downloadBytes(f.name, f.bytes) }, '이 파일 받기'),
    ));
  });
  box.append(grid);
  return box;
}
