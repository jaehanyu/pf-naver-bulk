// 마스터 보고서의 코드값 → 사람이 읽는 값. 출처: reference/naver-master-report/master-reports-spec.md
export const ON_OFF = Object.freeze({ '0': 'ON', '1': 'OFF' });
export const INSPECT_STATUS = Object.freeze({ '10': '검토중', '20': '승인', '21': '노출가능', '30': '제한승인', '40': '보류' });
export const CAMPAIGN_TYPE = Object.freeze({ '1': '파워링크', '2': '쇼핑검색', '3': '파워컨텐츠', '4': '브랜드검색/신제품검색', '6': '플레이스' });
export const ADGROUP_TYPE = Object.freeze({
  '1': '파워링크', '2': '쇼핑검색 쇼핑몰 상품형', '3': '파워컨텐츠 정보형', '4': '파워컨텐츠 상품형', '5': '브랜드검색',
  '6': '플레이스', '7': '쇼핑검색 제품 카탈로그형', '8': '브랜드검색 브랜드존', '9': '쇼핑검색 쇼핑브랜드형', '10': '플레이스 광고', '11': '신제품검색', '12': 'DOOH',
});
export const DELIVERY_METHOD = Object.freeze({ '1': '빠른 노출', '2': '균등 노출' });
export const USED_FLAG = Object.freeze({ '0': '미사용', '1': '사용' });
export const BOOL_FLAG = Object.freeze({ 'true': '사용', 'false': '미사용' });

// 1차 범위에서 다루는 광고그룹 유형
export const ADGROUP_TYPE_POWERLINK = '1';
export const ADGROUP_TYPE_SHOPPING_MALL = '2';
