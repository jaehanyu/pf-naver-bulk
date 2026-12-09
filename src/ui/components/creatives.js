// 표의 "소재" 칸: 광고그룹이면 걸린 소재 이름 몇 개, 캠페인이면 그룹·소재 수, 소재면 제목과 설명 두 줄.
import { creativeSummary } from '../../core/model/creatives.js';
import { h } from '../dom.js';

export function creativeCell(snapshot, row) {
  const s = creativeSummary(snapshot, row);
  if (s.kind === 'adgroup') {
    if (!s.count) return h('span', { class: 'muted' }, '소재 없음');
    return h('div', { title: s.all.join('\n') },
      h('div', { class: 'cr-count' }, `소재 ${s.count}개`, s.on < s.count ? h('span', { class: 'muted' }, ` (켜짐 ${s.on})`) : null),
      h('div', { class: 'cr-titles' }, s.titles.join(' / '), s.more ? h('span', { class: 'muted' }, ` 외 ${s.more}종`) : null));
  }
  if (s.kind === 'campaign') {
    return h('span', {}, `광고그룹 ${s.groups}개 · 소재 ${s.ads}개`, s.adsOn < s.ads ? h('span', { class: 'muted' }, ` (켜짐 ${s.adsOn})`) : null);
  }
  return h('div', {},
    h('div', { class: 'cr-title' }, s.title),
    s.detail ? h('div', { class: 'cr-detail' }, s.detail) : null);
}

export const CREATIVE_HEADER = '소재';
