// 마스터 보고서 스키마 레지스트리.
// spec.generated.js(gist 원문 그대로) 위에 도구 내부 이름(keys)과 ID 접두어를 얹는다.
// 열 순서 = 의미. keys 배열의 순서가 곧 열 번호다.
import { MASTER_SPEC, MASTER_SPEC_META } from './spec.generated.js';

export { MASTER_SPEC, MASTER_SPEC_META };

const KEYS = {
  Campaign: ['customerId', 'campaignId', 'name', 'campaignType', 'deliveryMethod', 'usingPeriod', 'periodStart', 'periodEnd', 'regTm', 'delTm', 'onOff', 'sharedBudgetId'],
  Adgroup: ['customerId', 'adgroupId', 'campaignId', 'name', 'bidAmount', 'onOff', 'usingContentsNetworkBid', 'contentsNetworkBid', 'pcNetworkBidWeight', 'mobileNetworkBidWeight', 'bizChannelIdMobile', 'bizChannelIdPc', 'regTm', 'delTm', 'contentType', 'adgroupType', 'sharedBudgetId', 'usingExpandedSearch', 'usingAiAds'],
  Keyword: ['customerId', 'adgroupId', 'keywordId', 'keyword', 'bidAmount', 'pcUrl', 'mobileUrl', 'onOff', 'inspectStatus', 'usingAdgroupBid', 'regTm', 'delTm', 'keywordType'],
  Ad: ['customerId', 'adgroupId', 'adId', 'inspectStatus', 'subject', 'description', 'pcUrl', 'mobileUrl', 'onOff', 'regTm', 'delTm'],
  ShoppingProduct: ['customerId', 'adgroupId', 'adId', 'inspectStatus', 'onOff', 'adProductName', 'adImageUrl', 'bid', 'usingAdgroupBid', 'adLinkStatus', 'regTm', 'delTm', 'productId', 'productIdOfMall', 'productName', 'productImageUrl', 'pcUrl', 'mobileUrl', 'price', 'deliveryFee', 'catName1', 'catName2', 'catName3', 'catName4', 'catId1', 'catId2', 'catId3', 'catId4', 'mallCategoryName'],
  Label: ['customerId', 'labelId', 'name', 'regTm', 'updateTm'],
  LabelRef: ['customerId', 'labelId', 'refId', 'regTm', 'updateTm'],
};

// 화면 이름(광고주센터 '광고 정보 일괄 다운로드' 항목명)
const KO_NAME = {
  Campaign: '캠페인 마스터', Adgroup: '광고그룹 마스터', Keyword: '등록키워드 마스터', Ad: '파워링크 단일형 소재 마스터',
  ShoppingProduct: '쇼핑검색 쇼핑몰 상품형 상품 마스터', Label: '즐겨찾기 마스터', LabelRef: '즐겨찾기 설정 마스터',
  AdExtension: '확장소재 마스터', Qi: '품질지수 마스터', BusinessChannel: '비즈채널 마스터', Asset: '파워링크 애셋 마스터',
  AdAssetLink: '파워링크 반응형 소재 연결 마스터', RsaAd: '파워링크 반응형 소재 마스터',
};

// 종류 판별용: 열 수 + 특정 열(1부터 셈)의 ID 접두어
const DETECT = {
  Campaign: { cols: 12, idCol: 2, prefix: 'cmp-' },
  Adgroup: { cols: 19, idCol: 2, prefix: 'grp-' },
  Keyword: { cols: 13, idCol: 3, prefix: 'nkw-' },
  Ad: { cols: 11, idCol: 3, prefix: 'nad-' },
  ShoppingProduct: { cols: 29, idCol: 3, prefix: 'nad-' },
  Label: { cols: 5, idCol: 2, prefix: 'lbl-' },
  LabelRef: { cols: 5, idCol: 3, prefix: /^(grp|nad|nkw)-/ },
};

function slug(name) {
  return name.toLowerCase().replace(/\(([^)]+)\)/g, ' $1').replace(/[^a-z0-9]+/g, ' ').trim().split(' ')
    .map((w, i) => (i ? w[0].toUpperCase() + w.slice(1) : w)).join('');
}

export const MASTERS = Object.freeze(Object.fromEntries(Object.entries(MASTER_SPEC).map(([key, spec]) => {
  const keys = KEYS[key] ?? spec.fields.map((f) => slug(f.name));
  if (keys.length !== spec.fields.length) throw new Error(`스키마 불일치: ${key} keys ${keys.length} vs spec ${spec.fields.length}`);
  return [key, Object.freeze({
    key, title: spec.title, koName: KO_NAME[key] ?? spec.title, columnCount: spec.fields.length,
    keys: Object.freeze(keys), fields: spec.fields, supported: key in KEYS, detect: DETECT[key] ?? null,
  })];
})));

export const SUPPORTED_MASTERS = Object.freeze(Object.keys(KEYS));
