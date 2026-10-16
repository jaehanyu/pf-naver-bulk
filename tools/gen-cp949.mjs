// CP949 변환표 생성. 원본은 브라우저가 euc-kr 로 쓰는 공식 표(WHATWG Encoding Standard, index-euc-kr.txt).
// node 의 TextDecoder('euc-kr') 는 순수 EUC-KR(2,350자)만 알아서 쓰지 않는다.
// 출력: src/core/io/cp949-table.generated.js (압축: 연속 구간을 [시작코드포인트, 시작바이트, 길이] 로 묶음)
import { readFile, writeFile } from 'node:fs/promises';

const SRC = new URL('../reference/encoding/index-euc-kr.txt', import.meta.url);
const txt = await readFile(SRC, 'utf8');
const idLine = txt.split('\n').find((l) => l.startsWith('# Identifier')) ?? '';
const dateLine = txt.split('\n').find((l) => l.startsWith('# Date')) ?? '';

const pairs = []; // [codePoint, byte16]
for (const line of txt.split('\n')) {
  const m = line.match(/^\s*(\d+)\s+0x([0-9A-F]{4})/i);
  if (!m) continue;
  const pointer = Number(m[1]);
  const cp = parseInt(m[2], 16);
  const lead = Math.floor(pointer / 190) + 0x81;
  const trail = (pointer % 190) + 0x41;
  pairs.push([cp, (lead << 8) | trail]);
}
// 같은 글자가 두 번 나오면 앞의 것(작은 포인터)을 쓴다 — 표준의 encoder 규칙
pairs.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
const dedup = [];
for (const p of pairs) if (!dedup.length || dedup[dedup.length - 1][0] !== p[0]) dedup.push(p);

const runs = [];
for (const [cp, b] of dedup) {
  const last = runs[runs.length - 1];
  if (last && cp === last[0] + last[2] && b === last[1] + last[2]) last[2]++;
  else runs.push([cp, b, 1]);
}
const js = '// 자동 생성 파일. 손으로 고치지 말 것. 갱신: node tools/gen-cp949.mjs\n' +
  `// 원본: reference/encoding/index-euc-kr.txt (${dateLine.replace('# ', '')}, ${idLine.replace('# ', '').slice(0, 30)}…)\n` +
  `// 글자 ${dedup.length}개, 구간 ${runs.length}개. 각 구간 = [시작 코드포인트, 시작 바이트(2바이트 정수), 길이]\n` +
  `export const CP949_RUNS = ${JSON.stringify(runs)};\n`;
await writeFile(new URL('../src/core/io/cp949-table.generated.js', import.meta.url), js);
console.log(`글자 ${dedup.length}개, 구간 ${runs.length}개, 파일 ${(js.length / 1024).toFixed(0)}KB`);
