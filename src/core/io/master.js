// ③ 이름 붙이기: 행·칸 배열 → 마스터 종류 판별 → 내부 이름이 붙은 레코드.
// 파일 이름에 종류가 없으므로 (계정ID-해시.tsv) 열 수와 ID 접두어로 스스로 판별한다.
// 열 수가 스키마와 다르면 즉시 멈춘다 — 열이 밀린 채로 조용히 읽는 일을 막는 마지막 장치.
import { MASTERS } from '../schema/master/index.js';
import { decodeBytes } from './decode.js';
import { parseDelimited } from './parse.js';

const NULLS = new Set(['', 'null', 'NULL']);

export function detectMasterType(rows) {
  const sample = rows.find((r) => r.length > 1);
  if (!sample) return { type: null, reason: '행이 없음' };
  const cols = sample.length;
  const candidates = Object.values(MASTERS).filter((m) => m.detect && m.detect.cols === cols);
  if (!candidates.length) return { type: null, reason: `열 수 ${cols}개와 맞는 마스터가 없음` };
  const hit = candidates.filter((m) => {
    const v = sample[m.detect.idCol - 1] ?? '';
    const p = m.detect.prefix;
    return p instanceof RegExp ? p.test(v) : v.startsWith(p);
  });
  if (hit.length === 1) return { type: hit[0].key, reason: null };
  if (hit.length > 1) return { type: null, reason: `후보가 여럿: ${hit.map((m) => m.key).join(', ')}` };
  return { type: null, reason: `열 수 ${cols}개 후보(${candidates.map((m) => m.key).join(', ')})의 ID 접두어와 불일치` };
}

export function rowsToRecords(rows, type) {
  const m = MASTERS[type];
  if (!m) throw new Error(`알 수 없는 마스터: ${type}`);
  if (!m.supported) throw new Error(`${m.koName}(${type}) 은 아직 지원하지 않음`);
  const records = [];
  const problems = [];
  rows.forEach((r, i) => {
    if (r.length === 1 && r[0] === '') return;
    if (r.length !== m.columnCount) {
      problems.push({ row: i + 1, message: `열 수 ${r.length} ≠ 스키마 ${m.columnCount}. 스키마 리비전이 다르거나 파일이 손상됨` });
      return;
    }
    const rec = {};
    m.keys.forEach((k, j) => { const v = r[j]; rec[k] = NULLS.has(v) ? '' : v; });
    records.push(rec);
  });
  if (problems.length) {
    const err = new Error(`${m.koName}: 열 수가 맞지 않는 행 ${problems.length}건 (첫 행 ${problems[0].row}). 읽기를 중단함`);
    err.problems = problems;
    throw err;
  }
  return records;
}

// 파일 하나를 끝까지: 바이트 → 글자 → 행 → 종류 → 레코드
export function readMasterFile(bytes, { fileName = '' } = {}) {
  const { text, encoding } = decodeBytes(bytes);
  const rows = parseDelimited(text, '\t');
  const det = detectMasterType(rows);
  if (!det.type) throw new Error(`${fileName || '파일'}: 마스터 종류를 알 수 없음 — ${det.reason}`);
  const records = rowsToRecords(rows, det.type);
  return { type: det.type, koName: MASTERS[det.type].koName, encoding, rowCount: records.length, records, fileName };
}
