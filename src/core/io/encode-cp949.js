// CP949 부호화·해독. 변환표(cp949-table.generated.js)를 처음 쓸 때 한 번 펼친다.
// 브라우저·node 어느 쪽 내장 해독기에도 기대지 않으므로 두 환경에서 결과가 같다.
// 표에 없는 글자(이모지 등)는 어느 위치인지 알려주고 멈춘다 — 네이버가 깨진 파일을 받지 않게.
import { CP949_RUNS } from './cp949-table.generated.js';

let ENC = null, DEC = null;
function tables() {
  if (ENC) return;
  ENC = new Map(); DEC = new Map();
  for (const [cp, b, len] of CP949_RUNS) for (let i = 0; i < len; i++) { ENC.set(cp + i, b + i); if (!DEC.has(b + i)) DEC.set(b + i, cp + i); }
}

export function canEncodeCp949(text) {
  tables();
  for (const ch of text) { const cp = ch.codePointAt(0); if (cp >= 0x80 && !ENC.has(cp)) return false; }
  return true;
}

export function findUnencodable(text) {
  tables();
  const out = [];
  let i = 0;
  for (const ch of text) { const cp = ch.codePointAt(0); if (cp >= 0x80 && !ENC.has(cp)) out.push({ index: i, char: ch }); i += ch.length; }
  return out;
}

export function encodeCp949(text) {
  tables();
  const bytes = new Uint8Array(text.length * 2);
  let n = 0;
  for (const ch of text) {
    const cp = ch.codePointAt(0);
    if (cp < 0x80) { bytes[n++] = cp; continue; }
    const b = ENC.get(cp);
    if (b === undefined) { const e = new Error(`CP949 로 쓸 수 없는 글자: "${ch}" (U+${cp.toString(16).toUpperCase()})`); e.char = ch; throw e; }
    bytes[n++] = b >> 8; bytes[n++] = b & 0xff;
  }
  return bytes.subarray(0, n);
}

// 해독. 정의되지 않은 바이트는 U+FFFD 로 바꾸고 계속 읽는다.
export function decodeCp949(bytes) {
  tables();
  const u8 = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  let out = '';
  for (let i = 0; i < u8.length; i++) {
    const b = u8[i];
    if (b < 0x80) { out += String.fromCharCode(b); continue; }
    const t = u8[i + 1];
    const cp = t !== undefined ? DEC.get((b << 8) | t) : undefined;
    if (cp === undefined) { out += '�'; continue; }
    out += String.fromCodePoint(cp); i++;
  }
  return out;
}
