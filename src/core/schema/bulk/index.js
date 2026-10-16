// 대량관리 템플릿 스키마 (1차 범위 5종).
// 열 정의는 헤더 순서 그대로. 내보내기는 columns 순서로 값을 찍고, 검증은 columns 의 규칙을 본다.
// 안내문 6행 원문은 guides.generated.js (템플릿 파일에서 자동 추출).
import { LIMITS } from '../../config/limits.js';
import { BULK_GUIDES } from './guides.generated.js';

const url = { kind: 'url' };
const onoff = { kind: 'enum', values: ['on', 'off'] };

const DEFS = {
  'pl.ad.create': {
    product: 'powerlink', koName: '파워링크 단일형 소재 등록', opType: 'create', entity: 'ad',
    columns: [
      { key: 'adgroupId', required: true, kind: 'id', prefix: 'grp-' },
      { key: 'subject', required: true, maxLen: LIMITS.AD_SUBJECT_MAX },
      { key: 'description', required: true, minLen: LIMITS.AD_DESCRIPTION_MIN, maxLen: LIMITS.AD_DESCRIPTION_MAX },
      { key: 'pcUrl', required: true, ...url },
      { key: 'mobileUrl', required: true, ...url },
      { key: 'medicalNo', required: false, minLen: LIMITS.MEDICAL_NO_MIN, maxLen: LIMITS.MEDICAL_NO_MAX },
    ],
    perAdgroupMax: LIMITS.ADS_PER_ADGROUP_SINGLE,
  },
  'pl.ad.onoff': {
    product: 'powerlink', koName: '파워링크 소재 On-Off 수정', opType: 'update', entity: 'ad',
    columns: [
      { key: 'adgroupId', required: false, kind: 'id', prefix: 'grp-' },
      { key: 'adId', required: true, kind: 'id', prefix: 'nad-' },
      { key: 'onOff', required: true, ...onoff },
    ],
  },
  'ss.adgroupExt.create': {
    product: 'shopping', koName: '쇼핑검색 광고그룹 확장소재(홍보문구) 등록', opType: 'create', entity: 'adgroupExt',
    columns: [
      { key: 'adgroupId', required: true, kind: 'id', prefix: 'grp-' },
      { key: 'promo1', required: true, maxLen: LIMITS.SHOPPING_PROMO1_MAX },
      { key: 'promo2', required: false, maxLen: LIMITS.SHOPPING_PROMO2_MAX },
    ],
  },
  'ss.adExt.create': {
    product: 'shopping', koName: '쇼핑검색 상품소재 확장소재(홍보문구) 등록', opType: 'create', entity: 'adExt',
    columns: [
      { key: 'adId', required: true, kind: 'id', prefix: 'nad-' },
      { key: 'promo1', required: true, maxLen: LIMITS.SHOPPING_PROMO1_MAX },
      { key: 'promo2', required: false, maxLen: LIMITS.SHOPPING_PROMO2_MAX },
    ],
  },
  'ss.ext.delete': {
    product: 'shopping', koName: '쇼핑검색 확장소재(홍보문구) 삭제', opType: 'delete', entity: 'ext',
    columns: [
      { key: 'ownerId', required: true, kind: 'id', prefix: /^(grp|nad)-/ },
    ],
  },
};

export const BULK_TEMPLATES = Object.freeze(Object.fromEntries(Object.entries(DEFS).map(([id, def]) => {
  const guide = BULK_GUIDES[id];
  if (!guide) throw new Error(`안내문 원문 없음: ${id} (node tools/gen-bulk-schema.mjs 실행 필요)`);
  const header = guide.lines[5];
  const headerCount = header.split(',').length - (header.match(/"[^"]*,[^"]*"/g)?.length ?? 0);
  if (headerCount !== def.columns.length) throw new Error(`${id}: 헤더 열 수 ${headerCount} ≠ columns ${def.columns.length}`);
  const fileBase = guide.file.replace(/\.csv$/i, '');
  // 템플릿 파일 이름 "파워링크_단일형 소재 등록" = 광고시스템의 캠페인 유형 + 작업 유형
  const cut = fileBase.indexOf('_');
  const upload = Object.freeze({ campaignType: fileBase.slice(0, cut), workType: fileBase.slice(cut + 1) });
  return [id, Object.freeze({
    id, ...def, columns: Object.freeze(def.columns.map(Object.freeze)),
    guideLines: Object.freeze(guide.lines), fileBase, upload,
    maxRows: LIMITS.BULK_MAX_ROWS_PER_FILE,
  })];
})));

export const BULK_TEMPLATE_IDS = Object.freeze(Object.keys(BULK_TEMPLATES));
