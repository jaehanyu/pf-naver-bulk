// 한도·범위 상수. 숫자 규칙은 이 파일에만 둔다.
export const LIMITS = Object.freeze({
  BULK_MAX_ROWS_PER_FILE: 10000,       // 대량관리 1회 업로드 최대 행
  BULK_DATA_START_ROW: 7,              // 7행부터 데이터 (1~5 안내문, 6 헤더)
  BID_MIN: 70,                         // 파워링크 입찰가 (원)
  BID_MAX: 100000,
  BID_STEP: 10,
  SHOPPING_BID_MIN: 50,                // 쇼핑검색 소재 입찰가 (원)
  AD_SUBJECT_MAX: 15,                  // 파워링크 단일형 소재 제목
  AD_DESCRIPTION_MIN: 20,              // 설명 최소
  AD_DESCRIPTION_MAX: 45,
  AD_KEYWORD_SUBST_MAX: 3,             // 설명 안 <Keyword> 치환 최대 횟수
  ADS_PER_ADGROUP_SINGLE: 5,           // 광고그룹당 단일형 소재
  ADS_PER_ADGROUP_TOTAL: 8,            // 단일형 5 + 반응형 3
  KEYWORD_MAX_LEN: 25,
  KEYWORDS_PER_ADGROUP: 1000,
  NAME_MAX_LEN: 30,                    // 캠페인명·광고그룹명
  SHOPPING_PROMO1_MAX: 10,             // 쇼핑 추가 홍보문구1
  SHOPPING_PROMO2_MAX: 30,             // 쇼핑 추가 홍보문구2
  SHOPPING_PRODUCT_NAME_MAX: 25,       // 노출용 상품명
  MEDICAL_NO_MIN: 6,
  MEDICAL_NO_MAX: 12,
  SNAPSHOT_STALE_HOURS: 24,            // 스냅샷이 이보다 오래되면 경고
  MASTER_MAX_LOOKBACK_DAYS: 730,       // 광고 정보 일괄 다운로드 최대 제공 기간
});
