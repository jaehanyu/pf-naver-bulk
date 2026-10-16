// ⑤⑥⑦ 내보내기: 변경 집합 → 템플릿별 행 → CSV 글자(안내문 6행 + 데이터, CRLF) → CP949 바이트.
// 10,000행을 넘으면 파일을 나눈다. 결과는 { name, bytes, rows, seqs }[] — 저장은 ui 가 한다.
import { BULK_TEMPLATES } from '../schema/bulk/index.js';
import { byTemplate } from '../model/changeset.js';
import { encodeCp949, findUnencodable } from './encode-cp949.js';
import { makeZip } from './zip.js';

export function csvCell(v) {
  const s = v == null ? '' : String(v);
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function buildCsvText(template, items) {
  const head = template.guideLines.join('\r\n');
  const body = items.map((it) => template.columns.map((c) => csvCell(it.fields[c.key])).join(',')).join('\r\n');
  return head + '\r\n' + body + '\r\n';
}

export function chunk(arr, size) {
  const out = [];
  for (let i = 0; i < arr.length; i += size) out.push(arr.slice(i, i + size));
  return out;
}

export function stamp(d = new Date()) {
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}_${p(d.getHours())}${p(d.getMinutes())}`;
}

// 변경 집합 항목들 → 파일 목록. 인코딩 불가 글자가 있으면 어느 줄(seq)·열인지 모아 한 번에 알려준다.
export function exportChanges(items, { now = new Date() } = {}) {
  const groups = byTemplate(items);
  const files = [];
  const problems = [];
  for (const [templateId, list] of groups) {
    const t = BULK_TEMPLATES[templateId];
    for (const it of list) for (const c of t.columns) {
      const bad = findUnencodable(it.fields[c.key] ?? '');
      if (bad.length) problems.push({ seq: it.seq, column: c.key, chars: bad.map((b) => b.char) });
    }
    if (problems.length) continue;
    const parts = chunk(list, t.maxRows);
    parts.forEach((part, i) => {
      const text = buildCsvText(t, part);
      const suffix = parts.length > 1 ? `_${i + 1}of${parts.length}` : '';
      files.push({
        templateId, koName: t.koName, name: `${t.fileBase}_${stamp(now)}${suffix}.csv`,
        bytes: encodeCp949(text), text, rows: part.length, seqs: part.map((x) => x.seq),
      });
    });
  }
  if (problems.length) {
    const e = new Error(`CP949 로 쓸 수 없는 글자가 ${problems.length}곳 있음 (예: ${problems[0].chars.join('')} — 변경 ${problems[0].seq}번 ${problems[0].column})`);
    e.problems = problems;
    throw e;
  }
  return files;
}

// 파일 이름에 못 쓰는 글자 바꾸기 (윈도우 기준)
export function safeFileName(s) { return String(s ?? '').replace(/[\\/:*?"<>|]/g, '_').replace(/\s+/g, ' ').trim() || '작업'; }

// 여러 파일을 ZIP 하나로: "추석 종료 10_16_2026-10-16_0905.zip"
export function bundleFiles(files, batchName, { now = new Date() } = {}) {
  return { name: `${safeFileName(batchName)}_${stamp(now)}.zip`, bytes: makeZip(files.map((f) => ({ name: f.name, bytes: f.bytes })), { now }) };
}
