// templates/ 의 대량관리 템플릿(CP949 CSV)에서 1~6행(안내문 5행 + 헤더)을 글자 그대로 뽑아
// src/core/schema/bulk/guides.generated.js 로 만든다. 내보내기는 이 원문을 그대로 찍는다.
import { readFile, writeFile } from 'node:fs/promises';

const ROOT = new URL('..', import.meta.url);
const FILES = {
  'pl.ad.create': 'templates/NAVER SA_BULK_SA/파워링크_단일형 소재 등록.csv',
  'pl.ad.onoff': 'templates/NAVER SA_BULK_SA/파워링크_소재 On-Off 수정.csv',
  'pl.keyword.create': 'templates/NAVER SA_BULK_SA/파워링크_키워드 등록.csv',
  'pl.keyword.bid': 'templates/NAVER SA_BULK_SA/파워링크_키워드 입찰가 수정.csv',
  'pl.keyword.onoff': 'templates/NAVER SA_BULK_SA/파워링크_키워드 On-Off 수정.csv',
  'ss.adgroupExt.create': 'templates/NAVER SA_BULK_SSA/쇼핑검색_광고그룹 확장소재(홍보문구) 등록.csv',
  'ss.adExt.create': 'templates/NAVER SA_BULK_SSA/쇼핑검색_상품소재 확장소재(홍보문구) 등록.csv',
  'ss.ext.delete': 'templates/NAVER SA_BULK_SSA/쇼핑검색_확장소재(홍보문구) 삭제.csv',
};
const dec = new TextDecoder('euc-kr');
const out = {};
for (const [id, rel] of Object.entries(FILES)) {
  const bytes = await readFile(new URL(rel, ROOT));
  const text = dec.decode(bytes);
  const lines = text.split('\r\n');
  if (lines.length < 6) throw new Error(`${rel}: 6행 미만`);
  out[id] = { file: rel.split('/').pop(), lines: lines.slice(0, 6) };
}
const js = '// 자동 생성 파일. 손으로 고치지 말 것. 갱신: node tools/gen-bulk-schema.mjs\n' +
  '// 대량관리 템플릿 1~6행 원문(안내문 5행 + 헤더). 내보내기 때 이 줄을 그대로 쓴다.\n' +
  `export const BULK_GUIDES = ${JSON.stringify(out, null, 2)};\n`;
await writeFile(new URL('src/core/schema/bulk/guides.generated.js', ROOT), js);
console.log(`생성: ${Object.keys(out).length}개 템플릿 → src/core/schema/bulk/guides.generated.js`);
