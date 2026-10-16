// ② 나누기: 글자 한 덩어리 → 행과 칸. 탭(TSV) 또는 쉼표(CSV, 따옴표 처리).
// 결과는 문자열 2차원 배열. 의미(열 이름)는 여기서 붙이지 않는다 — 그건 ③ master.js 의 일.

export function detectDelimiter(text) {
  const head = text.slice(0, 4000);
  const tabs = (head.match(/\t/g) || []).length;
  const commas = (head.match(/,/g) || []).length;
  return tabs >= commas ? '\t' : ',';
}

export function parseDelimited(text, delimiter = detectDelimiter(text)) {
  const rows = [];
  let row = [], cell = '', quoted = false, i = 0;
  const n = text.length;
  while (i < n) {
    const ch = text[i];
    if (quoted) {
      if (ch === '"') {
        if (text[i + 1] === '"') { cell += '"'; i += 2; continue; }
        quoted = false; i++; continue;
      }
      cell += ch; i++; continue;
    }
    if (ch === '"' && cell === '') { quoted = true; i++; continue; }
    if (ch === delimiter) { row.push(cell); cell = ''; i++; continue; }
    if (ch === '\r') { i++; continue; }
    if (ch === '\n') { row.push(cell); rows.push(row); row = []; cell = ''; i++; continue; }
    cell += ch; i++;
  }
  if (cell !== '' || row.length) { row.push(cell); rows.push(row); }
  // 마지막 빈 줄 제거
  while (rows.length && rows[rows.length - 1].every((c) => c === '')) rows.pop();
  return rows;
}

// 엑셀에서 복사해 붙여넣은 글자는 탭 구분 + 첫 줄이 헤더인 경우가 많다.
export function parsePaste(text) {
  const rows = parseDelimited(text, '\t');
  return rows.filter((r) => r.some((c) => c.trim() !== ''));
}
